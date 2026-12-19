---
sidebar_position: 22
title: Rate limits and query cost
---

# Rate limits and query cost

## Current status

The public GraphQL APIs do **not** currently enforce a published per-key rate limit, and
they do **not** return rate-limit headers or an `extensions.cost` budget on responses.
If per-key call limits are switched on for an environment, this page, [Organization limits](/overview/organization-limits), and the [changelog](/releases/intro) will state them.

From Application API v2.103.0 and v2.104.0 (on dev and test; rolling to production), the API enforces structural ceilings on GraphQL and REST requests:

- **GraphQL structural ceilings.** Requests with excessive JSON value counts, excessive nesting depth, or oversized object keys are refused with `BAD_USER_INPUT`, carrying `extensions.limit` (`requestValues`, `requestDepth`, or `requestKeyLength`) and `extensions.max`. Send large collections in smaller batches across multiple requests.
- **UTF-8 bodies and REST bounds.** GraphQL and REST request bodies must be valid UTF-8 (other charsets return HTTP `415`). REST sign-in and account routes accept UTF-8 JSON bodies, reject oversized bodies with HTTP `413`, and cap email addresses at 254 characters.
- **Org-token request spreading.** HTTPS requests that carry an org token (without cookies, and outside WebSocket upgrades) are distributed across API instances automatically. Any caller may request the same distribution with the header `X-CK-Affinity: none` (never send `X-CK-Affinity: none` with a player's app token).

Some limits are set for each organization: managed-player sign-ins a minute, fleet sessions,
compute instances, and the number of apps.
[What your organization can change](/overview/organization-limits) lists them with their defaults, who changes each, and
what to send when you ask Crowded Kingdoms for a change.

This does not mean "unlimited" — treat the platform as a shared service and design for
back-pressure:

- **Back off on errors.** On `INTERNAL_SERVER_ERROR` or a transport failure, retry with
  exponential backoff and jitter. Do **not** tight-loop retry.
- **Do not blind-retry economy mutations.** Send an `idempotencyKey` where a mutation
  takes one (`createCheckout` takes it in its input): a retry with the same key and the
  same input returns the first result instead of opening a second checkout. A retry
  without one can double-create. See [Error codes](/overview/error-codes).
- **Batch reads** with pagination (see [Pagination](/overview/pagination)) instead of
  many tiny requests.

### Calls to your ck-exec code

Calls to your app's [ck-exec](/exec/intro) code do not go through GraphQL, and they are
limited: a player may make **120 calls per 10 seconds** to an app on one execution host. A
call over it is refused with `Busy`, and its message starts `rate limited` and says how
long to wait. The limit is kept per host, so a player connected to hubs on two hosts has
120 on each, and calls between instances don't count.

A player also holds at most **16 connections** to one app through a host; the 17th is
answered `HTTP 429` before any socket opens. How many instances run at once depends on the
organization's funding: while it cannot be charged, **all of its apps together** get **16**
per datacenter (reserving at most 1,024 MB); once it can, each app gets **16,384**. Mods count
too, and a call that would start one more is answered `Unavailable` (see
[ck-exec operations](/exec/operations)). One player's
own calls hold at most **64** of them at once (ck-exec 0.17); past it their next new key is
answered `Unavailable` while other players still place. A text
message closes the connection, because the protocol is binary. See
[call limits](/exec/operations#call-limits).

Your organization's own game server has limits of its own in place of a player's (ck-exec
0.25.0): **2,000 calls a second** on one server connection, **32,000 a second** for all of an
organization's server connections to one app through one host, and at most **256** such
connections there. A call over either budget is refused with `Busy`, and its message starts
`rate limited`. From ck-exec 0.26.0 a host also bounds what it queues for connections that do
not read: **16 MiB** of answers and pushes for one player's or developer's connection, and
**256 MiB** in total for an organization's server connections to one app, past which the
connection furthest behind is closed. See
[your organization's game servers](/exec/operations#a-server-connection-has-its-own-limits).

## Realtime (UDP) cost model

The realtime path is **best-effort UDP** and is governed by a spatial fan-out model
rather than a request quota:

- Each spatial message carries a `distance` (0–8 chunks, Chebyshev) and a `decayRate`
  (0–5) that together bound how far and how often it replicates to nearby clients. Choose
  the smallest `distance` and an appropriate `decayRate` for your gameplay to limit
  amplification. See [Wire formats](/replication-api/wire-formats) for the decay
  algorithms.
- The server coalesces outbound messages into bundles (~1 ms window), so a client should
  expect batched delivery and parse `MESSAGE_BUNDLE`s. Clients may coalesce the same way
  (replication server v0.27.0+; the SDKs do it by default): several requests in one
  datagram are charged once for the datagram's wire bytes and counted once per accepted
  message.
- `sequenceNumber` is a `uint8` that wraps at 255 and is **correlation only** — it is not
  a flow-control or idempotency mechanism.
- **Per-session send-rate limit (replication server v0.28.0+).** Each authenticated
  session may send a sustained **500 messages/second** with bursts up to **1,000**
  (a token bucket per session; every member of a `MESSAGE_BUNDLE` counts as one).
  Messages beyond that are **dropped silently** — no `GENERIC_ERROR_MESSAGE`, because a
  reply would let a flooder amplify — so if your client sends bursts well above real
  gameplay rates (voice ~50/s, video ≤60/s, actor updates ~20/s) and sees gaps, check
  your send rate before suspecting the network. The limit is spent only by messages
  that already passed session and HMAC checks; unauthenticated traffic cannot consume
  a real session's budget.
- **Fleet sessions (replication server v0.50.3+).** A
  [fleet session](/management-api/fleet-sessions) carries many players on one session, and
  **each carried player has that budget**: 500 messages a second with bursts up to 1,000, so
  one player's flood does not spend another's. The session itself may send **64 carries a
  second**, with a burst of its `maxPlayers` + 32; a `FLEET_CARRY` past that is dropped
  unanswered. One session carries at most **256 players** at once and an organization holds at
  most **512 sessions** at once; Crowded Kingdoms can set either for an organization. An
  `openFleetSession` past the session limit answers
  `FLEET_SESSION_LIMIT`, and a carry past the player limit answers status 4 (from realtime server v0.53.0 on dev, status 4 also indicates that the server cannot accept the carry right now; retry with backoff). A session lasts
  24 hours from when it was opened or last refreshed.

## Quotas (a different concept)

Per-org/app **usage quotas** (e.g. metered service limits) are a billing/entitlement
concept, not a transport rate limit. Query the effective quota for a metric with the
Management API `effectiveQuota`, and see
[Shared environment & billing](/management-api/shared-environment#free-tier).
Exceeding a quota surfaces as a quota error on the affected operation, not as a
transport 429.

Crowded Kingdoms does not rate-limit an app's egress, free or paid. An app past a free
allowance whose organization cannot be charged is denied rather than slowed (see
[What "access denied" means](/management-api/shared-environment#what-access-denied-means)),
and a funded app's spend is bounded by the caps you set rather than by a
throughput ceiling. Until 2026-11-09 an unfunded app's egress was also capped at
about 1 MB/s; that cap is gone.
