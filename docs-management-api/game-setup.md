---
slug: game-setup
sidebar_position: 3
title: Set up a game & entitle players
---

# Set up a game and give players access

Bringing a game online involves two roles:

- **The admin** (an org owner / studio) sets the game up: an organization, an app, and one or more **access tiers**.
- **Players** then get access to that app — either automatically (open‑by‑default) or by an explicit grant.

**Entitlements** — who may play, at which tier, and which runtime permission keys that tier carries — are defined here on the **Management API**. The **[Application API](/application-api/intro)** enforces them at runtime: on a player's first connect it mirrors the entitlement and provisions the matching world‑grid permissions, and **Buddy** (the UDP server) checks both app‑ and grid‑level permissions on every spatial message.

All operations below are available in the **[Management UI](/management-ui/intro)** and via GraphQL with a user session token or an **org API token**. Exact field names per version are in the **[schema reference](/management-api/reference/graphql-overview)**.

---

## 1. Admin: set up your game

### a. Create an organization

You become the org owner (full `manage_apps` / `manage_environments` permissions).

```graphql
mutation { createOrganization(input: { name: "Acme Games", slug: "acme" }) { orgId } }
```

### b. Create an app

Creating an app **automatically provisions a free, default access tier** holding the standard runtime permission keys (`access`, `teleport`, `update_voxel_data`, `use_voice_chat`). That single step makes the app **immediately playable** and is what enables open‑by‑default access (next section).

```graphql
mutation {
  createApp(input: { orgId: "ACME_ORG_ID", name: "My World", slug: "my-world", datacenter: "va", status: LIVE, visibility: PUBLIC }) {
    appId
  }
}
```

