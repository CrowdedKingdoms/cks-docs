---
slug: intro
sidebar_position: 1
title: ck-exec overview
---

# ck-exec

ck-exec runs your game's server code. You write it in Rust against the `ckx-sdk` crate, build
it to WebAssembly, and deploy it with the app. Players connect to an **execution host** and
call your code over a WebSocket; the platform places, persists, moves and stops the running
pieces for you. It replaced the Application API's legacy engines: [from the legacy
engines](from-the-legacy-engines) maps what you used to what you use now.

## Hubs and spokes

Your code is a set of **node types**. Each is one of two kinds.

- A **hub** holds state. There is one instance per key (`arena/m1`, `arena/m2`, …), it runs one
  handler at a time, and it is snapshotted: on an interval you choose (5 to 60 seconds), when it
  stops, and whenever it asks. After a crash or a lost host it starts again from its last
  snapshot, so at most one interval of changes can be lost.
- A **spoke** holds nothing you cannot lose. Its replicas run side by side and scale out; it
  changes state only by calling a hub.

Every app has one **root hub**, keyed by the app itself. The other types hang under a parent,
forming one tree. The root hub is limited to 50 calls per second, so work that must scale lives
in keyed hubs and spokes.

## The manifest

A deploy is a manifest plus the modules it names:

```json
{
  "root": "lobby",
  "types": {
    "lobby": { "kind": "hub", "digest": "<sha256 of lobby.wasm>", "client": true },
    "arena": { "kind": "hub", "parent": "lobby", "digest": "…", "client": true, "persist_every_ms": 5000 },
    "mobs": { "kind": "hub", "parent": "arena", "digest": "…", "client": true, "calls": ["arena"] },
    "combat": { "kind": "spoke", "parent": "arena", "digest": "…", "client": true, "calls": ["arena"], "replicas": 2 }
  }
}
```