`createApp` requires the **`manage_apps`** permission on the org (org owners have it by default). `datacenter` is required and permanent, because all of an app's data lives in one datacenter: pass a `code` that `placeableDatacenters` lists with `placeable: true`. `status` is one of `DRAFT`, `LIVE`, `ARCHIVED`; `visibility` is `PUBLIC`, `UNLISTED`, or `PRIVATE` (only `PUBLIC` + `LIVE` apps surface in the marketplace). Status and visibility decide only whether the app is listed, not who may play: a `DRAFT` or `PRIVATE` app admits every player while it has a free default tier, and only an `ARCHIVED` app refuses players. Who plays is your choice, through the app's access tiers ([section 2](#2-how-players-get-access)).

**Manage the app over its lifecycle** (also `manage_apps`):

```graphql
# Update metadata: name, description, visibility, status, metadata.
mutation { updateApp(appId: "APP_ID", input: { description: "Now with voxels", visibility: UNLISTED }) { appId } }

# Take an app offline without deleting it (sets status to ARCHIVED).
mutation { archiveApp(appId: "APP_ID") { appId status } }
```

Read an app's current state any time with the `app(appId)` query — including the routing fields (`applicationApiUrl`, `splitMode`, `deploymentTarget`) covered in step **d**.

### c. (Optional) Define additional access tiers

Add tiers for premium/paid access, or to grant a narrower/broader set of permissions. List assignable keys with the `runtimePermissions` query.

```graphql
mutation {
  createAccessTier(input: {
    appId: "APP_ID",
    name: "Premium",
    isFree: false,
    isDefault: false,
    permissionKeys: ["access", "teleport", "update_voxel_data", "use_voice_chat"]
  }) { tierId }
}
```

Tier operations require the **`manage_access_tiers`** permission. Edit or retire tiers with `updateAccessTier(tierId, input)` and `archiveAccessTier(tierId)`, and list an app's tiers (no auth) with `appAccessTiers(appId)`.

> **Opting out of open‑by‑default:** if you do **not** want anonymous/auto access, remove (or never create) a tier that is both `isFree` **and** `isDefault`. Players then only get access through an explicit grant (below). A player the free tier already admitted keeps that grant until you revoke it (`revokeAppAccess`), so close an app before players find it, or revoke them afterwards. Members of your organization who hold `manage_apps` or `moderate_safety` get in without a grant.

The four code keys (`write_server_code`, `run_server_code`,
`write_client_code`, `run_client_code`) are **not** in the generated default
tier. Add them only to tiers intended for authors or mod users; see
[mods](/exec/mods).

### c.1 (Optional) Censor player code with strict admission

New apps default to `IMPLICIT_ALLOW` (censorship off). To require studio
approval for every running player artifact:

```graphql
mutation {
  setAppCodeAdmissionMode(appId: "APP_ID", mode: ALLOW_LIST)
}
```

`ALLOW_LIST` is strict: self-authored code in its author's own grid still waits
for the code, author, or authoring org to be admitted. Deploy and compile remain
available; only execution is gated.

```graphql
mutation {
  admitAppCode(input: {
    appId: "APP_ID"
    subjectKind: AUTHOR
    subjectRef: "PLAYER_USER_ID"
  }) {
    admissionId
    admittedAt
  }
}
```

Use `appCodeAdmissions` to inspect active/history rows and
`revokeAppCodeAdmission` to drain admitted code. Writes require
`manage_compute`; reads require `view_compute_diagnostics`. Admission never
grants source access — closed source remains author-only with no moderation
override.

**Mods.** A player's [mod](/exec/mods) is admitted by its own id or its
marketplace listing (`subjectKind: CODE`) or by its owner
(`subjectKind: AUTHOR`); until then, switching it on is refused. For a hostile
listing, switch off every install of it at once with `execModSetSwitch` and
the listing's id (Application API, `manage_compute`).

### c.1a (Optional) Choose how claims confer grid ownership (P4a)

Games differ on how a player comes to **own** a grid. Configure the app's
claim policy (requires `manage_apps`):

```graphql
mutation {
  setAppGridClaimPolicy(appId: "APP_ID", policy: SELF_CLAIM)
}
```

`SELF_CLAIM` (default) lets `claimGridOwnership` assign ownership directly;
`APPROVAL` turns claims into requests your designated approvers accept;
`INVITE` requires a standing invite. `setAppGridClaimPolicy` refuses
`MARKETPLACE_ONLY` while paid grid sales are off the public API. Changing
policy never revokes existing ownership rows.

### c.2 (Optional) Take a markup on player usage

Player usage bills the **player's own wallet**, never the org — see
**[Player wallets & billing](/management-api/player-billing)**. One knob
belongs to the studio:

- **Rate-card markup** (`setPlayerRateMarkup`, `manage_billing`): basis
  points added on the platform's base player rates — the studio's usage
  revenue, always itemized separately in the player's spend history.

`appPlayerUsage` (`view_compute_diagnostics`) shows per-player consumption;
`appPlayerMarkupAccrued` (`view_billing`) totals accrued markup income.

### c.3 Decide who the game is for

Crowded Kingdoms admits players aged 13 to 17 (since 2026-11-04). Every app whose minimum age is
under 18 admits them, and must keep its safety log on, give players the communication
controls, and appoint a moderator (a member holding a custom role with `moderate_safety` assigned
either organization-wide or for that specific app; an admin alone does not count). A game for
adults sets its minimum age to 18:

```graphql
mutation { updateApp(appId: "42", input: { minPlayerAge: 18 }) { effectiveMinPlayerAge } }
```

See **[Players under 18 and player safety](/overview/player-safety)** for what changes and what a
game needs, and **[Age, country and who may play](/management-api/age-and-territory)** for the
checks every sign-in passes. Documents of your app's own, which its players accept on top of the
platform's, are set with `setAppRequiredDocuments` ([Legal documents](/management-api/legal-documents)).

### c.4 Decide how long an idle player stays connected

A player's realtime session ends after **15 minutes without gameplay input** (since 2026-11-10),
and every SDK reports it as inactive instead of reconnecting. Gameplay input is what a player
does: moving, editing the world, sending messages, voice and video. Heartbeats and keyframes that
repeat an unchanged state do not count, so a client left open on a menu ends like one that was
closed without signing out. Reconnect on the player's next input.

Every app has the 15-minute default until it sets its own `idleTimeoutSeconds`: 60 to 86400
seconds, `0` to turn the timeout off, or `null` to go back to the default.
`effectiveIdleTimeoutSeconds` reads the result. A change applies to players already connected
within about a minute. In Crowdy Studio it is the app's **Idle timeout** card.

```graphql
mutation {
  updateApp(appId: "42", input: { idleTimeoutSeconds: 1800 }) {
    idleTimeoutSeconds
    effectiveIdleTimeoutSeconds
  }
}
```

What each client sees: [the release on the wire](/replication-api/wire-formats#session-released--command_session_released-28)
(native clients), [`IDLE_TIMEOUT`](/application-api/graphql-udp-proxy-api#realtime-connection-events) on the
GraphQL UDP proxy, and the `inactive` realtime status in [CrowdyJS](/crowdyjs/readme).

### c.5 Cap the speakers each player receives

A player receives spatial voice and webcam video from every actor in range, and the bill counts
every stream delivered. Your game can instead name, for each player, whose voice and whose camera
it receives (`udp.setSpeakers` in CrowdyJS, `Connection::setSpeakers` in CrowdyCPP,
`client.udp.set_speakers` in CrowdyPy); the realtime servers send nothing else of that kind, so a
stream a list leaves out is not billed. A player whose game names no list receives everyone in
range, as before.

The app sets the most speakers a list may name: `maxVoiceSpeakers` and `maxVideoSpeakers`, 1 to 32
each, or `null` for 32. A longer list is refused, and lowering a number narrows lists already sent.
Game clients read the app's numbers from `gameClientBootstrap`.

```graphql
mutation {
  updateApp(appId: "42", input: { maxVoiceSpeakers: 8, maxVideoSpeakers: 9 }) {
    effectiveMaxVoiceSpeakers
    effectiveMaxVideoSpeakers
  }
}
```

The message on the wire: [speaker lists](/replication-api/wire-formats#speaker-lists-client_media_speakers-47).

### d. Choose where the app runs

Your app needs a **Application API** to serve runtime traffic, and there is one way to get it: the **shared platform**. Publish with `publishAppToShared` and the app is immediately served by that tier's shared Application API fleet, scoped by your `appId`, in the datacenter you chose when you created it. You do not provision VMs or wait for a stack.

> **Availability:** **shared platform hosting** is the only hosting model. Self-serve customer environments — the developer sandbox (`environmentClass: "dev_single"`) and multi‑VM dedicated stacks — were **retired**, and their mutations are no longer in the published SDL; private environments exist only by Enterprise Agreement. If you are following an older guide that starts with `createEnvironment`, stop: see **[Shared environment & billing](/management-api/shared-environment)** instead.

Whichever hosting you use, query the app's routing fields (`applicationApiUrl`, `splitMode`, `deploymentTarget`) before a player joins so the client connects to the right **Application API**. See **[Shared environment & billing](/management-api/shared-environment)** for the shared model and routing fields, and **[Loading an app's Application API](/crowdyjs/shared-environment-routing)** for the client walkthrough.

---

## 2. How players get access

There are two paths — most public games use the first.

### Open‑by‑default (zero‑friction)

If the app has a **free + default** tier (the one `createApp` made for you), then **any player is automatically granted that tier the first time they connect** — no per‑player admin action. The Application API resolves the entitlement on connect, mirrors it into the per‑tenant game database, and grants the player the app's default **world‑grid permissions**. From that point Buddy authorizes their spatial traffic.

### Explicit grant (admin‑controlled)

For premium tiers, or for apps that opted out of open‑by‑default, the admin grants a specific player a specific tier:

```graphql
mutation { grantAppAccess(input: { appId: "APP_ID", userId: "PLAYER_USER_ID", tierId: "TIER_ID" }) { appUserAccessId status } }
```

When you change what a tier grants, `resyncTierGridPermissions(appId)` re-applies each player's tier keys on the app's default world grid. It only adds keys: a key the tier no longer carries stays until you revoke it.

The grant propagates to the Application API automatically (the matching grid permissions are provisioned server‑side via replica‑sync), so the player is authorized end to end — again with no direct database access.

### Revoking, suspending and banning

Revoke a player's access with `revokeAppAccess(appId, userId, reason, reportId)` and restore a
revoked player with `unrevokeAppAccess(appId, userId, reason)`. For a ban that lifts by itself,
suspend their access instead:

```graphql
mutation {
  suspendAppAccess(
    appId: "APP_ID"
    userId: "PLAYER_USER_ID"
    until: "2026-11-01T00:00:00Z"
    reason: "Repeated harassment"
  ) {
    suspendedUntil
  }
}
```

`until` is at most 365 days away; `unsuspendAppAccess(appId, userId, reason)` lifts an active
suspension early (returning the existing record unchanged without updating `updatedAt` or writing
an audit entry if the player is not currently suspended or the suspension has already lapsed).
`unrevokeAppAccess` sets `status` back to `active` without changing `tierId`, `expiresAt`,
`subscriptionId`, or `suspendedUntil` (a no-op if not `revoked`; `NOT_FOUND` if the player has no
access record). All four moderation mutations accept an optional `idempotencyKey` for safe retries
(keys expire after 24 hours; reusing a key with different arguments returns
`IDEMPOTENCY_CONFLICT`).

Granting access (`grantAppAccess`) and editing access tiers require **`manage_access_tiers`**.
Suspending, unsuspending, revoking, and unrevoking require **`moderate_players`** or
**`manage_access_tiers`**, so dedicated moderators can ban and restore players (organization-wide
or scoped to a single app via `setAppMemberRoles`) without managing paid tiers. Your app's
[ck-exec](/exec/world-and-platform-data) code can also suspend, unsuspend, or revoke access with
the `access.write` scope.

Every `suspend`, `unsuspend`, `revoke`, and `unrevoke` action that changes access state records an
audit row in `app_moderation_actions` (readable newest first via `appModerationActions`) carrying
the timestamp, actor (`user`, `exec_hub`, or `system`), optional `reason` (trimmed, up to 500
characters), `untilAt`, and optional `reportId` (verified to belong to the same app and involve the
moderated player). Search players on an app by exact `userId` (ordered first when `query` is
numeric) or gamertag prefix with `appPlayerModerationLookup`. On all four mutations, modifying your
own access fails with `BAD_USER_INPUT`, and modifying access for an organization admin fails with
`FORBIDDEN` unless the caller is a platform super admin. See
[Safety reports and moderation](/application-api/safety-reports#fast-banning-player-lookup-and-moderation-history)
for moderator role setup and the Studio quick-ban workflow.

Revoking or suspending cuts everything the player does in your app, at once:

- Their gameplay tokens for the app stop working, and their realtime connection is dropped. Channel messages stop reaching them and theirs stop reaching the channel.
- Their [ck-exec](/exec/connect-from-a-game#when-the-gateway-refuses) connections to your app close with code `4403`, and their mods in your app stop until the suspension ends or you restore them.
- Signing in to the app is refused with `ACCESS_REVOKED`, or `ACCESS_SUSPENDED` with `suspendedUntil`. So are their other calls into the app: purchases, model calls, joining a channel or a team, and the like. Your server code's `players.features` answers no features for them and `players.check_permission` answers false.

What is the player's own stays readable: their wallet, receipts and their own input logs. A member of your organization keeps their developer access. A grant that expires is cut the same way within a minute, but it is not a sanction: the player can buy or be granted access again. A suspension lapses by itself; lifting either restores nothing live, and the player connects again. None of these codes tells the player to buy anything, and a player with no access to an app with no free tier gets `ACCESS_NOT_GRANTED`.

To keep a player out of one channel or team without touching their access to the app, ban them from it: `banChannelMember(groupId, userId, reason)` or `banTeamMember(...)`, with the group's **`manage_members`** permission. They are removed, the channel stops reaching them, and joining, requesting to join and being added are refused with `GROUP_MEMBER_BANNED` until `unbanChannelMember` / `unbanTeamMember`. Leaving or being removed does not lift a ban.

Crowded Kingdoms can also block an account across the whole platform, on every app. Its requests and sign-in are then refused with `ACCOUNT_BLOCKED` (with `blockedUntil` for a timed block). Your game shows the refusal; there is nothing for it to do.


---

## 3. The player's flow

1. **Sign in.** A browser game sends the player to Studio's hosted sign-in (`client.portal.signIn`) and gets the app-scoped token back, so it skips step 2; see the **[Build a game](/build-a-game/intro)** tutorial. A native client registers or logs in through the Management API (`register` / `login`) and holds the **identity session token**.
2. **Mint an app token** for this app with `mintAppToken` (native or first-party). This is the **app-scoped token** used for gameplay; the session token is rejected by the Application API. The first token a player gets auto-grants access on free tiers. See **[Portals & app-scoped tokens](/management-api/portals-and-app-tokens)**.
3. **Connect** with [CrowdyJS](/crowdyjs/intro), the [Unreal SDK](/unreal-sdk/intro), or a raw UDP client, pointed at the app's `applicationApiUrl` (returned by the mint), sending the app-scoped token as the Bearer.
4. **Play** — send actor, voxel, text, audio, and client‑event updates. The Application API and Buddy authorize each message against the player's tier and grid permissions. Refresh the app token (`refreshAppToken`) before it expires.

---

## What happens under the hood

```
Management API                         Application API (per app `applicationApiUrl`)            Buddy (UDP)
──────────────                         ──────────────────────────────            ───────────
app + access tier (free, default)
        │  open-by-default on 1st connect (or explicit grantAppAccess)
        └────────────────────────────► mirror app_user_access
                                        + grant default world-grid permissions ──► enforces app + grid
                                                                                    permissions per message
```

A player with an **active tier** on an app is authorized everywhere that matters — no manual grid setup, no database writes by the integrator.

---

## The permission keys

`runtimePermissions` returns the assignable set. There are nine, and the last five are the ones people are surprised by.

| Key | What it allows | App scope | Grid scope |
| --- | --- | :-: | :-: |
| `access` | Access an app runtime. Without it nothing else matters. | ✓ | ✓ |
| `teleport` | Teleport within an app runtime | ✓ | ✓ |
| `update_voxel_data` | Update voxel data | ✓ | ✓ |
| `use_voice_chat` | Use voice chat | ✓ | ✓ |
| `write_server_code` | Author and deploy player **server** code | ✓ | ✓ |
| `run_server_code` | Run admitted player **server** code | ✓ | ✓ |
| `write_client_code` | Author and deploy player **client** code | ✓ | ✓ |
| `run_client_code` | Run admitted player **client** code | ✓ | ✓ |
| `use_studio_agent` | Use the app-scoped Agentic Crowdy Studio orchestrator | ✓ | — |

The generated default tier carries the **first four**. Everything below the line is opt-in, per tier.

**`run_server_code` is what mods need.** Switching a player's [mod](/exec/mods) on requires *effective* `run_server_code`: on the player's access tier and on the grid. A tier that carries `write_server_code` without it lets players build and deploy mods that are then refused when they switch them on.

## Two scopes, and the one that does not follow a tier edit

Every key except `use_studio_agent` is checked at **two** scopes, and code execution requires **both**:

- **App scope** — the access tier the player is on.
- **Grid scope** — a per-user, per-grid row, mirrored from the tier **on the player's first connect**.

That mirroring is one-way and one-time. It is what makes the happy path effortless, and it is the trap:

> **Editing a tier does not re-mirror to players who have already connected.** They keep the grid-scope permissions they were given the first time they entered, however many times you update the tier afterwards. New players get the new set; existing ones do not.

So a permission added to a live game reaches its existing players only if you also grant it at grid scope:

```graphql
mutation {
  grantGridPermissions(input: {
    appId: "APP_ID", gridId: "GRID_ID", userId: "USER_ID",
    permissionKeys: ["run_server_code", "run_client_code"]
  }) { __typename }
}
```

Two things about that call, both of which return a clear error rather than failing silently:

- It is **app-resident** — send it to the app's own `applicationApiUrl` (from `mintAppToken`), not the shared entry name. The shared name answers from whichever datacenter you land in and will tell you to reconnect.
- It needs an **app-scoped token**, not an identity session token.

## What a new app developer should check first

1. **The default tier's keys.** `appAccessTiers(appId)` — is `isDefault` present, and does it carry what your game actually needs? Four keys is the generated default, not a recommendation.
2. **`run_server_code` at both scopes**, if players run [mods](/exec/mods) at all.
3. **The Studio agent policy**, if you use the agent: it is fail-closed on a rebuilt fleet and reports `AGENT_APP_KILLED` until an operator enables it for your app.
4. **The org runtime wallet** — `app(appId){ runtimeStatus runtimeDenialReason }`. A denied wallet stops server code independently of every permission above, with its own message.
5. **Who the game is for** — `app(appId){ minPlayerAge effectiveMinPlayerAge replayLoggingEnabled }`. An app that admits players under 18 keeps its safety log on ([c.3](#c3-decide-who-the-game-is-for)).
6. **How long an idle player stays connected** — `app(appId){ effectiveIdleTimeoutSeconds }`: 900 (15 minutes) unless you set your own ([c.4](#c4-decide-how-long-an-idle-player-stays-connected)). A game whose players watch without acting for long stretches sets a longer one, or `0`.

---

## Quick reference

| Goal | Admin does | Players get access via |
| ---- | ---------- | ---------------------- |
| Open/public game | `createApp` (keeps the free default tier) | Open‑by‑default on first connect |
| Invite‑only / paid | `createApp`, then remove the free default tier and define paid tiers | Explicit `grantAppAccess` per player (or after purchase) |
| Premium tier on an open game | `createApp` + `createAccessTier` (premium) | Free tier auto; premium via `grantAppAccess` |

See the **[GraphQL schema reference](/management-api/reference/graphql-overview)** for exact inputs, and **[Connecting game clients](/management-ui/client-integration)** for the endpoints.