| Field | Meaning |
|---|---|
| `kind` | `hub` or `spoke`. |
| `parent` | The type that owns this one. Every type but the root has one. |
| `digest` | SHA-256 of the module, hex. |
| `client` | Players may call this type and subscribe to its topics. |
| `calls` | Types this type may call and subscribe to; `*` for any. A call or subscription to a type not listed is `Denied`, and the message names the caller type and the target (`may not call`). |
| `persist_every_ms` | Hubs: snapshot interval, 5,000 to 60,000 (default 30,000). |
| `evict_after_ms` | How long an unused instance keeps running (default 5 minutes, at most 30). |
| `replicas`, `concurrency` | Spokes: replicas kept running (default 1, at most 64), and calls each serves at once (default 16, at most 256). |
| `max_replicas` | Spokes: scale between `replicas` and this many, at most 64. The platform adds replicas once calls have waited at them for 2 seconds, and takes one away once they have been nearly idle for 30 seconds; calls go to the replica where the fewest wait. Without it, always `replicas`. |
| `memory_mb` | Memory per instance in MB: default 64, at most 512. Leaving it out of a later deploy uses 64 again on the next start of that type. An instance already running keeps the previous limit until it restarts. The same is true of the other limits. Each running instance reserves this times its copies, and reserved memory is billed by the GB-hour ([usage and budgets](operations#usage-and-budgets)). |
| `fuel_per_call` | Fuel for one call: default 50,000,000, from 1,000,000 to 1,000,000,000. A start, a snapshot, and a stop each have a budget too, and a start from a snapshot has more than one call's (ck-exec 0.28.0): see [each kind of run](operations#each-kind-of-run-has-a-fuel-budget-and-a-deadline). |
| `mailbox` | Calls that may wait at one instance: default 1,024, at most 4,096. Past it, a call is answered `Busy`. |
| `deadline_ms` | How long the handler itself may run, in milliseconds: default 2,000, from 10 to 10,000. Passing it crashes the instance: it restarts from its last snapshot, and unsaved changes are lost. A player call also has its own wait of 5 seconds, which covers time in the mailbox and time spent placing the instance. If that expires first, the caller gets `DeadlineExceeded` and the instance keeps running. |
| `seed_b64` | Bytes every new instance of the type is spawned with; the root hub's seed is its app's starting state. |
| `scopes` | The platform data the type's instances may use: `players.read`, `players.write`, `world.read`, `world.write`, `grids.read`, `grids.write`, `permissions.write`, `access.read`, `access.write`, `safety.write`. None by default; see [world and platform data](world-and-platform-data). |

A limit outside its range is brought into it, not refused. A manifest whose only type is the
root hub is valid. `execDeploy` refuses a manifest with
`BAD_REQUEST`, naming every problem, when:

- a type's name is not 1–64 letters, digits, `-` or `_`;
- the root is missing, is not a hub, or has a parent; another type has no parent, or names a
  parent or a `calls` entry that is not defined;
- a `digest` is not 64 hex characters;
- a hub sets `replicas`, `max_replicas` or `concurrency`, or a spoke's `max_replicas` is outside
  `replicas` to 64;
- a scope is not one of those above.

## A hub

```rust
use ckx_sdk::prelude::*;

#[derive(Default, Serialize, Deserialize)]
struct Counter {
    total: i64,
}

impl Hub for Counter {
    fn spawn(_ctx: &Ctx, _seed: &[u8]) -> Result<Self> {
        Ok(Self::default())
    }
    fn load(_ctx: &Ctx, snapshot: &[u8], _from_version: u64) -> Result<Self> {
        decode(snapshot)
    }
    fn persist(&mut self, _ctx: &Ctx) -> Result<Vec<u8>> {
        encode(self)
    }
    fn handle(&mut self, ctx: &Ctx, call: Call<'_>) -> Result<Vec<u8>> {
        match call.method {
            "add" => {
                self.total += call.decode::<i64>()?;
                ctx.publish("total", &encode(&self.total)?);
                encode(&self.total)
            }
            "get" => encode(&self.total),
            other => Err(Error::unknown_method(other)),
        }
    }
}

ckx_sdk::export_hub!(Counter);
```

## A spoke

A spoke is stateless. `Spoke` is `start` and `handle`; it has no snapshot, no timers and no
subscriptions. A spoke that sets a timer gets `timers are for hubs`. Its key is empty, and
`ctx.call` to it uses an empty key: the host picks the replica. Export it with
`ckx_sdk::export_spoke!`.

`call.caller` says who is calling: a player (`Caller::Player(user_id)`), another instance, the
platform, a developer of the app, or your organization's own game server (`Caller::Org`, whose
player is the server's word: see
[your organization's game servers](operations#your-organizations-game-servers)). The platform
sets it; a handler can trust it for authorization. A hub calls
other instances with `ctx.call(type, key, method, bytes)` and publishes to its subscribers with
`ctx.publish(topic, bytes)`. Payloads are bytes; `encode` and `decode` use MessagePack with
named fields, which game clients decode into plain objects.

Have the platform build it: `execBuild` compiles your crates' sources, with no Rust toolchain
on your machine; see [builds and starter packs](builds). To test and build on your own machine,
with the platform's checks, use the open [dev kit](develop-locally): `ckx-sdk` is on crates.io,
and `cargo test` runs your hubs against a fake of the platform. Players run their own code on
grids they own the same way, as [mods](mods), and in their visitors' browsers as a mod's [CLIENT
half](client-halves).

### What one call may send and return

Each call into a handler gets a fuel budget and a deadline from the manifest, and these platform
bounds besides:

- **What it sends.** One call may send at most 16,384 messages and 32 MiB of payload in all,
  counting `ctx.call`, sends, `ctx.publish`, realtime events, platform data requests and
  subscribing or unsubscribing. Past that, or while the app's instances on the host have 128 MiB
  of output the platform has not taken yet, a call, a platform data request or a subscription is
  answered `Busy`, a send or an event returns `Busy`, and a publish is dropped.
- **What it returns.** A reply, a result or an error, is at most 4 MiB; a larger one is answered
  `Internal` instead.
- **What it saves.** A snapshot is at most 8 MiB. A larger one fails to save and the last one
  stands, so the hub restarts from it after a crash.
- **What `spawn`, `load` and `persist` say when they fail.** Their error is cut to 4 KiB.
- **What a start and a snapshot may use.** `spawn`, `persist`, and a stop each have one
  call's fuel and the type's `deadline_ms`. `load` has one call's fuel plus 256 for each byte
  of the snapshot it reads (ck-exec 0.28.0). A hub whose start fails in its own code is held
  back, longer after each failure: see
  [a hub that cannot start](operations#a-hub-that-cannot-start-is-held-back-and-the-platform-tells-you).

These hold for [mods](mods) too, within a mod's own limits.

## Deploying

`execDeploy` takes the manifest as JSON and each module the app has not uploaded before (base64
with its digest), or the id of a build whose modules the manifest names, and makes the new
version active. Running instances of the types it keeps pick it up when they next start; a hub
whose timer is pending doesn't go idle while players are in the app, so restart its type
(`execRestartType`) to move it at once. The instances of a type the new version drops are
persisted and stopped right away, and the type leaves the switched-off list (see
[operations](operations#instances-and-versions)). It needs the organization's `manage_compute`
permission. Moving a game off the compute modules: [port a compute module](port-a-compute-module).

```graphql
mutation {
  execDeploy(input: { appId: "…", manifestJson: "{…}", artifacts: [{ digest: "…", wasmBase64: "…" }] }) {
    version
  }
}
```

## Connecting players

CrowdyJS and CrowdyCPP do all of this for you; see [connect from a game](connect-from-a-game).
Underneath, with the app-scoped token of the app as the Bearer token, `execConnect` returns a
host and a connect token valid for 60 seconds:

```graphql
mutation {
  execConnect(appId: "…", nodeType: "arena", key: "m1") {
    gatewayUrl
    token
    host
    expiresAt
  }
}
```

Passing `nodeType` and `key` puts the player on the host that runs that instance, starting it if
needed. Then open a WebSocket to `{gatewayUrl}/v1/connect?token={token}`. The host checks the
token before it accepts the WebSocket: a refused token is answered `HTTP 401`, with the reason as
the body, and no socket opens; ask `execConnect` for a fresh token and connect again. A player
who already holds 16 sessions to the app through that host is answered `HTTP 429` the same way.
A browser sees only a failed connection; what each SDK reports is in
[connect from a game](connect-from-a-game#when-the-gateway-refuses). (Hosts before ck-exec 0.10.0
opened the socket and then closed it with code `4401`, which the SDKs report as `Denied`.)

When what a connection rests on ends while it is open, the host closes it with code `4403` and
the reason (ck-exec 0.16): the app revoked or suspended the player's access, their grant
expired, they signed out (that session, or everywhere, as changing the password does), they
withdrew the app's authorization, Crowded Kingdoms blocked the account, or, for a developer's
connection, they left the organization. It is final: do not reconnect. For 90 seconds the host
also refuses the connect tokens that cut covers if they were minted before it (`HTTP 401`,
"access ended"); after that `execConnect` refuses for as long as the cause lasts.

### The wire protocol

One binary WebSocket message per frame, little endian. `str8` is a one-byte length and UTF-8
bytes, `str16` a two-byte length and UTF-8 bytes. Payloads are MessagePack.

| Frame | Direction | Layout |
|---|---|---|
| call | client → host | `0x01` rid `u32`, type `str8`, key `str16`, method `str8`, payload |
| subscribe | client → host | `0x02` rid `u32`, type `str8`, key `str16`, topic `str8` |
| unsubscribe | client → host | `0x03` rid `u32`, type `str8`, key `str16`, topic `str8` |
| ping | client → host | `0x04` nonce `u32` |
| call-as | client → host | `0x05` rid `u32`, player `u64`, type `str8`, key `str16`, method `str8`, payload. Only on a [game server's connection](operations#your-organizations-game-servers) |
| vouch | client → host | `0x06` rid `u32`, player `u64`, pass `str16`. Only on a game server's connection, to show [a player's pass](operations#an-app-can-require-the-players-pass) (ck-exec 0.27.0) |
| reply | host → client | `0x81` rid `u32`, status `u8`, payload |
| push | host → client | `0x82` type `str8`, key `str16`, topic `str8`, payload |
| pong | host → client | `0x84` nonce `u32` |

A subscribe is answered with a reply carrying its rid, and so is a vouch. The root hub's key is
empty, and so is a spoke's: the host picks a replica.

| Status | Value | Meaning |
|---|---|---|
| `Ok` | 0 | The payload is the handler's reply. |
| `AppError` | 1 | The handler returned an error; the payload is its message. |
| `Busy` | 2 | Refused before the handler ran: the instance's mailbox is full, or the player's call limit ("rate limited", saying when to retry). Retry with backoff. |
| `Moved` | 3 | The instance moved. Retry; a fresh `execConnect` may pick a closer host. |
| `NotFound` | 4 | No such type in the app's active version. |
| `DeadlineExceeded` | 5 | No reply in time. If the handler passed the type's `deadline_ms`, the instance restarts from its last snapshot and unsaved changes are lost. If the caller's own wait expired while the call was still queued or the instance was still being placed, the instance keeps running. |
| `Denied` | 6 | Players may not call that type, the method or topic is reserved, the module was built before its SDK knew the caller (a developer, or an organization's game server), a game server's call for a player needs [the player's pass](operations#an-app-can-require-the-players-pass) (the message starts `PASS_REQUIRED: `), a game server's vouch was not taken (`PASS_INVALID: `), or (from a host before the pause and switch statuses) the app or type is switched off or paused. The message says which. |
| `RateLimited` | 7 | The root hub's rate limit. |
| `Unavailable` | 8 | The platform could not place or reach the instance, for example the app is at its instance or memory limit, or a new version is not ready on that host yet (the message says why). A message that starts `START_FAILED: ` means the hub's start failed in its own code (ck-exec 0.28.0): calling again does not help until the code or its saved state changes ([a hub that cannot start](operations#a-hub-that-cannot-start-is-held-back-and-the-platform-tells-you)). See below for when it is safe to retry. |
| `Internal` | 9 | A platform fault. |
| `Trapped` | 10 | The handler crashed; the instance restarts from its last snapshot. |
| `BadRequest` | 11 | A malformed frame or request. |
| `AppPaused` | 12 | The app is paused by billing. The message names the cause, and `execConnect` sends the same fact as `APP_PAUSED` with `extensions.reason`. Not retried. An older host still answers `Denied`. |
| `AppDisabled` | 13 | The whole app is switched off. `execConnect` sends `APP_DISABLED`. Not retried. An older host still answers `Denied`. |
| `TypeDisabled` | 14 | This node type is switched off. `execConnect` sends `TYPE_DISABLED`. Not retried. An older host still answers `Denied`. |

### Did the handler run?

What a status says about whether your handler ran, for a player's call and an instance's
`call` alike:

- **It ran:** `Ok`, `AppError`, `Trapped` (it crashed; its state since the last snapshot is
  lost, what it sent stays sent) and `Internal`.
- **It did not run:** `Busy`, `RateLimited`, `Denied`, `AppPaused`, `AppDisabled`,
  `TypeDisabled`, `NotFound`, `BadRequest`, and an `Unavailable` refused before the call was
  sent (placement: the app's instance or memory limit, no host free, a start that failed; or a
  new version not ready on that host yet). These are safe to retry, with two exceptions. A
  pause or a switch stays refused until the cause is gone. An `Unavailable` whose message
  starts `START_FAILED: ` (ck-exec 0.28.0) stays refused until the hub's next start is
  tried, and the message says when: a call before then gets the same answer and starts
  nothing. Read a code only at the start of a message, never further in.
- **Unknown:** an `Unavailable` after the call was sent (the link to the host running it was
  lost, or that host went away) and a `DeadlineExceeded` from the caller's own wait (the call
  was still queued, or the instance was still being placed). The handler may have run, and the
  platform may already have sent the call once more, so a handler that must not run twice should
  take a request id and remember it. A `DeadlineExceeded` from the handler's own `deadline_ms`
  is the other kind: the handler was running, the instance crashed, and it restarts from its
  last snapshot.

The platform resends a call answered `Moved`, or answered `Unavailable` by the host it was
relayed to, at most twice before you hear anything; a one-way `send` is never resent. Only the
message tells the two kinds of `Unavailable` apart. When your code calls the platform's node API
and the Application API is too busy to start the work (`PLATFORM_BUSY`), the call fails `Unavailable`:
it did not run, and a retry after a second is safe. From Application API v2.97.0 a
`world.set_voxels` or `world.set_chunk` that cannot be recorded within 5 seconds fails the
same way, with nothing written
([world and platform data](world-and-platform-data#errors-and-limits)).

Next: [timers, subscriptions and presence](timers-and-presence).
