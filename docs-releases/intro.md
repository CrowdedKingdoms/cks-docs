---
slug: intro
sidebar_position: 1
title: Changelog
---

# API changelog

Notable, consumer-facing changes to the public Crowded Kingdoms APIs (Management API,
Game API, Replication API) and SDKs. Newest first.

The intent is that a breaking change ships with a deprecation window: the field keeps
working and is marked `@deprecated` in the schema (visible in the
[reference](/management-api/reference/graphql-overview) and the downloadable SDL) until
a stated removal date. **Four removals did not get one**, and each is called out in
its own entry rather than left to be discovered: the customer-provisioned
environment surface on [2026-07-27](#2026-07-27), the dev sign-in bypass on
[2026-08-20](#2026-08-20), the game API's legacy engines on
[2026-09-28](#2026-09-28-dev-the-legacy-engines-removed) on the dev environment, which test
followed on 2026-10-04 and production on 2026-10-06, and Crowdy Games hosting on
[2026-10-29](#2026-10-29-crowdy-games-retired-host-your-game-yourself) on every
environment. Treat **the published SDL as the authority** on what exists today; this page
is the record of how it got there.

Older entries describe the game API's legacy engines (game models, automations, compute
modules and player code), which ck-exec replaced. Their links lead to the matching section
of [from the legacy engines](/exec/from-the-legacy-engines), which maps what you used to
what you use now.

:::note[`crowdy-compute` was never publicly distributed]

Several entries below announce a `crowdy-compute` CLI. It was an internal
convenience and **was never published**. The entries are left as written because
this page is a historical record. The compute modules it deployed were replaced by
ck-exec, which builds and deploys through the game API (`execBuild`, `execDeploy`); its
own CLI is not published either. See
[from the legacy engines](/exec/from-the-legacy-engines#build-and-deploy). To build and test
on your own machine, use the open [dev kit](/exec/develop-locally).

:::

## 2027-01-01 (Application API v2.109.0 and Studio v1.79.0 on dev: Player AI Agent Studio Hub)

Live on `dev`; test and production follow separately.

- **Onboarding readiness, App Picker, and agent settings.** Verified adult owners check readiness (`myAgentReadiness`), toggle per-app model provider consent from Studio (`setMyModelProviderConsent`), browse opted-in apps (`externalAgentApps`, `availableAgentModels`), and configure `description`, `defaultModel`, and server-enforced `paused` (`AGENT_PAUSED` on `/v1/model/*`) via `updateMyAgent`.
- **Per-agent access control, remote commands, and live heartbeats.** Owners configure controller modes (`OWNER_ONLY`, `ALLOWLIST`, `FRIENDS`, `GROUP`, `PUBLIC_OPT_IN`) and granular scopes (`setAgentAccessMode`, `grantAgentController`, `revokeAgentController`, `agentControllers`, `myControlledAgents`). Owners and authorized adult controllers send remote commands (`sendAgentCommand`, `agentCommands`) and read live telemetry (`agentLiveStatus`); agent runners poll/ack commands (`pollAgentCommands`, `ackAgentCommand`), read candidate policies (`myControllerPolicy`), and report heartbeats (`reportAgentHeartbeat`).
- **Per-agent spend caps, cost tracking, and activity audit.** Owners inspect per-agent model and platform spend (`myAgentUsage`), set individual UTC-day and UTC-month micro-USD caps (`setAgentSpendCap`, returning `AGENT_SPEND_CAP_REACHED` without automatic card recharge), and review sign-in/credential/ACL/cap timelines (`agentAuditEvents`). See [AI agents](/management-api/ai-agents).

## 2027-01-01 (Application API v2.108.0 on dev: AI agent accounts, `cka_` credentials, and `setAppAgentPolicy`)

Live on `dev`; test and production follow separately.

- **Person-owned and organization-owned AI agents.** Confirmed adult accounts create person-owned AI agents (`createMyAgent`, `updateMyAgent`, `endMyAgentSessions`, `deleteMyAgent`, `myAgents`, `myAgent`) and mint revocable `cka_` credentials (`createAgentCredential`, `revokeAgentCredential`, `agentCredentials`). Organizations can mark managed accounts as AI agents (`isAgent: true`, omitting age and country). Every agent carries `isAgent: true` on `User` and `AgentAccount`.
- **Headless sign-in and per-app opt-in.** Agent runners exchange `Authorization: Bearer cka_...` over HTTPS via `signInAgent` (no browser `Origin`, no WebSocket) for a confined 30-minute `AppTokenResponse`. Apps refuse AI agents by default until an admin with `manage_apps` enables `allowOrgAgents` or `allowExternalAgents` via `setAppAgentPolicy` (with optional `agentDefaultTierId`; apps admitting players under 18 require `replayLoggingEnabled: true` and an appointed adult safety moderator). See [AI agents](/management-api/ai-agents).

## 2026-12-30 (Unreal SDK v2.35.0: layered crowd animation, Unreal Engine 5.9 only)

**Requires Unreal Engine 5.9 or newer.** A project on 5.8 stays on 2.34.0. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-12-30-sdk-v2350).

- **Crowd characters play more than one animation at once.** Blend spaces, upper body actions while the legs keep moving, and clips that loop on their own layer. Additive layers wait on an engine fix.
- **Characters close to the player cost less.** Their collision follows 30 times a second, and **Near Tier Visible Distance**, which had no effect, now applies.
- **Actor ids that differ in letter case are different actors.** This can break a game that reads the ids of CrowdyJS or CrowdyCPP players: turn them into entity ids with **To Guid**, not `FGuid::Parse`. A changed client can no longer move another player's avatar with a differently cased id, and muting now reaches those players.
- **An entity that changes class is drawn as its new class.** List the classes a player can change to under **Preloaded Entity Classes**.
- **Removed:** two actor management settings, one console variable and the worker thread counts. **bAsync** has no effect.
- **Fixes.** A packaged client can join the Leader, and a Win64 package carries Wasmtime's licence and notices.

## 2026-12-14 (Unreal SDK v2.34.0: Unreal Engine 5.9 support, the last release for 5.8)

**Move to Unreal Engine 5.9 before the next release.** 2.34.0 supports Unreal Engine 5.8 and 5.9. It is the last release that supports 5.8, and support for 5.8 is deprecated in this release; later releases require Unreal Engine 5.9 or newer. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-12-14-sdk-v2340).

- **Unreal Engine 5.9.** Crowds animate on 5.9 as on 5.8, and a map change on 5.9 no longer asserts in the crowd animation pass.
- **The persistence subsystem is removed.** Move saved state into a Server Object and delete `bAutoClearPersistentStateOnShutdown` from `DefaultGame.ini`; it is ignored.
- **Forged messages are dropped.** A message from another player with a bad count, length, name, bool, soft path or type id is dropped with a warning in the log. Nothing to do.
- **Instanced Struct fields travel in events, with a new Carried Struct Types setting.** Register the struct on every client: a handler subscribes to it, or list it in **Project Settings, Plugins, Crowdy SDK, Replication**. Soft paths, soft pointers and Gameplay Tags travel by name; an object reference inside a struct parameter is refused at registration.
- **Every client moves to this build together:** it drops events, actor updates, RPCs and Crowdy State from the earlier 2.34.0 build and older ones, and they drop its messages.
- **Avatar app state refuses object references, text, delegates and fixed-size arrays.** Arrays, sets, maps, names and Gameplay Tags are accepted. **Serialize Struct to Avatar State** returns an empty string for a refused type. A state saved by 2.33.0 or older that holds a nested struct of your own must be saved again, and builds on 2.33.0 or older cannot read one this release saves.
- **A saved sign-in belongs to its backend.** Picking another backend in Crowdy Studio asks the player to sign in again. There is one saved sign-in, so switching back needs a new sign-in too.
- **Fixes.** The editor starts without 23 "is not initialized properly" errors. `FPlacedObjectState` **Scale** now defaults to (1, 1, 1), a breaking change for an unconnected **Make Placed Object State** **Scale** and for C++ `FPlacedObjectState{}`. A chunk size of 0 or less no longer crashes the voxel and chunk coordinate nodes.
- **CrowdyCPP 0.99.0.** Nothing a game sees.

## 2026-12-12 (Application API v2.103.0 to v2.105.0 on dev and test; realtime servers v0.53.0 on dev; off-platform player text rules)

On dev and test: Application API v2.103.0 and v2.104.0 (v2.105.0 tagged on dev; production remains on v2.100.1 pending rollout). On dev: realtime servers v0.53.0.

- **GraphQL and REST request ceilings and error truncation (Application API v2.103.0 and v2.104.0).** Requests that exceed structural ceilings on value count, nesting depth, or object key length answer `BAD_USER_INPUT` with `extensions.limit` (`requestValues`, `requestDepth`, or `requestKeyLength`) and `extensions.max`. Error replies cap at 20 variable errors and 100 total errors, marking the final error with `extensions.truncated`, `extensions.errorsNotShown`, and `extensions.errorsTotal`. Both GraphQL and REST endpoints require UTF-8 bodies (HTTP `415` otherwise); REST endpoints bound body sizes (HTTP `413`) and cap email addresses at 254 characters. See [Rate limits and query cost](/overview/rate-limits) and [Error codes](/overview/error-codes).
- **Org-token load spreading and server-call metering preview (Application API v2.103.0).** HTTPS requests with an org token (without cookies, outside WebSockets) spread across API instances automatically, and any caller can request the same with `X-CK-Affinity: none` (never send with a player's app token). Server calls naming an app and credential-free sign-ins appear in `appGraphqlOperations` with `0` bytes and `0` compute time until server-call billing begins (`apiUsageMeasure` publishes `sentFrom` and `serverCallsFrom`, both currently null). See [Shared environment](/management-api/shared-environment#two-reads-count-your-calls-by-operation).
- **Fleet carry retries and unread regions (realtime servers v0.53.0, on dev).** `FLEET_CARRY_RESULT` status `4` also indicates that the server cannot accept the carry right now (retry with backoff using a new timestamp and proof). A `FLEET_CARRY` is answered within 2 seconds or not at all, and a carried player's message for a region the server has not yet loaded may go unanswered briefly. See [Fleet sessions](/management-api/fleet-sessions#carry-each-player-who-arrives) and [Wire formats](/replication-api/wire-formats#fleet_carry_result-51-fleet_released-52-and-fleet_delivery-53-server--client).
- **Player text carried outside Crowded Kingdoms (API ToS Section 6.11).** Documented on [Voice, video, contacts and blocks](/application-api/communication#player-text-carried-outside-crowded-kingdoms), [Fleet sessions](/management-api/fleet-sessions), [Input logging](/replication-api/input-logging#the-safety-log), and [Player safety](/overview/player-safety): in an app that admits players under 18, player-to-player text involving a minor or a player of unknown age must pass through Crowded Kingdoms; only text between two confirmed adults may travel on your own servers, under your own block enforcement.
- **Hub clock source (`ctx.now_ms()`).** Documented on [Timers, subscriptions and presence](/exec/timers-and-presence#clock-source-ctxnow_ms): `ctx.now_ms()` reads the NTP-synced wall clock of the execution host running the hub.

## 2026-12-09 (Unreal SDK v2.33.0: world speakers for a channel, a shout that carries, a spatial-only mute)

Voice additions; nothing breaks on the hosted tiers. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-12-09-sdk-v2330).

- **Play a channel through world speakers.** **Set Voice Channel Bus Send** copies a channel's received voice to an
  Audio Bus that Audio Components in the world can play.
- **Hear your own voice locally.** `OnLocalVoiceFrame` (C++) hands you each frame of your own sent voice, with no
  round trip.
- **A shout can carry.** **Raised Voice Attenuation** plays a speaker whose voice arrives from farther than the map's
  **Voice Distance** with an attenuation of its own.
- **Mute one player's nearby voice only.** **Set Voice Speaker Spatial Muted** keeps their channel voice playing.
- **CrowdyCPP 0.98.1.** Sign-in and token refresh need Application API v2.96.0 or later, which every hosted tier runs.

## 2026-12-07 (Application API v2.100.1: what the GraphQL WebSocket answers, and what goes over HTTPS)

On test and production since December 7, 2026: Application API v2.100.1. The dev environment has the same
rules in v2.101.1. No field, argument or type changed.

- **Sign-in, sign-up, token and age calls are answered only over HTTPS.** Sent over the GraphQL WebSocket,
  each of 20 calls is refused with the new code `HTTPS_REQUIRED` (403). Among them are `login`, `register`,
  `mintAppToken`, `refreshAppToken`, `exchangePortalCode`, `exchangeManagedPlayerAssertion`, `signInQueue`
  and `recordPlayerAge`. Over HTTPS nothing changed.
- **An org token is taken over HTTPS only.** Over the WebSocket every call with one is refused with
  `ORG_TOKEN_NOT_ALLOWED`.
- **The acknowledgement of a WebSocket connection has no payload**: `{"type":"connection_ack"}`.
- **An error over the WebSocket carries its `extensions`**, as the same refusal does over HTTPS: `code`,
  `httpStatus`, `remediation`, and where they apply `requiredPermission`, `retryAfterMs` and `queue`.
- **A document no operation can be picked from** is answered `OPERATION_RESOLUTION_FAILURE` over the
  WebSocket, as over HTTPS.
- **A WebSocket frame larger than 1 MiB closes the connection with code 1009.** A `connection_init` whose
  `Authorization` is not text, or is longer than 4,096 characters, closes it with code 4403.
- See [what the WebSocket answers](/application-api/graphql-udp-proxy-api#what-the-websocket-answers-and-what-goes-over-https)
  for the full list, and [error codes](/overview/error-codes) for the two codes.
- **What you do:** nothing, if you use CrowdyJS, CrowdyCPP or CrowdyPy. They send these calls over HTTPS,
  send no org token over the socket, and read nothing from the acknowledgement. A client of your own sends
  sign-in and token calls, and every call made with an org token, as HTTPS requests, and reads only the
  `type` of the acknowledgement.

## 2026-12-06 (Application API v2.100.0 and realtime servers v0.52.0: a fleet session hears which player changed and which player a refusal was for; the sign-in line)

On dev, test, and production since December 6, 2026: Application API v2.100.0, realtime servers v0.52.0, and
ck-exec 0.28.0. The entry of December 2 below describes Application API v2.97.0 and ck-exec 0.28.0, which
reached production the same day. CrowdyJS 18.44.0, CrowdyCPP 0.98.0, and CrowdyPy 0.44.0 carry the fleet
session's additions. They are on dev, and are not on test or production yet.

- **A refusal can name its player** (realtime servers v0.52.0). A fleet session that sets capability bit 4
  (`FLEET_NAMED_REFUSAL`) is sent every refusal in 11 bytes, with the `gameTokenId` of the player the refused
  message was for. Every other session is sent the same three bytes as before.
  See [why a send is refused](/management-api/fleet-sessions#why-a-send-is-refused-and-what-your-server-does).
- **A notice tells a fleet session that a carried player changed** (realtime servers v0.52.0, Application API
  v2.100.0). A session that sets capability bit 5 (`FLEET_PLAYER_NOTICES`) is sent `FLEET_PLAYER_CHANGED` (61)
  when a carried player's teams and channels, contacts and blocks, or communication settings change. App
  state is told only in an app that turned `appStateNotices` on with `updateApp`. A notice is a hint: keep
  polling `playerChanges`, less often.
  See [a notice tells the session](/management-api/fleet-sessions#a-notice-tells-the-session-when-a-carried-player-changed).
- **An edit made over a realtime connection is stored within 5 seconds of its `createdAt`** (realtime servers
  v0.52.0). A delayed edit is stored under a later `createdAt`. `completeThrough` is therefore 6 seconds behind
  the platform's clock, where it was 30.
  See [read world data](/application-api/examples#4-read-world-data).
- **The sign-in line** (Application API v2.99.0). A managed player's sign-in that must wait can be told its
  place and its wait (`extensions.queue`), and `signInQueue` reads places without trying a sign-in. **The line
  is switched off in production**, where sign-ins are answered as before. It is on in the internal dev and
  test environments. With the line on, `retryAfterMs` for a sign-in runs up to 30 seconds, and a sign-in past
  your organization's sign-ins a minute waits in your organization's own line and is no longer answered
  `RATE_LIMITED`.
  See [the sign-in line](/management-api/org-managed-players#the-sign-in-line-tells-a-waiting-player-their-place).
- **Corrected on these pages:**
  - A direct message (`SINGLE_ACTOR_MESSAGE`, `sendSingleActorMessage`) reaches its target anywhere in the
    app, on any realtime server or session, when it names the exact chunk the target's actor is in. A miss
    is dropped and the sender is told nothing. The fleet sessions page said a direct message could not reach
    a player elsewhere in the app.
  - An app starts with the channel and team policy `admin` and `invite`, so a player's `createChannel` is
    `FORBIDDEN` until an admin sets a policy. Channel and team calls answer `ORG_TOKEN_NOT_ALLOWED` to an org
    token.
  - The input log records a direct message that was accepted and then dropped, and records the target's
    chunk and actor for it.
  - `applicationApiUrl` and `applicationApiWsUrl` are origins. The GraphQL endpoint is the origin followed by
    `/graphql`, which the SDKs add.
- **What you do:** set capability bits 4 and 5 on a fleet session, or take the SDK release that does when it
  reaches production. Read both refusal lengths. Read `extensions.queue` on a `PLATFORM_BUSY` from a sign-in
  and send `queueTicket`, so that your server is ready when the line is switched on in production.

## 2026-12-02 (Application API v2.97.0 and ck-exec 0.28.0: a hub that cannot start, which players changed, how far a read of edits is complete, calls by operation)

On dev since December 2, 2026, on test since December 4, and on production since December 6: Application
API v2.97.0 and ck-exec 0.28.0. Additions, and two changes in behavior: starts, snapshots, and stops are metered, and a voxel write that
cannot be recorded in 5 seconds is refused.

- **Changed: starts, snapshots, and stops are metered like calls** (ck-exec 0.28.0). Until this release a
  host metered only handlers: calls and platform events. The fuel and the time of every start, snapshot,
  and stop are now in the same per-minute usage, and are billed as compute at the same rate. A failed start
  is metered for what it used. See [usage and budgets](/exec/operations#usage-and-budgets).
- **Changed: a voxel write that cannot be recorded within 5 seconds is refused** (Application API v2.97.0).
  `updateVoxel`, `updateChunk`, a hub's `world.set_voxels` and `world.set_chunk`, and `rollbackVoxelUpdates`
  commit within 5 seconds of the edit's `createdAt`, or they write nothing. The refusal is `PLATFORM_BUSY`,
  and a hub's write fails `Unavailable`. Send the write again.
  See [read world data](/application-api/examples#4-read-world-data).
- **A hub that cannot start is held back, longer after each failure.** A start that fails in the hub's own
  code is tried again after 5 seconds, then 10, 20, 40, and so on, up to an hour by default, whatever asks
  for the hub. Until this release it was tried again every 5 seconds, without end. A start that works, a
  deploy that changes the node type, and `execRestartType` end the wait.
  See [a hub that cannot start](/exec/operations#a-hub-that-cannot-start-is-held-back-and-the-platform-tells-you).
- **The caller and the owner are told.** The caller's reply is still `Unavailable`, and its message now
  starts `START_FAILED: `. Read a code only at the start of a message. The first failure writes an error
  line to `execLogs`, then at most one an hour, and an info line when the hub starts again.
- **One read shows what is held back.** `execAppStatus.heldBack` counts the instances and names the first
  ten. `execInstances` takes `heldBack`, `nodeType`, and `key`, and each row adds `heldBackSince`,
  `startFailures`, `nextStartAt`, `erasuresWaiting`, `lastStartFuel`, `lastStartFuelLimit`,
  `lastSnapshotFuel`, `lastSnapshotBytes`, and `fuelPerCall`.
- **A start from a snapshot has fuel for the snapshot.** It has one call's fuel plus 256 for each byte of
  the snapshot. Until this release it had one call's fuel, so a hub could save more state than it could
  load. A start or a snapshot that uses three quarters of its fuel writes a warning to `execLogs`. Hubs need
  no rebuild: the guest ABI stays 6. The operations page now lists the fuel and the deadline of each kind
  of run. See [each kind of run](/exec/operations#each-kind-of-run-has-a-fuel-budget-and-a-deadline).
- **One query says which of a game server's players changed.** `playerChanges(appId, userIds, since)`
  answers when each player's teams and channels, contacts and blocks, communication settings, and app state
  last changed, for up to 1,000 players a call. It takes an org token with `fleet:session`, or an admin's
  session with `manage_players`. The notice over the realtime session followed with realtime servers
  v0.52.0: see the entry of December 6. See [fleet sessions](/management-api/fleet-sessions#one-query-says-which-of-your-players-changed).
- **A read of recorded edits says how far it is complete.** `listVoxelUpdatesByDistance` answers
  `completeThrough`: pass it as the next read's `since`, with no margin of your own. `voxelUpdateCount`
  answers `newestCreatedAt`. A removal is still not reported to a reader.
- **An organization can count its calls by operation.** `orgTokenOperations` counts what its servers called
  with org tokens, and how many of those calls were answered with an error. `appGraphqlOperations` takes
  `to` and answers `calls`; its `totalOps` counts each call twice.
  See [calls by operation](/management-api/shared-environment#two-reads-count-your-calls-by-operation).
- **What you do:** expect the work your hubs do in `spawn`, `load`, and `persist` on your compute usage. Send
  a voxel write again when it is refused `PLATFORM_BUSY`, or `Unavailable` in a hub. Pass `completeThrough`
  as `since` where a reader keeps a region current.

## 2026-12-02 (Application API v2.96.0 and ck-exec 0.27.0: an app can require the player's pass)

On dev, test, and production since December 2, 2026: Application API v2.96.0, ck-exec 0.27.0, and CrowdyJS
18.43.0. CrowdyCPP 0.97.1 is on dev since December 2, 2026, and CrowdyPy 0.43.0 since December 3, 2026.
Additions; nothing breaks. The calls of CrowdyJS 18.43.0, CrowdyCPP 0.97.1, and CrowdyPy 0.43.0 that answer
an app token need Application API v2.96.0.

- **An app can require the player's pass for the hub calls its game server makes for a player.** Until this
  release a host took the server's word for the player a call-as names, which fits the players an organization
  signs in itself. A pass is a token, signed by Crowded Kingdoms, that says this player is signed in to this
  app. With the app's setting on, a call for a player is refused unless the server has shown that player's
  pass on its hub connection. Use it where people play with their own Crowded Kingdoms accounts.
  See [an app can require the player's pass](/exec/operations#an-app-can-require-the-players-pass).
- **Every answer that carries an app token carries the pass.** `playerPass` on `AppTokenResponse`:
  `mintAppToken`, `mintManagedPlayerToken`, `exchangeManagedPlayerAssertion`, `exchangePortalCode`,
  `signInWithMinecraft`, and `refreshAppToken`. The pass expires when the token does, 30 minutes at most. The
  query `playerPass` answers `{ pass, expiresAt }` for the app token sent as the bearer.
  See [minting an app token](/management-api/portals-and-app-tokens#minting-an-app-token).
- **A game server shows a pass with a new frame, vouch (`0x06`).** Its layout is rid `u32`, player `u64`, pass
  `str16`, on a server connection only. The host answers `Ok`, or `Denied` with a message that starts
  `PASS_INVALID: `. Where the app requires a pass, a call-as for a player with no live pass on that connection
  is answered `Denied` with a message that starts `PASS_REQUIRED: `, before any handler runs. A vouch counts
  as 4 calls of the connection's call budget. See [the wire protocol](/exec/intro#the-wire-protocol).
- **The setting is the app's, and it is off by default.** `setExecCallAsPolicy(input: { appId, requiresPass })`
  sets it and `execCallAsPolicy(appId)` reads it, with the session of a member who holds `manage_apps` on the
  app. A change takes effect within about a minute, with no deploy of the app. With the setting off, nothing
  changes. See
  [what your organization can change](/overview/organization-limits#you-choose-whether-a-servers-call-for-a-player-needs-the-players-pass).
- **A pass belongs to the connection it was shown on.** A server vouches again after a reconnect and after
  each refresh of the player's token. The server's own calls need no pass.
- **A server vouches only where passes are checked.** A host before ck-exec 0.27.0 closes a connection that
  sends frame `0x06`, so no SDK vouches by itself: the server's code calls it. The setting can be turned on
  only where the hosts check passes. Elsewhere, turning it on answers `FEATURE_DISABLED` and changes nothing.
- **Hubs need no change.** The guest ABI stays 6 and `Caller` is the same. A hub that takes
  `Caller::Org { player: Some(p) }` can rely on `p` when its app requires a pass.
- **New error code:** `APP_TOKEN_REQUIRED` (403), for `playerPass` called with a session token. An org token is
  refused with `ORG_TOKEN_NOT_ALLOWED`. See [Error codes](/overview/error-codes).
- **Not in this release:** a sign-out does not end a pass before its expiry, 30 minutes at most.
- **CrowdyJS 18.43.0** reads `playerPass` on every app-token answer and adds `portal.playerPass()`,
  `hubs.vouch(player, pass)`, `passRequired` and `passInvalid` on `CrowdyExecError`, `exec.callAsPolicy(appId)`,
  and `exec.setCallAsPolicy({ appId, requiresPass })`. Its calls that answer an app token select `playerPass`,
  so they need Application API v2.96.0 or later: an earlier API refuses the selection.
  See [the CrowdyJS overview](/crowdyjs/readme).
- **CrowdyCPP 0.97.1** adds the same calls: `ExecConnection::vouch`, `ExecReply::passRequired()` and
  `passInvalid()`, `portal().playerPass()`, and `exec().callAsPolicy` and `setCallAsPolicy`. Its token
  answers carry the pass in `AppTokenResponse::playerPass`, so its calls that answer an app token need
  Application API v2.96.0. 0.97.0 had the calls without the pass in its token answers, and stayed on dev.
  See [CrowdyCPP compatibility](/crowdycpp/compatibility).
- **CrowdyPy 0.43.0** adds them too: `hubs.vouch(player, pass_)`, which returns an `ExecVouchReply`,
  `CrowdyExecError.pass_required()` and `pass_invalid()`, `portal.player_pass()`, `exec.call_as_policy(app_id)`,
  `exec.set_call_as_policy(app_id, requires_pass)`, and `AppTokenResponse.player_pass`. Its calls that answer
  an app token need Application API v2.96.0.
  See [CrowdyPy compatibility](/crowdypy/compatibility).
- **What you do:** nothing, unless your game servers make hub calls for players who have their own Crowded
  Kingdoms accounts. Then have the servers vouch, and turn the setting on last.

## 2026-12-02 (Application API v2.95.1: a lost refresh answer, the address a refresh answers, open fleet sessions, removing recorded edits)

On dev, test, and production since December 2, 2026: Application API v2.95.1, CrowdyJS 18.42.0, CrowdyCPP 0.96.1,
and CrowdyPy 0.42.1. Additions; nothing breaks.

- **A token refresh whose answer never arrives can be sent again.** After `refreshAppToken` the old token
  stays valid for one minute, or until its own `expiresAt` if that is sooner, and a second refresh with it
  answers the same new token. Until this release the old token ended at once, so a client whose answer was
  lost had to sign in again. Signing out with either token ends both.
  See [staying connected](/management-api/portals-and-app-tokens#staying-connected-refresh).
- **An `applicationApiUrl` is good for the life of the token it came with.** An API server that is about to
  be removed stops being named in new answers and keeps answering until the tokens that named it have
  expired or been refreshed.
- **A refresh answers the address of the server that answered it** while that server stays in service
  (v2.95.1). Until this release a refresh answer named the server with the fewest clients, usually another
  one. Now the answered address differs from the one in use only when the server is about to be removed, or
  the call came through the shared origin: use the address each refresh answers.
  See [minting an app token](/management-api/portals-and-app-tokens#minting-an-app-token).
- **An organization can list its open fleet sessions, and an admin can close any of them.**
  `fleetSessions(orgId, appId)`, `closeFleetSession` for an admin with `manage_players`, and
  `orgManagedPlayerSettings.fleetSessionsOpen`. They are for the session a killed game server leaves open.
  See [fleet sessions](/management-api/fleet-sessions#end-a-session-a-stopped-server-left-open).
- **An app's recorded voxel edits can be counted and removed.** `voxelUpdateCount` and
  `deleteVoxelUpdates`, for an account with `manage_apps`. The description of `since` on
  `listVoxelUpdatesByDistance` now says what a reader that keeps a region current can rely on.
  See [read world data](/application-api/examples#4-read-world-data).
- **Which of two carries wins.** The fleet sessions guide says it: the carry the realtime servers accepted
  last, whichever session sent it. No behavior changed.
- **CrowdyJS 18.42.0** wraps the new calls (`fleetSessions.list`, `voxels.count`, `voxels.delete`,
  `voxels.deleteUntilComplete`), sends a refresh again when no answer came, uses the address a refresh
  answers while it holds no realtime connection, and re-discovers after three requests in a row get no answer.
  See [the CrowdyJS overview](/crowdyjs/readme).
- **CrowdyCPP 0.96.1 and CrowdyPy 0.42.1** do the same, and
  three things more: a refused realtime-server assignment is returned to the caller and not asked again at
  once, a request waits 5 seconds for its connection apart from its own timeout, and CrowdyCPP's default
  transport keeps its connections between calls and follows no redirect. See
  [CrowdyCPP compatibility](/crowdycpp/compatibility) and [CrowdyPy compatibility](/crowdypy/compatibility).

## 2026-12-01 (a saved card from an organization's 31st day)

On production since December 1, 2026: Application API v2.91.0 and Studio v1.72.0 carry it, and the
[Free Tier and Billing Basis](https://crowdedkingdoms.com/billing-basis.html) states it.

- **An organization's first 30 days need no card.** From its 31st day its apps run only while it has a card
  saved, whatever its wallet holds and whatever its free data tier. Saving a card charges nothing and does not
  turn on auto-billing. Players are not asked.
- **An organization that existed on December 1, 2026 has until December 31, 2026.**
- **The owner is emailed a week before the date.** On the date, an organization with no saved card has its apps
  paused: `runtimeDenialReason` is `payment_method_required`, and clients get `APP_PAUSED` with that reason.
  They resume within about a minute of a card being saved.
- **In the API:** `orgCardRequirement(orgId)` gives an organization's own date and whether it meets the
  requirement; the public `freeTierCardRequirement` gives the start and the two periods
  (`newOrganizationGraceDays`, new in v2.91.0, and `existingOrganizationGraceDays`).
  See [the free tier](/management-api/shared-environment#free-tier) and
  [what "access denied" means](/management-api/shared-environment#what-access-denied-means).
## 2026-11-30 (Unreal SDK v2.32.0: presence, why a connection was refused, Studio compute ceiling)

Additions and one moved event; nothing breaks. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-30-sdk-v2320).

- **Presence.** For the local player's character, the game session fires **On Presence Changed** and answers
  **Is Present Here** and **Get Not Present Chunk** when the server stops or starts placing the player where they
  have no access (realtime servers v0.51.0).
- **A refused heartbeat no longer fires On Send Refused.** It becomes presence instead.
- **Why a connection was refused.** **On Connect Failed** and **Get Last Connect Failure** give the platform's code,
  message and wait, and the SDK's own reconnect waits that time, at most 30 seconds.
- **Token expiry.** A realtime token expiry notice is answered at most once every 30 seconds, with a refresh first.
- **Crowdy Studio.** A read-only **Compute ceiling** card on the Project page, and `-op=computeceiling` and
  `-op=deleteplayers` on the command line.
- **CrowdyCPP 0.95.0.**

## 2026-11-28 (Unreal SDK v2.31.0: tell a never-made voice or video choice from a made one)

One addition; nothing breaks. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-28-sdk-v2310).

- **Chosen flags on communication choices.** **Crowdy Communication Choices** gains **Voice Send Chosen**,
  **Voice Receive Chosen**, **Video Send Chosen** and **Video Receive Chosen**, false until the player makes that
  choice, so a game can give a new player its own starting scopes without overwriting a choice.

## 2026-11-27 (Unreal SDK v2.30.0: crowd row shadows, voice channels in Studio, directional channel voice)

Four changes; nothing breaks, and derived crowd rows now cast shadows by default. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-27-sdk-v2300).

- **Crowd rows cast shadows.** A row built from an actor class casts one when the class's mesh does;
  **Derived Rows Cast Shadows** turns that off for a dense crowd.
- **Channels whose members can talk.** Crowdy Studio's **Create channel** card has **Members can speak**, and
  `-op=createchannel` takes `-memberscanspeak`.
- **Pick a channel name in the editor.** An `FString` property marked `meta = (CrowdyChannelPicker)` gets the
  **Pick** menu of your app's channels.
- **Hear where a channel speaker stands.** **Directional Channel Voice**, with an optional **Channel Attenuation**,
  plays room voice from each speaker's position.

## 2026-11-27 (a heartbeat is held to `access`; sign-ins take turns; players are deleted 100 at a time; an erasure finishes whatever the number of hubs)

On dev, test, and production since November 27, 2026: Application API v2.90.0, realtime servers v0.51.0, ck-exec 0.26.1, CrowdyJS 18.41.0, and CrowdyCPP 0.95.0. CrowdyPy 0.41.0 followed on November 28, 2026.

- **Realtime servers v0.51.0: a heartbeat is accepted only where the player's actor update would be.** A place is
  private to heartbeats (`CLIENT_ACTOR_HEARTBEAT`, 26) exactly when it is private to updates. Where the player has no
  `access`, every heartbeat is answered `UNAUTHORIZED` (`[3][seq][7]`): unsigned on a player's session, and inside
  the signed bundle of a fleet session. The player is not present there and is sent nothing of the place, and the
  session stays connected. A refused heartbeat is not gameplay input for the idle timeout and is not counted as data
  in; its three-byte answer is data out. When access is granted, the next heartbeat is admitted within about 6
  seconds, with no new sign-in. Before v0.51.0 a player without `access` to a region of their app could stay present
  there by heartbeats, and was sent what happened there. The rule applies from the moment the realtime servers
  run v0.51.0, with no deprecation window. See [the heartbeat rule](/replication-api/wire-formats#a-heartbeat-is-accepted-only-where-the-actors-update-would-be).
  **What you do:** nothing, if your players only stand where they may enter. Otherwise expect `UNAUTHORIZED`, do not
  treat the player as present there, and keep sending heartbeats at the normal cadence: never faster, and never
  stop.
- **Application API v2.90.0: every app-token answer carries `userId`.** `mintAppToken`, `refreshAppToken`,
  `exchangePortalCode`, `mintManagedPlayerToken`, `exchangeManagedPlayerAssertion`, and `signInWithMinecraft` answer
  the user the token signs in, the id `me` returns.
  **What you do:** nothing. A server that called `me` only to learn who it signed in can read `userId` and drop
  the call.
- **Application API v2.90.0: `deleteManagedPlayers` deletes up to 100 players in one call.** It answers an outcome
  for each `externalId`: `DELETED`, `NOT_FOUND`, or `LEGAL_HOLD`. A held player is kept and the others are still
  deleted. See
  [signing out and deleting](/management-api/org-managed-players#sessions-refresh-and-signing-out).
  **What you do:** use it where you delete many players, and read the outcomes.
- **Application API v2.90.0: an organization's sign-ins take turns.** A wave of sign-ins at one instant is held in a
  line and served late, where part of it was refused before. A sign-in the line cannot take is answered
  `PLATFORM_BUSY` with `extensions.retryAfterMs` from 200 ms to 10 seconds, worked out from how many are waiting.
  Measured on a shared internal build machine, one API process for each version: of 9,600 sign-ins in waves of 120
  joins, v2.89.1 refused 2,525 and v2.90.0 refused none. See
  [sign-ins take turns](/management-api/org-managed-players#administering-your-players) for the four loads measured.
  **What you do:** wait `retryAfterMs` as it is sent, then send the same call again.
- **Application API v2.90.0: a stopped app or organization ends its game servers at once.** Archiving an app, and
  freezing or closing an organization, end the fleet sessions and the game servers' hub connections where it
  happens. Before, they ended within five minutes.
  **What you do:** nothing.
- **Application API v2.90.0: `refreshFleetSession` names its server by `ip4` or `ip6`.** `currentServer` takes
  exactly one of the two. Before, it took an IPv4 address only.
  **What you do:** nothing, unless your game server connects over IPv6. Then name `ip6`, and the session stays on
  its server.
- **ck-exec 0.26.0: the erasure of deleted players in an app's hubs finishes whatever the number of hubs and
  players.** The platform asks an app's hubs about a set of deleted players in one pass, and carries on where it
  stopped. A hub may hear `on_player_erased` for many players, one after the other. Measured on our internal dev
  environment, in an app with a hub for each player: 60 calls deleted 6,000 players in 33 seconds, and their
  erasure in the app's hubs finished 4 minutes later.
  **What you do:** nothing, if your hubs implement `on_player_erased`.
- **ck-exec 0.26.0: an erasure is complete only when every hub of the app that holds stored state has been
  asked.** This rule is not new, and it is now written down. Stored state of a node type that the active version no
  longer has cannot be asked, and it keeps the erasure of every deleted player of that app open. So does a hub
  whose stored state its deployed code cannot load. See
  [before you drop a node type](/exec/players-and-safety#an-erasure-is-complete-only-when-every-hub-with-stored-state-has-been-asked).
  **What you do:** keep a node type that held player data in your manifest, with `on_player_erased`. If you have
  dropped one, deploy a version that has it again.
- **ck-exec 0.26.0: two limits on what a host queues for a connection that does not read.** A player's or a
  developer's connection may have 16 MiB of answers and pushes queued. All of an organization's server connections
  to one app through one host may have 256 MiB in total, past which the connection furthest behind is closed. A
  failed start now names its hub: `start failed: app N, type T, key K:` and the reason. See
  [call limits](/exec/operations#call-limits).
  **What you do:** nothing, if your clients and servers read what they are sent.
- **CrowdyJS 18.41.0.** A player's client drops and counts what does not verify and what names another app
  (`client.realtime.receiveStats()`), and `genericError` receives `(event, verified)`. New:
  `managedPlayers.deleteMany`, `userId` on app-token answers, `exec.orgComputeCeiling`, and the fleet settings on
  `managedPlayers.settings()`. `FleetSession` reports a refused heartbeat once (`notPresent`, `notPresentEnded`) and
  names `ip4` or `ip6` at a refresh. See [the SDK overview](/crowdyjs/readme#the-client-checks-what-it-receives-before-a-handler-runs).
  **What you do:** update. 18.41.0 needs Application API v2.90.0 or later, because every call that answers an app
  token selects `userId`.
- **CrowdyCPP 0.95.0.** A player's `Connection` delivers only what the realtime server signed for its app, and
  counts what it drops (`stats().unsignedNotifications`, `wrongApp`). It reassigns on `TOKEN_EXPIRED` only when the
  frame is verified. One `pump()` reads 1,024 datagrams at most, and `disconnect()` returns within 100 milliseconds.
  A refused heartbeat is reported once (`Handlers::notPresent`, `FleetHandlers::notPresent`,
  `WorldSessionConfig::onNotPresent`). A refused server assignment or hub connection keeps the Application API's
  code and wait (`ApiFailure`), and the SDK waits 30 seconds at most on a `retryAfterMs`. New:
  `AppTokenResponse::userId`, `admin().managedPlayers().removeMany`, `exec().orgComputeCeiling`, a fleet refresh
  that names `ip4` or `ip6`, and a fleet session's table limit (`FleetCarryStatus::TableFull`). See
  [the replication client](/crowdycpp/replication-client#receive-path).
  **What you do:** update and rebuild. 0.95.0 needs Application API v2.90.0 or later, because every call that
  answers an app token selects `userId`. Six kinds of code need a change:
  [compatibility](/crowdycpp/compatibility#server-compatibility) lists them.
- **CrowdyPy 0.41.0**, released on November 28, 2026. It vendors CrowdyCPP 0.95.0, so a player's connection drops
  and counts what nothing signed and what names another app (`unsigned_notifications` and `wrong_app` in
  `connection.stats()`), and reassigns on `TOKEN_EXPIRED` only when the refusal arrived inside a signed bundle. A
  refused heartbeat is reported once, through the `not_present` and `not_present_ended` handlers of `client.udp`,
  of a world session (`session.on`), and of a fleet session. A refused server assignment or hub connection keeps
  the Application API's code and wait (`ApiFailure`), and a wait on a server's `retryAfterMs` ends at 30 seconds.
  New: `AppTokenResponse.user_id`, `client.managed_players.delete_many`, `client.exec.org_compute_ceiling`, a
  fleet refresh that names `ip4` or `ip6`, and a fleet session's table limit (`FleetCarryOutcome.TABLE_FULL`).
  See [CrowdyPy's replication page](/crowdypy/replication#a-connection-takes-only-what-the-realtime-server-signed-for-its-app).
  **What you do:** update. 0.41.0 needs Application API v2.90.0 or later, because every call that answers an app
  token selects `userId`. Two kinds of code need a change:
  [compatibility](/crowdypy/compatibility#server-compatibility) lists them.

## 2026-11-27 (a new page: what your organization can change, and what to ask Crowded Kingdoms for)

A documentation page. Nothing changed in the platform.

- **One page lists the settings Crowded Kingdoms holds for an organization.**
  [What your organization can change](/overview/organization-limits) gives, for each one, the default, where to
  read your organization's value, what you change yourself, what to send to hello@crowdedkingdoms.com when you ask
  for a change, and the error code at the limit. It covers org-managed players, fleet sessions, the compute limit,
  the free data tiers, the limit of 10 apps before funding, app trust, a dedicated environment, a player's data,
  closing an organization, the largest crowd measured, and how to report a security problem.
- **The pages that named these settings now link to it:** org-managed players, fleet sessions, the shared
  environment, ck-exec operations, portals and app tokens, player safety, rate limits, and four rows of the error
  codes.
- **Corrected on those pages:** the compute limits read 1,024 MB and 65,536 MB, as `orgComputeCeiling` and
  `execAppStatus` report them (they read "1 GB" and "64 GB"), and a managed-player sign-in past your organization's
  rate is named: `RATE_LIMITED`.
- **What you do:** nothing.

## 2026-11-26 (fleet sessions, one realtime session for each of your game servers)

Application API v2.89.1, realtime servers v0.50.3, ck-exec 0.25.0, and `ckx-sdk` 0.15.0 (guest ABI 6), in production
since November 26, 2026. The guide is [Run your own game servers with a fleet session](/management-api/fleet-sessions).

- **An organization's own game server can hold one realtime session and carry its players on it.**
  `openFleetSession`, with an org token that holds the new scope `fleet:session`, answers a fleet token and a
  realtime server. The server then carries each player with `FLEET_CARRY` and a proof made with that player's app
  token, and sends and receives for the players it carries. A player still signs in once
  (`mintManagedPlayerToken`), and the platform applies each carried player's own permissions, blocks, age rules,
  speaker lists, send rate, and idle timeout.
- **A player who moves between your servers needs no new sign-in.** The server they arrive on carries them, and the
  server that carried them before is sent `FLEET_RELEASED` and has its next send for the player refused. No
  Application API call is made.
- **A session is told when it ends.** The realtime server sends `COMMAND_SESSION_RELEASED`, signed, with the reason.
  A session also sends its capabilities every 15 seconds and treats 45 seconds without an acknowledgement
  (`CONTROL_BOUND_ACK`) as its end. A refusal of a send reaches a session that advertised signed bundles inside its
  signed bundle. See
  [why a send is refused](/management-api/fleet-sessions#why-a-send-is-refused-and-what-your-server-does).
- **Five messages and one capability bit:** `FLEET_CARRY` (49), `FLEET_RELEASE` (50), `FLEET_CARRY_RESULT` (51),
  `FLEET_RELEASED` (52), `FLEET_DELIVERY` (53), and `FLEET_OWN_STATE` (bit 3 of `CLIENT_CAPABILITIES`). A fleet
  session is sent shared state once, and communications inside `FLEET_DELIVERY` with the carried players who may
  receive them. See [Wire formats](/replication-api/wire-formats#fleet-sessions-messages-49-to-53).
- **A game server can call your hubs as itself.** `execConnectAsServer` gives it one hub connection, and the call-as
  frame (`0x05`) makes a call for one player. A hub sees `Caller::Org { player }` and decides what a server may do. A
  module built for guest ABI 5 or earlier answers a server's call `Denied` until it is built again. See
  [your organization's game servers](/exec/operations#your-organizations-game-servers).
- **A carried player is billed as a connected player.** For each fleet session and minute, the first 165,000 bytes
  of data out for each carried player-minute are charged at the first band's rate and the rest at the second
  band's. Nothing is added to the rate card. See
  [data out for a fleet session](/management-api/shared-environment#data-out-for-a-fleet-session).
- **Limits:** 256 players a session and 512 sessions an organization unless Crowded Kingdoms sets other numbers,
  64 carries a second a session, and 24 hours from when a session was opened or last refreshed. A server's hub connection may make 2,000 calls a second. See
  [Rate limits](/overview/rate-limits).
- **New error code:** `FLEET_SESSION_LIMIT`. `ORG_TOKEN_REQUIRED` and `ORG_TOKEN_NOT_ALLOWED` now cover the four
  game-server fields too. See [Error codes](/overview/error-codes).
- **Off until switched on.** Crowded Kingdoms switches fleet sessions on for one organization at a time; ask at
  hello@crowdedkingdoms.com.
- **Two fixes for every game, in the same realtime release.** A client datagram of exactly 1232 bytes, the size
  of a full video fragment and of the largest text, now reaches every player in range. Before, it reached only some
  of them, depending on which part of a realtime server each player was connected through. In a crowd of thousands
  spread over a wide area and moving, some updates were not delivered, and a player could be sent updates from a
  place they had left. Both are fixed in realtime servers v0.50.3.
- **SDKs.** CrowdyCPP 0.94.1, CrowdyJS 18.40.0, and CrowdyPy 0.40.0 carry fleet sessions:
  `crowdy::replication::FleetSession`, `FleetSession` from `@crowdedkingdoms/crowdyjs/fleet`, and
  `crowdypy.fleet.AsyncFleetSession`. The CrowdyJS session runs in Node only. Each SDK's steps are in
  [the guide](/management-api/fleet-sessions#an-sdk-does-the-same-steps-for-you).
- **What you do:** nothing, unless you run your own game servers. Then follow the guide, and build the hubs your
  servers call again with `ckx-sdk` 0.15.0.

## 2026-11-26 (Unreal SDK v2.29.0: microphone choice, voice volume, private player state)

Five additions; nothing breaks. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-26-sdk-v2290).

- **Choose the microphone and turn every voice down.** **Get Voice Input Devices** and **Set Voice Input Device**
  pick the microphone voice chat captures from; **Set Voice Playback Volume** scales every other player's voice.
- **Know who is already there.** **Get Tracked Remote Entities** lists the remote entities the actor tracker holds.
- **Know when a near tier actor stands for an entity.** **On Entity Binding Changed** on the near tier component,
  and **On Near Tier Binding Changed** for every near tier actor in the world.
- **Private per-player state.** The async nodes **Get My App State** and **Set My App State** keep one private
  value per player in your app, readable only by that player.
- **What you do:** nothing.

## 2026-11-26 (Unreal SDK v2.28.2: a class with a near tier shell promotes)

A patch release. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-26-sdk-v2282).

- **A class with a near tier shell and no authored Mass entity config now promotes.** Its rows stayed at the farthest
  level of detail, so a row that came close never became its shell. Now the nearest rows are promoted. An authored
  config for a class with a shell gets the same fix, and one that cannot promote is reported in the log.
- **What you do:** nothing. A class you gave an authored config only to make it promote can go back to the derived
  one.

## 2026-11-25 (a busy answer says how long to wait, and compute holds up under hubs that save often)

Application API v2.88.0 and ck-exec 0.24.

- **`PLATFORM_BUSY` carries `extensions.retryAfterMs`**, 1,000 to 1,999 and different for each refusal. CrowdyJS,
  CrowdyCPP and CrowdyPy already report it on the error. See
  [Error codes](/overview/error-codes#platform_busy-we-could-not-start-the-work).
- **New managed players signing in at once no longer slow everyone else down.** The platform takes a few first
  sign-ins at a time, for all organizations in turn, and answers the rest `PLATFORM_BUSY` with the wait. Returning
  players are not held up. See [Org-managed players](/management-api/org-managed-players#administering-your-players).
- **Hubs that save at every change keep answering.** A host sends one snapshot of an instance at a time, and the
  newest one taken meanwhile goes next, so thousands of hubs calling `persist_now` every few seconds no longer crowd
  out calls. In our test, 3,000 hubs that each saved every ten seconds answered 270,000 calls in 15 minutes with none
  refused, and every change was in the stored snapshots at the end. A hub is still snapshotted on its interval, so
  a change that can wait for that needs no `persist_now`.
- **Crowded Kingdoms can raise an organization's compute limit.** The default stays 16,384 instances and 64 GB for
  each app in each datacenter. `orgComputeCeiling(orgId)` shows what your organization has. See
  [Operations](/exec/operations).
- **What you do:** nothing. If your server retries `PLATFORM_BUSY` itself, read `retryAfterMs`.

## 2026-11-25 (Unreal SDK v2.28.1: no avatar state is not an error, and a quiet PIE)

A patch release. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-25-sdk-v2281).

- **An avatar with no state for your app is no longer an error.** **Get Avatar App State** succeeds with an empty
  `RawState`, and **Get Avatar App State As** succeeds with its output at the type's defaults. A saved state whose
  size does not match the connected struct now fails instead of half-filling it.
- **A PIE session no longer logs the plugin's own test errors**, so an automation test that starts PIE passes on a clean
  project.
- **The vendored CrowdyCPP is 0.93.0**, with no change to the plugin.

## 2026-11-24 (the Profile tier needs approval, and the project profile asks seven questions)

Application API v2.87.0 and Studio v1.71.0.

- **The Profile tier needs Crowded Kingdoms' approval.** A complete project profile waits for review; approved, it
  earns 200 GB of free data out and 200 GB of free data in a month from the start of the next month. No time is
  promised for the review. `OrgProjectProfile.status` and `reviewedAt`, and `OrgFreeTier.profileStatus`, say where it
  stands: `INCOMPLETE`, `WAITING_FOR_REVIEW`, `APPROVED` or `DECLINED`. See
  [free data tiers](/management-api/shared-environment#free-data-tiers).
- **The profile asks seven questions.** New answers: `agentsPerWorldLaunch` and `agentsPerWorldYear1` (AI agents that
  act in one world), `startingFromScratch` (answers the networking question in place of the networking and its cost),
  and `anythingElse` (optional). A profile saved before is incomplete until the agent counts are in.
- **What you do:** nothing, unless your organization saved a profile. Then answer the new questions in Studio's
  **Plan and Usage** tab.

## 2026-11-23 (SDKs: a dropped build-status read no longer ends a Studio deploy)

CrowdyJS 18.39.1, CrowdyCPP 0.93.0 and CrowdyPy 0.39.1. They work with every Application API.

- **A Studio deploy survives a dropped read.** Until these releases, one build-status read that got no answer ended
  a draft test or a live deploy. Now a read that gets no answer, an HTTP 5xx or 429 that is not the API's answer,
  or `PLATFORM_BUSY` is a missed poll: it counts toward the poll limit, and the deploy goes on. The same holds in
  `waitForModBuild` / `wait_for_mod_build`, up to its timeout. A refusal still ends the wait, and no build, deploy,
  switch-on, attach, or consent call is repeated. **What you do:** nothing. See
  [the deploy loop](/crowdyjs/player-client-mods#the-deploy-loop).
- **CrowdyCPP's `CrowdyStudioModRunner` reports what each target holds.** Each target carries a `state` (for example
  built but not attached, or switched on), the mod's id, and whether it is enabled, running, or blocked. A run whose
  mod comes back blocked ends `Blocked` with the reason. A run can pin the module names the player saw, and
  `createCrowdyStudioModRunner(appToken)` makes a runner that carries its own app token, for an engine that switches
  one client between tokens. See [draft tests and live deploys](/crowdycpp/crowdy-studio#draft-tests-and-live-deploys).

## 2026-11-23 (Unreal SDK v2.28.0: owner echo works again, and choose whose voice and video you receive)

Needs Application API v2.85.0. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-23-sdk-v2280).

- **Toggle Owner Echo plays your own voice back again** on realtime servers from v0.48.0: the plugin asks for the copy
  while echo is on. Your own webcam video comes back too and is discarded. Nothing to do.
- **Set Voice Speakers and Set Video Speakers** have the server send a player spatial voice or webcam video only from
  the actor ids named, at most 32 (none for an empty list); **Hear All Voice Speakers** and **See All Video Speakers**
  go back to everyone in range. The lists hold across map changes and reconnects until sign-out. Which players to name
  is the game's choice.
- **Studio says plainly when an organization has reached its app limit**, and how to make room.
- **The plugin reads the app's API addresses under the Application API's new names**, falling back to the old ones.
  Every tier you ship to must run Application API v2.85.0.

## 2026-11-22 (app tokens on the REST sign-in routes)

Application API v2.85.1.

- **The REST routes that change an account refuse an app token.** `POST /auth/change-password`,
  `POST /auth/set-initial-password`, and `POST /auth/logout-all-devices` answer `SCOPE_MISSING` (HTTP 403) to an
  app token, as their GraphQL mutations always have. Until this release, an app token reached them. An app token can
  still call `GET /auth/me`, `POST /auth/logout` (which ends only that token), and the
  [model endpoint](/application-api/agentic-crowdy-studio) under `/v1/model`. **What you do:** if your code calls one
  of the three routes with an app token, send the identity session token instead.
- **REST returns a user with the GraphQL `User` fields only.** Until this release, `GET /auth/me`, and the `user` that
  `POST /auth/login` and `POST /auth/register` return, also carried internal columns of the account record, the
  password hash among them. GraphQL never sent them. **What you do:** if you stored or logged these responses, delete
  those copies.

## 2026-11-22 (the Game API is now the Application API)

Application API v2.85.0, CrowdyJS 18.39.0, CrowdyCPP 0.92.0, CrowdyPy 0.39.0.

- **"Game API" is now "Application API", field names included.** New fields carry the same values as the old ones:
  `applicationApiUrl` and `applicationApiWsUrl` (on `mintAppToken`, `gameClientBootstrap`, `appDiscovery`,
  `placeableDatacenters` and `App`) and `sharedApplicationApiUrl` and `sharedApplicationApiWsUrl` (on
  `platformConfig`). A `WRONG_DATACENTER` error names `applicationApiUrl` and `applicationApiWsUrl` too.
  **What you do:** move to the new names before **January 1, 2027**, when `gameApiUrl`, `gameApiWsUrl`,
  `sharedGameApiUrl` and `sharedGameApiWsUrl` are removed. They are marked deprecated in the schema until then. The
  SDK releases above use the new names and keep the old properties as deprecated aliases.
- **This section moved to [`/application-api`](/application-api/intro).** Links to `/game-api` pages redirect. The
  schema is published as [`/schema/application-api.graphql`](pathname:///schema/application-api.graphql), and
  `/schema/game-api.graphql` is still served until January 1, 2027.

## 2026-11-22 (the monthly budget stops spending, and other fixes)

Game API v2.84.0.

- **An app's monthly budget is enforced.** `setAppBudget` used to record the cap only. Now, once the app's spend this
  calendar month (UTC) reaches it, the app is denied with `spend_cap`, as it is at an hourly or daily cap, until the
  month ends or you raise the budget. `0` removes the budget. **What you do:** check any budget you set; an app at its
  budget pauses. See [spend caps](/management-api/shared-environment#spend-caps).
- **Reserved throughput fees no longer trip the hourly and daily caps.** They still count toward the monthly budget.
- **`logout` with an app token signs only that game out.** It deletes the app token and ends the realtime and
  compute-module sessions it opened; the identity session stays signed in. See
  [sessions and sign-out](/management-api/authentication#sessions-and-sign-out).
- **`revokeAppAccess` answers `NOT_FOUND`** for a player with no access record in the app.

## 2026-11-22 (choose whose voice and video each player receives)

Replication API v0.49.0 and Game API v2.83.0. The message is in
[Wire formats](/replication-api/wire-formats#speaker-lists-client_media_speakers-47).

- **A game can name, for each player, whose spatial voice and whose webcam video it receives.** The realtime servers
  send nothing else of that kind, so a stream a list leaves out is not billed. A player whose game names no list
  receives everyone in range, as before. **What you do:** nothing, unless you want to cap what a player receives:
  `game.udp.setSpeakers({ voice, video })` in CrowdyJS 18.38.0, `Connection::setSpeakers` in CrowdyCPP 0.91.0,
  `client.udp.set_speakers` in CrowdyPy 0.38.0. A list of actor UUIDs receives only those, an empty list no one, and
  `null` (or `everyone()`, `None`) everyone in range again.
- **The app sets the most speakers a list may name:** `maxVoiceSpeakers` and `maxVideoSpeakers` on `updateApp`, 1 to
  32 each (`null` for 32), read back as `effectiveMaxVoiceSpeakers` and `effectiveMaxVideoSpeakers` and by game
  clients from `gameClientBootstrap`. A longer list is refused with `INVALID_REQUEST`; lowering a number narrows
  lists already sent. See [game setup](/management-api/game-setup#c5-cap-the-speakers-each-player-receives).

## 2026-11-21 (your own voice and video stop coming back; heartbeats count as data in)

Replication API v0.48.0. The capabilities flags are in
[Wire formats](/replication-api/wire-formats#signed-bundles--message_bundle_signed-30-and-client_capabilities-29).

- **A speaker is no longer sent its own spatial voice and video.** A `CLIENT_AUDIO_PACKET_2` or `CLIENT_VIDEO_PACKET_2`
  used to come back to its sender when the sender was in range, and that copy counted as data out. Now the sender gets
  it only when its `CLIENT_CAPABILITIES` sets bit 2 (`OWN_MEDIA_ECHO`). Every other message still comes back to its
  sender, and channel audio never did. **What you do:** nothing, unless your game checks the microphone or camera by
  playing back what came round. Then ask for the copy during the check and stop after it: `game.udp.setOwnMediaEcho`
  in CrowdyJS 18.37.0 (or `realtime.ownMediaEcho` to start with it), `Connection::setOwnMediaEcho` in CrowdyCPP
  0.90.0 (or `Config::ownMediaEcho`), `client.udp.set_own_media_echo` in CrowdyPy 0.37.0 (or `own_media_echo=True` on
  `connect`). The Unreal SDK's **Toggle Owner Echo** needs a plugin release that asks; until then it plays nothing on
  these servers.
- **Heartbeats count as data in.** Actor heartbeats (`CLIENT_ACTOR_HEARTBEAT`) and capabilities messages now count as
  the app's ingress, as the [Free Tier and Billing Basis](https://crowdedkingdoms.com/billing-basis.html) says. Until
  now the servers did not count them. An idle player who sends a heartbeat every 2 s sends about 0.3 MB an hour. The
  servers do not count heartbeats while the app is paused for funds.

## 2026-11-21 (Unreal SDK v2.27.0: map settings for reach, channel voice, and copies that snap across a teleport)

Voice reaches one chunk by default and Crowdy State eight, voice can go to a channel's members, and a teleport no longer glides. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-21-sdk-v2270).

- **Movement Distance on the map profile** sets how far an entity's movement travels. The default, Eight Chunks, is what
  it was. Keep it at least as large as **Voice Distance** and **Relevance Distance**, which now also defaults to Eight
  Chunks, up from four, so Crowdy State changes reach twice as far.
- **Movement Decay on the map profile** (default No Decay) thins movement updates with distance. A steep decay at long
  range can make far copies time out, because a copy is removed after 12 s without an update and an idle player sends
  only a keyframe every 3 s. The SDK warns at startup when that is expected.
- **Voice Distance on the map profile is one chunk, not eight.** **Set Voice Chat Distance** now replaces every
  map's distance until the new **Reset Voice Chat Distance** goes back to the current map's. Set **Voice Distance**
  on a map that needs more.
- **Emote Distance on the map profile** sets how far an emote travels. The default, Two Chunks, is unchanged.
- **Snap Distance on the map profile** (default 10 m): other players' copies jump to an update that lands farther than
  this from the one before instead of gliding, so a teleport shows as one. Anything faster than 100 m/s at the default
  Send Rate snaps on every update. Nothing to do for characters; raise it on a map with very fast movers.
- **A player who arrives in another chunk and stands still is seen there within half a second**: the update that
  changes chunk is sent again 0.5 s later, so one lost update no longer leaves them where they were until the keyframe.
- **A remote copy on the actor pool is drawn at most one update interval past its newest update**, down from 0.2 s.
  Nothing to do.
- **A Crowdy Voice settings page, with flat or spatial playback.** Project Settings, Plugins, **Crowdy Voice** sets
  Playback Mode (Flat (2D) by default, or Spatial (3D), played from where the speaker is drawn), Max Speakers,
  Attenuation, Occlusion Checks Per Second, Playout Delay, Silence Gate, Silence Hold and Bit Rate. Keep Movement Distance at least as large as
  Voice Distance for spatial voice.
- **The nearest speakers are heard**, up to Max Speakers (16 by default), instead of the first 16 to speak.
- **Voice to a channel's members**, wherever they are, with **Start Channel Voice** (Talk, or Listen for an audience),
  plus mute and volume per channel.
  Sending needs the new **Send Voice** permission; **Create Channel** gains **Members Can Speak** (a C++ call to
  `CreateChannel` takes one more argument). Channel and team errors gain **Limit Reached**.
- **Mute or turn down one player's voice** by user id with **Set Voice Speaker Muted** and **Set Voice Speaker Volume**;
  it holds through that player's next sign-in and across map changes. Nothing to do.

## 2026-11-21 (corrections from the site review)

- **`setPlayerRateMarkup`'s description is corrected** (Game API v2.82.1). It said markup income
  "is paid out via the P4b payout ledger", and no payout exists. Markup income is credited to your
  organization's wallet with each player charge, and wallet credit pays only for Crowded Kingdoms fees
  (API Terms §4.17). How markup works did not change.
- **Corrected in these docs:** a new password account confirms its email once before it can mint an
  app token (the agent guide, the native-clients page, the load-testing page and the Unreal SDK's
  sign-in table said it needs no inbox); an org token calls only the
  [org-managed player](/management-api/org-managed-players) fields; self-serve dedicated environments
  were retired, and private environments exist only by Enterprise Agreement; `createCheckout` takes an
  `idempotencyKey`; and while an organization cannot be charged, its apps share one instance ceiling.

## 2026-11-21 (reserved memory is charged)

- **The memory your compute modules reserve is charged by the GB-hour** (Game API v2.81.0 and
  v2.82.0, ck-exec 0.23). Each running instance reserves its `memory_mb` times its copies (a hub 64 MiB
  by default, a spoke 16 copies of that, a player's mod 32 MiB) for as long as it runs, whatever it
  uses. Your organization gets **730 GB-hours** a month free across all its apps, 1 GB held all month;
  above it, reserved memory costs $0.0175 a GB-hour. Your players' mods count toward your organization
  here, although their CPU bills their own wallets. An app that was already reserving memory in the
  month the rate was posted keeps it free until that month ends. See
  [Usage and budgets](/exec/operations#usage-and-budgets).
- **The rate card says which allowance is the organization's** (Game API v2.81.0).
  `meteredRateCard` adds `allowancePerOrganization`, true for `wasm_memory_reserved`, whose
  `freeUnits` (byte-seconds; 3,600,000,000,000 is a GB-hour) is the organization's already. Every
  other allowance is one app's, and an organization's apps share `allowancePool.factor` times it.
  `orgUsageProjection.allowancePools` lists reserved memory with its pool and what is used.

## 2026-11-20 (organizations without a funded wallet; the second data-out band)

- **New apps are unlisted** (Game API v2.80.0). `createApp` creates an app `UNLISTED` unless
  `visibility` is given; set it `PUBLIC` with `updateApp` (or in Studio, the app's settings) to list
  it in the marketplace. Apps created before keep their visibility.
- **At most 10 apps without a funded wallet or auto-billing.** `createApp`, and restoring an archived
  app with `updateApp`, past 10 apps that are not archived fail with `APP_LIMIT_REACHED` (409;
  `extensions.limit` is `apps`, `extensions.max` is 10). Archived apps don't count, and no app is
  removed. The new query `orgAppLimit(orgId)` (`manage_apps`) returns `apps`, `funded` and `max`. See
  [Error codes](/overview/error-codes).
- **One compute limit for the organization** (ck-exec 0.22). An organization without a funded wallet
  or auto-billing runs at most 16 instances reserving 1 GB per datacenter across all of its apps,
  instead of 16 and 1 GB in each. `execAppStatus` adds `orgMaxInstances`, `orgMaxReservedMb`,
  `orgInstances` and `orgReservedMb`. Running instances are never stopped for it. See
  [limits](/exec/operations#usage-and-budgets).
- **One player trial across an organization's apps from December 1, 2026.** The 250,000-unit monthly
  player trial is given once per player across all of an organization's apps instead of in each app;
  another organization's games still give a trial of their own. The public query `playerTrialPool`
  returns the budget and `perOrganizationFrom`. See [Player billing](/management-api/player-billing).
- **The second data-out band is $0.0056 a GB** (was $0.0025), with the move to larger realtime
  servers. An app already charged at that band this month keeps $0.0025 until the month ends. The first band (22 kbps per connection-minute at $0.05)
  is unchanged.

## 2026-11-19 (channel and team caps are enforced)

- **`maxMembers` and `maxGroupsPerUser` now refuse** (Game API v2.77.0). The caps an app sets with
  `setChannelPolicy` and `setTeamPolicy` were stored and returned but not checked. A join, an add
  (including approving a request) or a creation past either now fails with `GROUP_LIMIT_REACHED`
  (409); `extensions.limit` names the cap and `extensions.max` its value. Only active members
  count. An app that set a cap lower than its groups already hold keeps those members, but no one
  new joins until the group is under the cap. See [Channels](/application-api/channels) and
  [Error codes](/overview/error-codes).

## 2026-11-19 (an organization's apps share one free allowance)

- **One free allowance per organization** (Game API v2.75.0): an organization's apps share one
  monthly allowance worth three apps' quotas (15 GB of egress, 15 GB of ingress, 60 CPU-hours,
  3 GB-months of stored data and 3 GB of compute-module writes), however many apps it has, and any
  app may use all of it. It applies from November 2026: an app that used a meter this month before
  November 19 keeps its own quota for that meter until November 30, and from December 1 every app
  shares. See [Free tier](/management-api/shared-environment#free-tier).
- **New fields:** the public query `allowancePool` (`factor`, `effectiveFrom`, `pooledNow`), and on
  `orgUsageProjection` `allowancePooled` and `allowancePools` (each shared meter's `poolUnits` and
  `usedUnits`); `appUsageProjection.allowancePooled`. In a pooled month an app's
  `freeAllowanceBytes` is what it may still use free, its own use so far plus what the
  organization has left.
- **Free app slots are retired:** `orgFreeAppQuota` is deprecated. The slots never changed what is
  free or billed, and Studio no longer shows them.

## 2026-11-19 (Unreal SDK v2.26.0: a player's actor id is random; entities name their owner's user)

A breaking release: follow the plugin's `MIGRATION.md`, and deploy your app's server code again. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-11-19-sdk-v2260).

- **The role Host Owned is World Owned, and the deprecated surface is deleted.** `ECrowdyRole::HostOwned` is
  `ECrowdyRole::WorldOwned`, the same value: C++ renames it, and a saved Blueprint pin or value is redirected.
  Deleted: the entity component's `Ownership`, `Mode`, **Get Ownership**, **Get Mode** and `ECrowdyEntityMode`;
  the Crowdy Actor Management Config asset; seven Crowdy SDK subsystem calls (**Reload Endpoints From
  Settings**, **Set Query Endpoint**, the two UDP timeout monitoring calls, **Trigger UDP Heartbeat**,
  **Deregister All Reception Layers**, **Set Expected Actor Update State Size**); **Get Chunk Coordinates At
  World Location**; and the actor tracker's **Configure** node. **Owned By** and **Replicate Movement** at Auto
  now resolve by class and placement only, and a value saved under `Ownership` or `Mode` is no longer mapped on
  load. What you do: re-save old assets in 2.25.x first, or set **Owned By** and **Replicate Movement**
  explicitly, delete any Actor Management Config asset, and replace or remove the deleted calls. See
  [Removed after 2.25](/unreal-sdk/guides/deprecated).
- **A Player Derived pawn's actor id is random.** It was computed from the user id, so anyone
  could work it out. It is new at each sign-in, the same user's included: the game session keeps it
  through a respawn, sign-out drops it, and the live pawn and the entities the player owns re-key to a new
  one, so other players see the pawn leave and arrive again. **Resolve Actor Owner**
  answers which user is behind an actor id. The C++ `CrowdySpectator::ViewerUuid` and
  `UCrowdyKitSocial::SenderUuidFor` take the game session. Anything a game stored keyed on a player's
  actor id across sign-ins, devices or users must key on the user id. The realtime connection now opens
  only for a signed-in player whose actor record has answered, so call **Request UDP Access** only after
  signing in, and drop any **Set UUID** that restores a saved id. See
  [Identity policies](/unreal-sdk/concepts/entities-identity-ownership#identity-policies).
- **An entity names its writer and its owner's user.** The owner id is renamed the writer id (**Get
  Writer ID**, **Get Crowdy Entity Writer ID**; saved Blueprints are redirected), and **Get Owner User
  ID** and **Is Owned By Local User** name the account that owns an entity, a label that decides no
  write. A second session of the same account is a viewer. **On Ownership Requested** gains
  **Requester User ID**, and a grant to another player's avatar now reaches them. Another client
  takes an entity for a player's avatar only when no spawn event announced it, its class uses
  Player Derived identity and it has not been heard under a tagged id; entities a game spawns send
  under a tagged id from the start. A remote avatar's owner user reads 0 (**Resolve Actor Owner**
  answers it). The spawn event, the grant and the request changed on the wire, so every client
  upgrades together and a packaged game is rebuilt and repackaged. See
  [Owner and proxy](/unreal-sdk/concepts/entities-identity-ownership#owner-and-proxy).
- **The Leader publishes its actor id.** No client can compute it from the user id any more, so the
  SDK's Leader type takes each client's id when it enters and publishes the Leader's in the same
  change that moves the lead, and clients take Leader-owned writes only under it. Deploy the app's
  server code once and restart what still runs older code,
  or nothing writes as the Leader. See [The Leader](/unreal-sdk/runtime/leader#when-the-leader-leaves).
- **The platform calls behind an in-game Studio dock.** A game can boot the Studio agent (told apart
  when no model is available to the app), record the
  player's consent, read model use, list, read and create the player's Studio projects, and run one
  pinned revision of a project on their grid with **Run Project**, then read where each half is. One
  run per app runs at a time. Only **Authorize Live Modding** checks the app's Allow Live Modding
  switch, so call it before every run: a draft test is a real deploy. It also adds **List Grid
  Channels** and the last 200 log lines of a Mod Script. The Studio links come from the platform,
  and a new project's client half from the platform's client starter. See
  [Studio Dock](/unreal-sdk/runtime/studio-dock).
- **CrowdyCPP 0.87.0, and mod calls need Game API v2.73.0.** Every mod build, deploy and read, and
  Server Compute's builds, need Game API v2.73.0, which every tier runs; each build names the Studio
  project and revision it came from. **Fetch Chunk** needs v2.70.0. See
  [Mods](/unreal-sdk/runtime/mods).

## 2026-11-18 (storage, input-log and reservation rates; the smallest top-up)

- **Three rates rise** (on the rate card, no API change): stored data $0.40 a GB-month (was $0.20), a
  player's stored data with it; stored input logs $0.40 a GB-month (was $0.10); reserved throughput $4
  per MB/s a month (was $3). An app that already used one of these meters in its current month keeps that
  month's rate until the month ends. See the [Pricing page](https://crowdedkingdoms.com/pricing).
- **The smallest top-up** (Game API v2.74.0): $10 for an organization wallet and $5 for a player wallet,
  for `createCheckout` (`ORG_WALLET_TOPUP`, `PLAYER_WALLET_TOPUP`) and for an auto-recharge amount
  (`setAutoBilling`, `setPlayerAutoBilling`). A smaller amount is refused with
  [`TOP_UP_BELOW_MINIMUM`](/overview/error-codes) (`extensions.minimumCents`, `extensions.wallet`).
  It was any amount above $0. The new public query `walletTopUpMinimums` publishes both figures, and an
  app token may read it, for a game's own top-up form. The SDKs pass the code through as they do any
  other; no SDK release is needed.

## 2026-11-18 (a Studio dock in a native game)

- **A mod knows the Studio revision it runs** (Game API v2.73.0): `execModBuild` and
  `execModClientBuild` take an optional `studio: { projectId, revision }`, a Crowdy Studio project
  of yours at a revision it has reached, and the build, the mod version and the CLIENT half deployed
  from it report `studioProjectId` and `studioRevision`. Crowdy Studio sends them from CrowdyJS
  18.33.0 and CrowdyCPP 0.87.0. See [which Studio revision a mod
  runs](/exec/mods#which-studio-revision-a-mod-runs).
- **The CLIENT half starter comes from the platform:** `execModClientStarter` serves the
  `crowdy-client-sdk` crate a new CLIENT target starts from (`client.exec.modClientStarter`); the
  dev kit's `client` template is the same crate from kit 0.8.0.
- **`crowdyStudioLinks`** (public) answers this environment's Studio origin and wallet page, so a
  Studio dock follows Studio without a release (`client.crowdyStudio.links()` in CrowdyJS,
  `crowdyStudio().links()` in CrowdyCPP).
- **CrowdyCPP 0.86.0 carries what a game's Agentic Crowdy Studio dock calls**, so a native game can
  dock Studio beside its world: the live-modding check (`crowdyStudioAgent().liveModding`), the
  model list (`models()`, `GET /v1/model/models`), CrowdyJS's starter projects, and
  `CrowdyStudioModRunner`, a draft test or live deploy of one saved revision that never blocks the
  game thread and reports each target's build log, diagnostics and version. `studioOrigin()` gives
  the Studio origin and wallet page beside the game's API. See
  [Crowdy Studio in a native game](/crowdycpp/crowdy-studio). It needs no newer Game API.
- **CrowdyCPP's build-log parser no longer uses `std::regex`**, which could overflow a small stack
  on a long log line.
- **The model endpoint's errors, corrected:** an app that switched the agent off answers
  `AGENT_DISABLED`, and the model list refuses only with the policy's codes. See
  [errors](/application-api/agentic-crowdy-studio#errors).

## 2026-11-17 (data out priced by each connection's rate)

- **Egress is priced in rate bands** (Game API v2.71.0, every environment): graduated bands by the
  rate each client connection is served at, averaged over each UTC minute. There are two: $0.05 a GB
  for the first 22 kbps of each connection-minute (its first 165,000 bytes, about 10 MB per connected
  hour) and $0.0025 a GB above it, so a busy connection pays close to $0.0025 for every GB and serving
  faster never re-prices the bytes below. Egress with no connection, such as API responses, and the
  5 GB free quota are in the first band.
  Every GB costs less than on the volume bands it replaces ($0.19 down to $0.10 by the month's
  total); an app that sent egress in November before the switch keeps those until December 1. See
  [rate bands](/management-api/shared-environment#free-tier) and the
  [Free Tier and Billing Basis](https://crowdedkingdoms.com/billing-basis.html) §5.2.
- **In the API:** `PublicRateCardEntryType.priceBandBasis` (`RATE` or `VOLUME`) says what a banded
  line's edges measure, and `RateCardBandType.upToBitsPerSecond` is a rate band's edge
  (`upToUnits` stays the edge of a volume band). `appUsageProjection` adds `dataOutRateBands`,
  `dataOutPricedCents` and `projectedDataOutCents`. Operators set a rate schedule with
  `setBillingRate`'s `priceBandBasis`.
- **The estimators** on the pricing page and in Studio price data out the same way, from each
  hour's rate per connection.

## 2026-11-15 (an actor's uuid is free once it has left)

- **Actor ownership holds on every server** (replication server v0.47.0). A send under an actor uuid
  that another player is using is refused `UNAUTHORIZED` whichever server each player is on, and the
  uuid is free as soon as its actor has left (`ActorLeftNotification`).
- Before this, a player on another server could be refused for several seconds after the leave, and
  could sometimes send under an actor still in use.
- What `createActor` adds, and how a new host takes over NPCs:
  [who may send under an actor's uuid](/application-api/actor-state#who-may-send-under-an-actors-uuid).

## 2026-11-13 (a whole-chunk write wins; response limits in CrowdyCPP)

- **A whole-chunk write supersedes older edits** (Game API v2.70.0): `updateChunk` and a mod's
  `world.set_chunk` supersede every voxel edit recorded for the chunk at or before them, so the
  chunk reads back exactly as written, and `Chunk.voxelsUpdatedAt` says when. A chunk-state or
  LOD write moves only `updatedAt`. A grid read earlier and written back now erases the edits made
  since that read. A chunk not written whole since v2.70.0 keeps the earlier rule until its next
  whole write. See [reading world data](/application-api/examples#4-read-world-data) and [writing whole
  chunks](/application-api/grids-and-permissions#writing-whole-chunks).
- **Chunk stores date a copy by that write**: a voxel with no entry in a copy is as old as the
  chunk's `voxelsUpdatedAt`, so a chunk-state or LOD write no longer drops a newer change, and
  copies are ordered by the row's `updatedAt`. CrowdyJS 18.32.0 ([stores](/crowdyjs/stores)),
  CrowdyCPP 0.85.0 ([world session](/crowdycpp/world-session)), CrowdyPy 0.33.0. They need Game
  API v2.70.0.
- **CrowdyCPP 0.85.0 limits what it reads**: a GraphQL response larger than
  `ClientConfig::maxResponseBytes` (128 MiB, counted decompressed) fails as `ResponseTooLarge`
  before it is parsed; the curl transport takes only http and https, and a redirect from https
  stays on https; a stored-chunk reply is held to `ChunkReadLimits` before it is decoded.

## 2026-11-12 (chunk stores merge by the server's time; the servers acknowledge bound control frames; CrowdyCPP hardening)

- **Each voxel state says when it was recorded** (Game API v2.69.0): `VoxelState.updatedAt` is the
  edit's time for a recorded edit and the chunk's write for a state stored with its grid, the same
  time as the edit's `createdAt` in `listVoxelUpdatesByDistance`. Realtime servers v0.46.0 record a
  realtime edit with the moment they accepted it, so a voxel notification's `epochMillis` and the
  recorded time come from one clock. See [reading world data](/application-api/examples#4-read-world-data).
- **The servers acknowledge bound control frames** (realtime servers v0.46.0): a client that sends
  a control nonce gets `CONTROL_BOUND_ACK` (46), and after it drops every legacy
  `COMMAND_RECONNECT` (22) and `COMMAND_SESSION_RELEASED` (28) on that assignment, which only a
  replay could send. CrowdyCPP 0.84.0 and CrowdyPy 0.32.0 do it. See [wire
  formats](/replication-api/wire-formats#bound-control-frames--command_reconnect_bound-44-and-command_session_released_bound-45).
- **Chunk stores merge by the server's time**: a change older than the value a voxel holds is
  dropped whatever order changes arrive in; an edit made while its chunk loads survives the load;
  another player's edit goes under your unanswered one and shows if yours is refused; an echo
  matches by its value; a catch-up covers every chunk the store tracks (or boxes you pass);
  `evict` and `pruneIf` prune any view. CrowdyJS 18.31.1 ([stores](/crowdyjs/stores)), CrowdyCPP
  0.84.0 ([world session](/crowdycpp/world-session), also a store without a connection and an
  asynchronous chunk source), CrowdyPy 0.32.0. They need Game API v2.69.0.
- **CrowdyCPP 0.83.0 hardening** (CrowdyPy 0.31.0): `Json::fromMsgpack()` refuses container map
  keys (a nested key blew up memory), `dump()` writes NaN as `null` in place, unchanged keyframes
  of many actors are not gameplay input, a legacy `COMMAND_RECONNECT` is paced, and
  `voxels().listInRegionCells()` reads a region's edits with only what rebuilds a cell.

## 2026-11-11 (mods start for players already there; region reads; realtime edits reach mods; whole-chunk writes; control frames bound to the session; a ChunkStore the game thread can rely on)

- **A switched-on mod starts when a player is in its grid**: when it is switched on with a player
  already inside, when one appears there, and when one walks in (Game API v2.66.0). A player's
  realtime presence counts; the game needs no heartbeat call. See [mods](/exec/mods).
- **Region reads take a box, a `since` and stable pages** (Game API v2.67.0):
  `getChunksByDistance` and `listVoxelUpdatesByDistance` read a cube (`centerCoordinate`,
  `maxDistance`) or a box (`lowChunk`, `highChunk`, at most 4,913 chunks), so a step reads only
  the slab it uncovers; pages are stable and answer the `limit` and `skip` applied; `since` keeps
  only chunks written since then. `listVoxels` pages (`limit` up to 65,536, `skip`) by position.
  `gameApps.nearbyGrids` returns your own `permissionKeys` on each grid, so a game can tell before
  sending whether an edit will go through ([which grid decides](/application-api/grids-and-permissions#which-grid-decides-a-voxel-write)).
  CrowdyJS 18.28.0, CrowdyCPP 0.80.0 (`domains::ChunkRegion`), CrowdyPy 0.28.0.
- **Players' realtime voxel edits reach the grid's mods** as `voxels` events, and **hub and mod
  code writes in bulk**: `world.set_voxels` takes 4,096 writes at one write unit per 64 voxels,
  and `world.set_chunk` replaces a whole chunk, telling nearby players once to read it again
  (`CHUNK_CHANGED_NOTIFICATION`, 146) instead of once per voxel. Game API v2.68.1 with replication
  servers v0.45.0; `ckx-sdk` 0.14.1 (use it for large batches in a mod: 0.14.0 ran out of a mod's
  fuel past about 750 writes). CrowdyJS 18.29.0 (`chunkChanged`), CrowdyCPP 0.81.0
  (`Handlers::chunkChanged`), CrowdyPy 0.29.0 (`chunk_changed`). See [world and platform
  data](/exec/world-and-platform-data) for the budgets.
- **Reconnect and release frames are bound to the session** (replication servers v0.45.0): a
  client that sends a control nonce in `CLIENT_CAPABILITIES` gets `COMMAND_RECONNECT_BOUND` (44)
  and `COMMAND_SESSION_RELEASED_BOUND` (45), and refuses one captured from an earlier assignment.
  CrowdyCPP 0.81.0 and CrowdyPy 0.29.0 do it, and verify `COMMAND_RECONNECT` (22) with the HMAC the
  servers send (CrowdyCPP before 0.81.0 ignored every reconnect command). See [wire
  formats](/replication-api/wire-formats#bound-control-frames--command_reconnect_bound-44-and-command_session_released_bound-45).
- **ChunkStore**: loads read only what is missing, as boxes, paged; an edit the server refuses, or
  whose echo never comes, is undone and reported (`onEditRefused`); edits are paced under the
  session's budget; a replaced chunk is read again, and a reconnect catches up. CrowdyCPP's store
  runs its loads off the game thread and applies them within a budget per tick, keeps a uniform
  chunk as one type, and reports changes once per tick with neighbour flags. CrowdyJS 18.30.0,
  CrowdyCPP 0.82.0, CrowdyPy 0.30.0.

## 2026-11-11 (a new account confirms its email before it plays)

- **A password account made since 2026-11-11 gets no gameplay token until it confirms its email
  address.** `mintAppToken`, `createPortalAuthorizationCode` and `refreshAppToken` answer
  `EMAIL_CONFIRMATION_REQUIRED` (403), the last of the player's checks, until the player opens the
  link `register` emailed. Accounts made before then and players an organization manages are not
  asked. Game API v2.65.0.
- **What to do.** A browser game using hosted sign-in does nothing: Studio tells the player and
  resends the link. A native client that signs players up tells them to open the link, offers
  `resendConfirmationEmail(email)` (public, callable without an `Origin`, always `true`), and mints
  again. The SDKs read the refusal: CrowdyJS 18.27.0 `isEmailConfirmationRequiredError` (and new
  `auth.resendConfirmationEmail` and `auth.confirmEmail`), CrowdyCPP 0.78.0
  `graphql::emailConfirmationRequiredOf`, CrowdyPy 0.26.0 `is_email_confirmation_required_error`.
  See [Authentication](/management-api/authentication#a-new-account-confirms-its-email).

## 2026-11-10 (a realtime session ends after 15 minutes without gameplay input)

- **The replication server ends a player's session after 15 minutes without gameplay input, and the SDKs do
  not reconnect it.** Gameplay input is movement, world edits, messages, voice and video; heartbeats and
  keyframes that repeat an unchanged state do not count. **Every existing app has the 15-minute default.** Set
  your own with `updateApp`'s `idleTimeoutSeconds` (60 to 86400 seconds, `0` for never, `null` for the
  default) or the **Idle timeout** card in Crowdy Studio; `App.effectiveIdleTimeoutSeconds` reads the result.
  See [Decide how long an idle player stays connected](/management-api/game-setup#c4-decide-how-long-an-idle-player-stays-connected).
- **What a client sees.** A native client receives `COMMAND_SESSION_RELEASED` (28) with reason 5, `IDLE`
  ([wire format](/replication-api/wire-formats#session-released--command_session_released-28), replication
  server v0.44.0); the binary relay closes with 4410; the GraphQL UDP proxy emits the connection event
  `IDLE_TIMEOUT` (`retryable: false`) and ends the stream. CrowdyJS 18.26.0 reports the realtime status
  `inactive`, CrowdyCPP 0.77.0 `ConnState::Inactive` and CrowdyPy 0.25.0 `ConnState.INACTIVE`. Reconnect on
  the player's next input. An older SDK sees a failed connection and may reconnect a player who is not there.
- **A quiet session stays on its server.** The GraphQL UDP proxy and the binary relay moved a session to
  another server after 30 seconds without traffic from it, which in a quiet world happened every 30 seconds
  to a player standing still. They now move a session only when its server stops serving, or when the server
  has answered none of what the client sent for 30 seconds. The proxy page also said an unused session is
  released after 30 seconds; it is 120. See [GraphQL UDP proxy](/application-api/graphql-udp-proxy-api).

## 2026-11-10 (sign-ups are no longer limited per network address)

- **One network address can create any number of accounts.** `register` was limited to 30 sign-ups an hour from
  one client address as well as 5 an hour for one email address, which stopped a studio's test rig or a classroom
  behind one address after its thirtieth sign-up with `RATE_LIMITED`. From ck-api v2.63.0 only the per-email limit
  remains. The other public sign-in mutations keep both limits. See
  [Authentication](/management-api/authentication).

## 2026-11-10 (free apps are no longer capped at about 1 MB/s; managed sign-ins outlive a new addendum version)

- **No app's egress is slowed for being free.** An app whose organization cannot be charged was capped at about
  1 MB/s of egress until it was funded. That cap is gone: every app sends at whatever rate its game needs. What
  stops an unfunded app is unchanged: past a free allowance it is denied with `insufficient_funds` until the
  wallet is funded or auto-billing is on. See
  [Shared environment & billing](/management-api/shared-environment#free-tier).
- **A managed player's sign-in outlives a new Org-Managed Players Addendum version.** When the addendum changes in
  a way organizations must accept again, new sign-ins answer `ORG_LEGAL_ACCEPTANCE_REQUIRED` until an admin accepts,
  but players already signed in keep refreshing their tokens until their sign-in's length runs out, as the
  addendum's section 1.5 says. Before, their refreshes were refused at once. See
  [Org-managed players](/management-api/org-managed-players#sessions-refresh-and-signing-out).
- **Correction: data in is billed.** The billing page said ingress did not count toward billed volume. It has been
  a priced dimension, with its own monthly allowance, since 2026-09-06; the page now says so. See
  [What counts as a billed byte](/management-api/shared-environment#free-tier).

## 2026-11-07 (Unreal SDK v2.25.0: no elected host by default; movement replicates by default)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-11-07-sdk-v2250); steps to upgrade: the
plugin's `MIGRATION.md`. One behaviour change: there is no elected host by default. Ownership, Mode, the host check
nodes and the ownership-taking subsystem registration are deprecated; they warn and still run. Every deprecated item
and its replacement, now that each is removed: [Removed after 2.25](/unreal-sdk/guides/deprecated).

- **No elected host by default.** A Leader chosen by a Server Object type the SDK deploys writes replicated
  subsystems, and World entities have no client writer. Deploy your server code once and restart its root, or set
  **Leader Source** to **Elected Host (Deprecated)** to keep the host for now. See
  [The Leader](/unreal-sdk/runtime/leader).
- **Owned By replaces the entity component's Ownership**, and **Is Crowdy Entity Locally Owned** asks which client
  writes an entity or a replicated subsystem. See [Entity component](/unreal-sdk/runtime/entity-component#settings).
- **Owned By Leader** lets the client that leads simulate an NPC for everyone, and the next Leader take it over.
  See [The Leader](/unreal-sdk/runtime/leader#an-npc-the-leader-simulates).
- **A moving entity keeps its body when it changes hands**, because each owner now sends under an id of its own.
  Upgrade every client together. See
  [Ownership transfer](/unreal-sdk/runtime/ownership-transfer#what-happens-to-in-flight-state).
- **Owning Client reaches the client that writes an entity**: its owner, the Leader, or the elected host. It goes as
  a spatial event named for that client, so a chunk border no longer loses it, and an event that carries text stays a
  direct message. An entity that sends no movement, or that just changed hands, is reached over the session channel.
  A string literal passed to a C++ event's `const FString&` parameter now arrives intact in a packaged build.
  **Host** is deprecated and leaves the dropdowns, and **Send Event** gives way to **Send Crowdy Event**. See
  [Recipients and Routing](/unreal-sdk/runtime/recipients-and-routing#targeted-owningclient).
- **Movement replicates by default.** **Replicate Movement** (Auto, On, Off) replaces Mode: a pawn with a movement
  component sends its movement with no setup, and a remote character on the actor pool animates and aims from it.
  See [Continuous state](/unreal-sdk/runtime/continuous-state).
- **Your own values beside the movement**: a property marked `CrowdyContinuous` travels with each movement update.
  See [Continuous state](/unreal-sdk/runtime/continuous-state).
- **Sign-in asks for a player's age**: an account with no age is held on an age screen, the terms prompt lists the
  current documents and the app's own, and a refusal for age or country stops token rotation. See
  [Let the player agree to the terms](/unreal-sdk/services/authentication#let-the-player-agree-to-the-terms).
- **Player safety**: contacts, blocks, reports and the recording state. See
  [Player safety](/unreal-sdk/services/player-safety).
- **Fixes**: an email sign-in accepts only its own link; a Crowdy State update too big to send is no longer counted
  as sent; a failed HTTP/2 request no longer writes its token to the log; with no elected host an owner no longer
  takes a forged host correction; and the plugin packages on its own again.
- **Register Crowdy Replicated Subsystem** replaces the node with an ownership pin. See
  [Replicated subsystems](/unreal-sdk/runtime/replicated-subsystems).
- **Every ownership check gives one answer** under Elected Host. See
  [The Leader](/unreal-sdk/runtime/leader).
- **On a Mass map a spawned moving entity is drawn by Mass alone**, with no frozen actor beside its row, and
  its spawn data lands in the row's registered Crowdy State fields. A destroyed row goes at once. See
  [Add your own crowd data](/unreal-sdk/mass/add-your-own-crowd-data#land-spawn-data-on-the-row).
- **An actor-pool proxy drawn before its spawn event** learns its owner from the spawn event.
- **The actor pool's interpolation delay is set per map** on the map profile, 100 ms by default as before. See
  [Entities and spawning](/unreal-sdk/runtime/entities-and-spawning#the-actor-tracker).
- **The map profile is grouped and labelled for what each setting does**, and saving one reports settings that
  would make idle entities vanish or a Backend Config that does not match its backend. No setting changes
  behaviour. See [Map profiles](/unreal-sdk/runtime/map-profile#create-the-asset).
- **Packages with a Crowdy Entity Component record a CrowdySDK save version**; an older SDK warns when it opens
  them. Upgrade everyone who shares the content together.

## 2026-11-06 (production: parental consent reaches Kids Web Services, which refuses requests until it is live)

- **Production:** `requestParentalConsent` now reaches Kids Web Services. It is not live in
  production until its review is complete, and refuses requests until then, so the answer is
  `PARENTAL_CONSENT_UNAVAILABLE` with `extensions.reason` `provider_refused` where it was
  `not_configured`. A player under 18 still cannot turn voice or video on in production. No
  client change is needed: both reasons mean "do not retry as it is". See
  [Parental consent for voice and video](/application-api/communication#parental-consent-for-voice-and-video).

## 2026-11-04 (Crowded Kingdoms admits players from 13)

Production opened to players aged 13 to 17 on 2026-11-04: Game API v2.61.1, replication server
v0.43.0 and ck-exec 0.20.0, with CrowdyJS 18.25.0, CrowdyCPP 0.76.0 and CrowdyPy 0.24.0. See
[Players under 18 and player safety](/overview/player-safety).

- **Documents:** the platform's player documents are the
  [Player Terms](https://crowdedkingdoms.com/player-terms.html) and the
  [Player Privacy Policy](https://crowdedkingdoms.com/player-privacy.html)
  (`player-terms-2026-11-04`, `player-privacy-2026-11-04`), which every player accepts at their
  next mint; the age-of-majority attestation is ignored. Developers accept the developer documents
  before creating or administering an organization, and only adults may. Organizations accept the
  new [Org-Managed Players Addendum](https://crowdedkingdoms.com/managed-players-addendum.html).
  See [Legal documents](/management-api/legal-documents).
- **Age:** the youngest player is 13. A browser sign-up gives a birth date and a country
  (`AGE_REQUIRED` without), and an organization gives each player's `ageYears` and `country`. See
  [Age, country and who may play](/management-api/age-and-territory).
- **Players under 18** get the minors' defaults (voice and video off until a parent consents,
  then contacts only; no direct messages), in apps that keep the safety log and have appointed a
  moderator.
- **Not yet in production: parental consent.** Kids Web Services is not available there yet:
  `requestParentalConsent` answers `PARENTAL_CONSENT_UNAVAILABLE` with `extensions.reason`
  `not_configured`, so a player under 18 cannot turn voice or video on there yet.
- **Game API v2.61.1:** `PARENTAL_CONSENT_UNAVAILABLE` carries `extensions.reason`
  (`not_configured`, `provider_refused`, `provider_unavailable`); after an age refusal, a client
  that sends `x-ck-device-id` is locked by that device for 24 hours, and one that sends none by
  its address and browser for an hour; a player under 18 is refused `SAFETY_LOG_REQUIRED` or
  `SAFETY_MODERATOR_REQUIRED` when Studio's hosted sign-in issues the code, as at the mint.
- **SDKs:** CrowdyJS 18.25.0 adds `safetyModeratorRequiredOf`, the `reason` on
  `parentalConsentUnavailableOf(err)`, `hasSafetyModerator` on app reads, `regionCode` on the
  territory list and `region` in an organization's assertion claims; CrowdyCPP 0.76.0 and CrowdyPy
  0.24.0 the same, their consent readers returning the refusal with its reason instead of a
  boolean.
- **The Minecraft server page is unpublished** until the server mod's release is public.

## 2026-11-02 (Unreal SDK v2.24.0: spawned entities appear once; MIGRATION.md)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-11-02-sdk-v2240). No breaking change and
nothing deprecated.

- **Spawned entities appear once** on every client, keep their spawn data in either arrival order, and
  reach players who join later: a Static entity's owner repeats its spawn every 4 seconds. The owner no
  longer draws a pooled copy of its own entity unless **Render Local Owner** is set, and **Destroy Crowdy
  Entity** stops sending at once. See [Entities and spawning](/unreal-sdk/runtime/entities-and-spawning).
- **No phantom host after sign-out**: **Is Host Set** is false and **Get Host ID** is invalid once the
  player signs out. See [What's Changed](/unreal-sdk/guides/whats-changed).
- **Packaged installs**: the plugin zip carries the SDK's `Config/` folder and its CoreRedirects, and the
  plugin builds with UAT BuildPlugin again.
- **`MIGRATION.md`** ships at the plugin root: for each release from 2.24.0, what changed and the exact
  steps to migrate.

## 2026-11-02 (dev: the safety baseline completed; the realtime rules; the SDKs)

On the dev environment: Game API v2.61.0, replication server v0.43.0, CrowdyJS 18.24.0, CrowdyCPP
0.75.0 and CrowdyPy 0.23.0. See [Players under 18 and player safety](/overview/player-safety).

- **The realtime servers enforce players' settings, contacts and blocks** (v0.43.0), on the
  sending and the receiving side. **Behaviour change:** a player now needs `use_voice_chat`,
  `use_video_chat`, `use_text_chat` or `use_direct_messages` to receive that medium too, not only
  to send it. A block stops communication between two players (voice, video, text, direct and
  channel messages, a player's events and app-defined messages); movement and world edits still
  pass. New `UNAUTHORIZED` refusals: voice or video with its send setting off, a minor's direct
  message, a send under another player's actor. Each voice and video switch of the safety log now
  records only its medium. See [Voice, video, contacts and blocks](/application-api/communication).
- **Age refusals name no age** (`AGE_REQUIREMENT_NOT_MET` carries no extensions), and after one
  the same client, Minecraft account or managed player is refused for 24 hours. An account that
  declares an age under 13 is deleted and erased. See
  [Age, country and who may play](/management-api/age-and-territory).
- **Countries checked by region**: `territoryPolicies` lists regions (`regionCode`), a managed
  player there needs `region`, and `TERRITORY_NOT_SUPPORTED` carries `extensions.region`. Crowded
  Kingdoms staff pass the country check at the mint.
- **`SAFETY_MODERATOR_REQUIRED`**: a player under 18 is admitted only to an app whose organization
  has appointed a moderator, a member holding a role with `moderate_safety` (the admin role alone
  does not count); `App.hasSafetyModerator` says whether it has. See
  [Moderators](/application-api/safety-reports#moderators).
- **Who reads the safety log** on an app that admits players under 18: moderators, only the
  sessions a report covers; each player their own; every read audited. A minor's sessions stay
  out of `manage_apps` reads on any app. See [the safety log](/replication-api/input-logging#the-safety-log).
- **Crowded Kingdoms receives every `CHILD_SAFETY` report**, across all games.
- **The SDKs wrap the program:** CrowdyJS `client.safety`, `client.moderation`, `apps.recording`,
  the age and document calls and the refusal readers; CrowdyCPP the same, and
  `crowdy::startGameSession(token, options)` to start a session from any app token; CrowdyPy
  `client.safety` and `client.moderation`.
- **Coming in the next Game API release:** `PARENTAL_CONSENT_UNAVAILABLE` says why in
  `extensions.reason` (`not_configured`, `provider_refused`, `provider_unavailable`).

## 2026-10-31 (Unreal SDK v2.23.0: nearby text chat; how far voice reaches)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-31-sdk-v2230).

- **Nearby text chat**: **Send Proximity Text** reaches the players within a distance of your pawn's
  chunk, and **On Proximity Text Received** hands you their lines. Lines are plain UTF-8, shared with
  CrowdyJS and CrowdyCPP players. See [Nearby Text Chat](/unreal-sdk/services/nearby-text-chat).
- **Set Voice Chat Distance** keeps voice local, from 0 to 8 chunks; the default stays 8. Voice and
  text are now addressed to the chunk your pawn stands in. See [Voice
  Chat](/unreal-sdk/services/voice-chat#how-far-your-voice-reaches).
- **Audio that is not the microphone**, for C++: `FeedVoicePcm` sends it through the microphone's own
  gate and encoder.

## 2026-10-30 (dev: players under 18 and player safety)

On the dev environment: Game API v2.60.0, and ck-exec 0.20.0 with `ckx-sdk` 0.13.0 and the dev
kit 0.6.0. Crowded Kingdoms opens to players aged 13 to 17 at one moment, once this baseline is
live in production; until then every player is 18 or older. See
[Players under 18 and player safety](/overview/player-safety).

- **Breaking, for every player: countries Crowded Kingdoms does not serve are refused.** Every
  sign-up, mint and refresh checks the country the player gave, the one their connection comes
  from, or the one their organization sends, and answers `TERRITORY_NOT_SUPPORTED`.
  `territoryPolicies` lists them. See [Countries](/management-api/age-and-territory#countries).
- **Age:** `register` takes `birthDate`, `country` and `parentalConfirmation`; `recordPlayerAge`
  gives an account its age once; `me { ageBracket country }`; managed players carry `ageYears` and
  `country`, on `mintManagedPlayerToken` and as assertion claims; `App.minPlayerAge` and
  `effectiveMinPlayerAge`. New codes `AGE_REQUIRED` and `AGE_REQUIREMENT_NOT_MET`. See
  [Age, country and who may play](/management-api/age-and-territory).
- **Documents:** an app's own required documents (`setAppRequiredDocuments`,
  `appRequiredDocuments`); `playerLegalDocuments`; `recordPlayerConsents` takes `appId` and
  `method`, and `attestAgeOfMajority` is optional in the schema (still required until the
  opening); `playerLegalAcceptance(appId)`; `LEGAL_ACCEPTANCE_REQUIRED` lists
  `extensions.missingDocuments`; the developer documents (`developerLegalDocuments`,
  `recordDeveloperConsents`, `developerLegalAcceptance`), empty until the opening. See
  [Legal documents](/management-api/legal-documents).
- **Communication:** voice and video settings per player and app (`myCommSettings`,
  `setMyCommSettings`), contacts, blocks, and `requestParentalConsent` through Kids Web Services;
  `SOCIAL_LIMIT_REACHED` and `PARENTAL_CONSENT_UNAVAILABLE`. The replication server release after
  v0.42.0, not released yet, enforces them, and checks every receiving player's permission keys
  too: a tier without `use_voice_chat` will no longer hear voice. See
  [Voice, video, contacts and blocks](/application-api/communication).
- **The safety log:** `replayLoggingRecordsVoice` and `replayLoggingRecordsVideo` (the media switch
  sets both), `App.recording` for the notice and the indicator, and `SAFETY_LOG_REQUIRED` on an app
  that admits players under 18. See [the safety log](/replication-api/input-logging#the-safety-log).
- **Reports:** `fileSafetyReport`; the organization permission `moderate_safety`; `safetyReports`,
  `resolveSafetyReport` and `escalateSafetyReport`; each report preserves both players' recorded
  sessions, accounts and hub data; deleting a reported account sets a legal hold. See
  [Safety reports and moderation](/application-api/safety-reports).
- **Account deletion** also erases the player's communication settings, contacts and blocks, and
  what the app's ck-exec hubs hold of them.
- **ck-exec 0.20.0, `ckx-sdk` 0.13.0:** `Hub::on_player_erased` and `Hub::on_player_export`,
  `ctx.players().blocked`, `ctx.safety().report` with the scope `safety.write`, `age_bracket` on
  `players.get`, and `TestHub::erase` and `export`, in the dev kit from 0.6.0. See
  [Players' data, blocks and reports](/exec/players-and-safety).
- **Minecraft sign-in** for Crowded Kingdoms' own apps: `minecraftChallenge` and
  `signInWithMinecraft`, with `MINECRAFT_VERIFICATION_FAILED` and
  `MINECRAFT_VERIFICATION_UNAVAILABLE`.
- The SDKs did not wrap the new fields yet: CrowdyJS 18.24.0, CrowdyCPP 0.75.0 and CrowdyPy 0.23.0 do (2026-11-02).
- Every new code is on [Error codes](/overview/error-codes).

## 2026-10-30 (Unreal SDK v2.22.0: voice chat on the shared voice format; no flicks after a hitch; UX fixes)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-30-sdk-v2220).

- **Voice chat rebuilt** on the voice format the CrowdyJS and CrowdyCPP SDKs share: Opus with
  reordering and loss concealment, no pawn needed, settings kept across maps. **Every player needs
  2.22.0 or later for voice**: earlier versions cannot hear this one. New: **Get Voice Mic State**,
  **On Voice Mic State Changed**, **On Voice Speaker Talking**. See [Voice
  Chat](/unreal-sdk/services/voice-chat).
- **Remote copies no longer flick away** for a frame after their sender hitches.
- **Warnings where mistakes used to fail silently**, fewer noisy logs, clearer messages, one
  **Crowdy SDK** palette category, Studio confirmations, two deprecations, and
  `-run=CrowdyStudio -op=registry` for checking markers from a shell.

## 2026-10-29 (Crowdy Games retired: host your game yourself)

**Crowded Kingdoms no longer hosts games. Breaking, with no deprecation window, on every
environment.** Build your game and serve it from a static host of your own; the platform
behind it is unchanged. See [Host your game](/build-a-game/host-your-game).

- **Retired:** the games website, `crowdy.games`, on every environment; the Overworld lobby;
  the first-party shell that framed third-party games; the first-party games served there
  (Blocks with Friends, Matchstick and others); and the content host, `crowdedcontent.com`,
  that served developers' bundles.
- **The hosting API is switched off.** `claimGameHosting`, `beginGamePublish`,
  `completeGamePublish`, `abandonGamePublish`, `setHostedGameEnabled` and
  `hostedGamePublishes` answer `CONTENT_HOSTING_DISABLED`, and `hostedGame`, `hostedGames`
  and `myHostedGames` return `null` or an empty list. The fields stay in the schema. The
  `HOSTED_*` error codes are retired with them ([error codes](/overview/error-codes)).
  CrowdyJS keeps `client.hosting`, `publishDirectory` and `EmbeddedHost`, deprecated. See
  [Hosting on Crowdy Games (retired)](/management-api/hosting-on-crowdy-games).
- **Host the build yourself**, on any static host that can set response headers: the
  cross-origin isolation headers, the game's Content-Security-Policy, and a separate policy
  for the Studio agent's `/dsh/` path. Register your origin under the app's redirect URIs
  in Studio (also the API's CORS allow-list) and set its launch URL. The Construct's
  `npm run setup -- --origin https://your.host` registers the origin, and sets it as the
  launch URL when the app has none; its `npm run publish` is retired. See
  [Host your game](/build-a-game/host-your-game).
- **Studio's Live code opens your launch URL**, the one set on the app in Studio under
  **Settings > Sign-in & redirect URIs**: your own deployment, or, while you develop, the
  template's dev server (`LIVE_DRAFT=1 npm run dev`, `http://localhost:5175`). See
  [the game editor](/crowdyjs/agentic-crowdy-studio#the-game-editor-a-construct-games-repository).
- **Unchanged:** the API; Crowdy Studio; hosted sign-in through Studio's `/authorize` for a
  game on its own origin; ck-exec world hubs and mods; and the Studio dock and agent
  embedded in your own game. Mods start from a game you run: The Construct locally, or a
  game whose developer embeds Studio. See [Build mods with Crowdy
  Studio](/build-a-game/bwf-mod-development) and [what a game needs for
  mods](/crowdyjs/crowdy-studio-embed#what-a-game-needs-for-mods).

## 2026-10-29 (Unreal SDK v2.21.2: cancel a sign-in without signing out; Game Kit fixes)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-29-sdk-v2212).

- **`CancelSignIn` and `IsSignInPending`** stop a sign-in that has not finished (a restore, a
  password sign-in, an email link or social sign-in waiting for the browser, or one held for the
  terms) without signing out, so a cancelled restore keeps the saved session. See
  [Cancel a sign-in](/unreal-sdk/services/authentication#cancel-a-sign-in).
- **Kit actors:** **Get Kit Actor Count** and **Get Kit Actor** read them without a copy, they are
  placed by the session's chunk size, and malformed updates are dropped. See
  [Show a starter's actors](/unreal-sdk/exec/use-game-kit-starters#show-a-starters-actors).
- **Server Object reads:** a starter's **On Changed** runs once at Ready, another player's Owner
  Values report no value, and **Get Server State** is not offered where nothing is visible. See
  [Values only the player reads](/unreal-sdk/exec/use-game-kit-starters#values-only-the-player-reads).
- **Starters:** Config ids that differ only by case are refused, `-op=call` reaches a starter's
  read-only player functions, the director publishes less, and the zone's event carries `centerZ`.
  See [Use the Game Kit starters](/unreal-sdk/exec/use-game-kit-starters).

## 2026-10-28 (Unreal SDK v2.21.1: Blueprint sign-in from the Game Mode; a saved session per client; the platform stops removed types; CrowdyCPP 0.74.0)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-28-sdk-v2211).

- **Blueprint sign-in starts from the Game Mode.** A Blueprint Game Instance's Event Init runs
  before the SDK's subsystems exist, so the earlier Blueprint examples could not sign in. They now
  run from the Game Mode's Event BeginPlay. See [Signing in](/unreal-sdk/services/authentication#signing-in).
- **`-crowdysession=<name>`** gives a packaged or standalone client its own saved session, so
  clients sharing a `Saved` folder can sign in as different accounts. See
  [Two packaged or standalone clients](/unreal-sdk/guides/testing-locally#two-packaged-or-standalone-clients).
- **A deploy leaves removed types to the platform.** Server Compute no longer restarts a type before
  a deploy removes it, since ck-exec 0.19.0 stops it; `-op=deploy`'s result drops `stoppedRemoved`
  and `stopRemovedFailed`, and `-op=instances` shows `orphaned`. See
  [From the command line](/unreal-sdk/exec/deploy-with-server-compute#from-the-command-line).
- **CrowdyCPP 0.74.0.**

## 2026-10-26 (dev: a deploy stops the node types it drops, and takes their switches with them; ck-exec 0.19.0, Game API v2.58.0, CrowdyJS 18.22.0, CrowdyCPP 0.74.0, CrowdyPy 0.22.0)

- **A deploy or a rollback stops the node types it drops.** When `execDeploy` or
  `execActivateVersion` makes active a version without a type, that type's running instances
  are persisted and stopped at once, timers or not. Before, a hub with a pending timer kept
  running for as long as players were in the app, held its memory against the app's limits,
  and could not be stopped: `execRestartType` refuses a type the active version doesn't have.
  Each keeps its saved state, so a later version that deploys the type again starts its hubs from
  it. Instances left running this way before the release stop on their own once it is out
  (ck-exec 0.19.0). See [instances and versions](/exec/operations#instances-and-versions).
- **A dropped type takes its switch with it.** A type switched off with `execSetEnabled` when a
  deploy or a rollback drops it leaves `disabledTypes` too. A version that deploys a type of
  that name again starts it switched on. Before, it came back switched off, and the switch
  could not be cleared while the type was gone (ck-exec 0.19.0). See
  [the kill switch](/exec/operations#the-kill-switch).
- **`ExecInstance.orphaned`** is true for an instance whose type the active version no longer
  deploys, and null from an older manager (Game API v2.58.0). CrowdyJS 18.22.0's
  `exec.instances`, CrowdyCPP 0.74.0's `exec().instances` and CrowdyPy 0.22.0's
  `exec.instances` return it. Each needs Game API v2.58.0, which an older API refuses to select.
  If your tooling stopped a type's instances itself before deploying it away, it no longer
  needs to.

## 2026-10-26 (Unreal SDK v2.21.0: the Game Kit starters as Server Object types; parties, chat, emotes and spectating; deploys in parts; driving the editor from a shell; CrowdyCPP 0.73.0)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-26-sdk-v2210).

**After updating, run Generate Server Code once on every Server Object type before you deploy**
(the **Generate** button on Server Compute does all of them): generated crates now pin ckx-sdk
0.12.1, and Server Compute refuses to deploy a crate generated before. **In C++, a handler bound
to the Call Server Function action's On Success or On Failed needs a new last parameter,
`FName Code`.**

- **The Game Kit starters are Server Object types.** **Add starter** on Server Compute adds any of
  the platform's seventeen [Game Kit](/game-kit/intro) starters to a project as an ordinary type,
  used with the nodes a game already knows, with **Find Match**, kit actors drawn as your own
  classes, and the position reporter on the Crowdy Server Object component. A starter's refusal
  reads **Refused** with a **Code**. See [Use the Game Kit starters](/unreal-sdk/exec/use-game-kit-starters).
- **Parties, guilds, chat rooms, emotes and spectating**, as the Game Kit's other clients do them.
  See [Play together](/unreal-sdk/services/play-together).
- **Deploys go in parts and reuse unchanged code.** A large project is built in parts instead of
  refused, an unchanged crate is not built again, and a deploy stops the types it removes. See
  [A deploy in parts](/unreal-sdk/exec/deploy-with-server-compute#a-deploy-in-parts).
- **Drive the editor, Server Compute and Crowdy Studio from a shell**, for scripts and coding
  agents. See [For AI agents](/unreal-sdk/for-ai-agents#drive-the-editor-without-a-window).
- **Sign-in:** **On Login** now fires for every failed restore, `No saved session found`
  included, and a logout or **Clear Saved Session** cancels a sign-in under way. See
  [What's Changed](/unreal-sdk/guides/whats-changed#sign-in).
- **CrowdyCPP 0.73.0** on every tier, and **On Send Refused** for a realtime send the server
  refused. See [When the server refuses a send](/unreal-sdk/runtime/connection-and-reconnect#when-the-server-refuses-a-send).

## 2026-10-25 (dev and test: an org token of a switched-off organization; Game API v2.57.1)

- **A switched-off organization is told so on dev and test.** An org token whose
  organization's managed players are switched off was refused `TIER_ACCESS_REQUIRED` there,
  which read as a missing grant. It now gets what production always answered: sign-ins and
  `provisionManagedPlayers` are refused `FORBIDDEN` ("not enabled", which an operator
  changes), and reading, renaming, signing out and deleting your players work. On those
  environments `TIER_ACCESS_REQUIRED` now means only that none of your organization's members
  may use the environment. Production is unchanged. See
  [Org-managed players](/management-api/org-managed-players#errors).

## 2026-10-25 (dev: names other players see, and a send in flight during a move; Game API v2.57.0, CrowdyJS 18.21.0, CrowdyCPP 0.73.0, CrowdyPy 0.21.0)

- **Gamertags and disambiguations refuse layout-changing characters.** `updateGamertag`,
  `register`, the org-managed player inputs and a managed assertion's `gamertag` claim
  refuse a name with a control character (a newline or a tab, for example), the line or
  paragraph separator, or a bidirectional formatting character such as U+202E, the
  right-to-left override. Other players see the name, and those characters change how the
  text around it is laid out. Letters in any script and emoji are fine. `register` also
  refuses a gamertag longer than 64 characters, as `updateGamertag` always did. The refusal
  is a `BAD_REQUEST` naming the field.
- **An awaited send in flight during a move is resent at once.** An actor or voxel update
  still waiting for its echo when the client reconnects or moves to another server is
  resent, with a fresh sequence number, as soon as the new session is up, instead of after
  its timeout. That is still the send's one retry; audio, text and event sends are never
  resent.

## 2026-10-24 (dev: a session's first message is no longer lost; replication server v0.42.0, CrowdyJS 18.20.0, CrowdyCPP 0.72.0, CrowdyPy 0.20.0)

- **The first message of a session, and the first into a new region, wait instead of
  failing.** A message that reaches Buddy before your session is ready, or before the
  permissions of a region you just entered have loaded, is held and processed once they
  are, for up to about two seconds. Until now the first was dropped and the second refused
  `UNAUTHORIZED`, so the first send after connecting, reconnecting or moving to another
  server was lost and clients sent a warm-up message first. They no longer need to.
  `UNAUTHORIZED` now means the permission is missing, or could not be confirmed in time.
  See [Error codes](/overview/error-codes).
- **The SDKs retry a session's first awaited send once.** Against an older replication
  server, the first `*AndWait` / `*_and_wait` send of each session (the first connect, a
  reconnect, or a move) is sent again, with a fresh sequence number, when it is refused
  `UNAUTHORIZED` or, for actor and voxel updates, when its echo times out. Audio, text and
  event sends succeed by timing out, so their timeout is never retried; in CrowdyJS a send
  whose `sequenceNumber` you chose is not retried either.
- **CrowdyJS times an awaited send's echo from when the send was accepted.** Opening the
  proxy session or the binary relay on the first send no longer shortens the wait.
  `client.realtime.expectSequence()` and `sessionEpoch()` are new; CrowdyCPP adds
  `Connection::sessionEpoch()`.

## 2026-10-21 (every environment: org-managed players, behind the Org-Managed Players Addendum; Game API v2.53.0, CrowdyJS 18.17.0, CrowdyCPP 0.69.0, CrowdyPy 0.17.0)

- **Org-managed players.** An organization that runs its own player accounts signs its
  players in itself, so they never type a Crowded Kingdoms password in its game and Crowded
  Kingdoms holds no email or password for them. There are two routes:
  - its server mints a player's app token with an org token (`mintManagedPlayerToken`,
    scope `players:mint`);
  - its sign-in service signs a short assertion, with a key registered through
    `registerOrgSigningKey`, which the player's device trades with
    `exchangeManagedPlayerAssertion`.

  The device plays with an ordinary app token. A managed player has no wallet and plays
  only its organization's apps. The organization administers them with `managedPlayers`,
  `managedPlayer`, `provisionManagedPlayers` (up to 500 a call), `updateManagedPlayer`,
  `endManagedPlayerSessions`, `deleteManagedPlayer` and `orgManagedPlayerSettings`. See
  [Org-managed players](/management-api/org-managed-players).
- **The Org-Managed Players Addendum.** Before an organization's players are created or
  signed in, an admin of the organization accepts the
  [addendum](https://crowdedkingdoms.com/managed-players-addendum.html) once, in Studio (the
  organization's **Players** tab). Until then sign-ins, token refreshes and provisioning
  answer `ORG_LEGAL_ACCEPTANCE_REQUIRED`. `orgManagedPlayerSettings` reports `termsVersion`,
  `termsUrl`, `termsAccepted` and `viewerMayAcceptTerms`, and
  `acceptManagedPlayerTerms(orgId, version)` records the acceptance.
- **Off until switched on.** Crowded Kingdoms switches org-managed players on per
  organization; ask at hello@crowdedkingdoms.com.
- **Org tokens can sign players in.** `createOrgToken` takes `scopes` (`players:mint`,
  `players:manage`) and `appIds`. A secret starts with `cko_` and is shown once, and a request
  that sends one with an `Origin` header is refused (`ORG_TOKEN_NOT_ALLOWED`).
  `revokeOrgToken(orgTokenId, endSessions: true)` also ends the sessions the token signed in.
- **Mods your organization pays for.** `setAppManagedPlayerMods(appId, enabled)`
  (`manage_billing`) is read back as `App.managedPlayerModsEnabled`. Where it is on, managed
  players' mods, project storage and Studio agent use are billed to the organization.
- **New error codes:** `ORG_LEGAL_ACCEPTANCE_REQUIRED`, `ORG_TOKEN_REQUIRED`,
  `ORG_TOKEN_NOT_ALLOWED`, `ASSERTION_REJECTED` (with `extensions.reason`),
  `MANAGED_PLAYER_LIMIT`, `MANAGED_PLAYER_NOT_ALLOWED` and `FEATURE_DISABLED`. See
  [Error codes](/overview/error-codes).
- **SDKs.** CrowdyJS 18.16.0 and 18.17.0, CrowdyCPP 0.68.0 and 0.69.0, and CrowdyPy 0.16.0 and
  0.17.0 carry all of this. In CrowdyJS that is `portal.adoptAppToken`,
  `portal.exchangeManagedPlayerAssertion`, `client.managedPlayers`, `assertionRejectedOf`,
  `managedPlayerNotAllowedOf` and `orgLegalAcceptanceRequiredOf`. None wraps the org-token mint
  or the addendum's acceptance: the first belongs on the organization's server, the second to a
  person in Studio.
- **Fix:** CrowdyJS `isLegalAcceptanceRequiredError` and CrowdyPy
  `is_legal_acceptance_required_error` no longer read the organization's refusal as the
  player's own clickwrap.
- Dev had a first version earlier the same day (Game API v2.52.x, CrowdyJS 18.16.0) without
  the addendum; test and production got both together.

## 2026-10-20 (dev: a browser sends opcode 140, and a voxel edit that waits for the server; CrowdyJS 18.15.0, CrowdyCPP 0.67.4, CrowdyPy 0.15.0)

- **A browser client sends app-defined spatial messages.** `client.udp.sendGenericSpatial`
  (CrowdyJS 18.15.0) sends `GENERIC_SPATIAL_1` (opcode 140) on the binary relay, so a browser,
  a CrowdyCPP or Unreal client and a CrowdyPy client exchange them both ways. There is no
  GraphQL mutation for it; see [the SDK guide](/crowdyjs/readme). CrowdyPy 0.15.0
  sends it from `client.udp` too (`send_generic_spatial`).
- **A voxel edit that waits for the server.** `setVoxel({ optimistic: false })` in CrowdyJS,
  `ChunkStore::setVoxel(..., optimistic = false)` in CrowdyCPP 0.67.4 and
  `chunks.set_voxel(..., optimistic=False)` in CrowdyPy 0.15.0 change nothing locally until the
  server's echo of the edit arrives, so the cache holds only what the server accepted.
- CrowdyCPP's CI now builds and tests the optional Opus wrapper (`-DCROWDY_WITH_OPUS=ON`).

## 2026-10-16 (Unreal SDK v2.20.0: Server Objects ask for platform data and set server limits, and send and hear messages; Server Function Libraries and Can Call Any Type; refusals say why; Restart; account settings and player names)

Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-16-sdk-v2200).

**After updating, run Generate Server Code on every Server Object type with a timer, On Player
Joined, On Player Left or Remove Members Who Leave before you deploy.** Their generated code changed,
and until it is regenerated Server Compute marks them Out of date and refuses to deploy the project.

- **A Server Object type can ask for more platform data.** Its definition's new **Platform Data**
  settings declare the ck-exec scopes `players.read`, `players.write`, `world.read`, `world.write`,
  `grids.read`, `grids.write`, `permissions.write`, `access.read` and `access.write`; Deploy warns about calls into a scope the type does not ask
  for, and a type whose functions are all **Server Only** with nothing visible to players deploys
  with `client: false`. See [Platform data](/unreal-sdk/exec/access-members-and-timers#platform-data).
- **A refusal by the platform says why.** A call or read refused because a type is switched off or
  an app is paused by billing, or one the platform could not place, carries the platform's message
  in `Reason`, and a failed connection gives `execConnect`'s reason.
- **A Server Object type can set its own server limits.** Its definition's new **Server Limits**
  settings send `memory_mb`, `deadline_ms`, `fuel_per_call` and `mailbox` when changed from the
  platform's defaults, and a player's connection waits up to 20 seconds for a call's answer. See
  [Every setting](/unreal-sdk/exec/create-a-type#every-setting).
- **Server Compute restarts a type.** A **Restart** button and `-op=restart` move a type's running
  Server Objects to the live version (`execRestartType`, ck-exec 0.15); after a deploy the page
  offers to move what still runs the previous version, shows each type's running count and any
  instance held back, and the app's use against its instance and memory limits. The SDK vendors
  CrowdyCPP 0.67.0. See [Restarting a type](/unreal-sdk/exec/deploy-with-server-compute#restarting-a-type).
- **Call as Developer and Developers Only.** A Server Only function can be called on a live Server
  Object from the editor or `-op=call`, over `execConnectAsDeveloper`; **Callable By** gains
  **Developers Only** (`call.developer()` in the generated code). See
  [Call a function as the developer](/unreal-sdk/exec/deploy-with-server-compute#call-a-function-as-the-developer).
- **A failed connection made for the root or a Server Function Library names no type** in its
  failure reason, since that try tells the platform none. See
  [Waiting is not failing](/unreal-sdk/exec/troubleshooting#waiting-is-not-failing).
- **Players online.** The root hub Deploy sends is now generated from the SDK's `CSO_PlayersOnline`:
  it keeps `presence.count` from `on_presence` as a variable players read, and is deployed with
  `client: true`. **Get Players Online** reads it. See
  [How many players are online](/unreal-sdk/exec/from-blueprint/read-and-follow-variables#how-many-players-are-online).
- **A project with no Server Object types can deploy.** Deploy sends the Crowdy SDK's root alone,
  and the confirm says that removed types keep their saved state. The root is compared like a type,
  so a later SDK whose root differs makes Server Compute offer a deploy. See
  [Deploy](/unreal-sdk/exec/deploy-with-server-compute#deploy).
- **Generate refuses `root` and asks before rewriting your `lib.rs`.** Put your own modules in
  `logic.rs`. A macro in the `impl` block makes Generate and the Server Code tab copy stubs
  instead of inserting them, and **Out of date** names the first differing line. See
  [The Server Code tab](/unreal-sdk/exec/write-server-logic#the-server-code-tab).
- **Clearer platform data and caller hints.** The scope hint ignores raw strings and tests, **Reads
  Players** shows ticked and greyed with the reason, and Deploy warns about a Cooldown or Required
  Feature on a Developers Only or Server Only function. See
  [Platform data](/unreal-sdk/exec/access-members-and-timers#platform-data).
- **Call as Developer reaches built-in functions** such as **Add Member**; in `-op=call` inputs, a
  64-bit integer above 9007199254740991 is written as a string. See
  [Call a function as the developer](/unreal-sdk/exec/deploy-with-server-compute#call-a-function-as-the-developer).
- **Limits and restarts compare correctly.** Server limits are compared as the platform applies
  them, and the offer to move running Server Objects uses the instances read at deploy, by epoch.
- **A call past its Time per Call restarts the Server Object** from its last save, so changes since
  the last save are lost. See [Server Limits](/unreal-sdk/exec/create-a-type#every-setting).
- **Get Players Online waits a minute between asks** when the app has no Crowdy SDK root, and the
  count arrives once the app is deployed, without restarting the game.
- **Retries are spread out.** Every Server Object retry and redial wait is stretched by a random
  amount, up to half again (a failed read's first retry waits 1 to 1.5 seconds, a redial 1 to 1.5
  seconds up to 30 to 45, a busy call's retries 0.25 to 0.375 seconds, then 0.5 to 0.75), so many
  players do not retry in step after a restart. See
  [Waiting is not failing](/unreal-sdk/exec/troubleshooting#waiting-is-not-failing).
- **A timeout says which side gave up.** **Timeout** now carries a reason that tells the server's
  own Time per Call limit ("... ran past its Time per Call on the server: ...") from no answer
  reaching the game within 20 seconds ("The server sent no answer in time; the connection may be
  slow or lost"). See [Outcomes](/unreal-sdk/exec/troubleshooting#outcomes).
- **A call to a switched-off or paused server comes back Paused.** The call outcome enum gains
  **Paused** as its last value: the server, or the type, is switched off or paused by its owner or
  because the app ran out of funds. Calls refused this way used to be **Denied**; they are now
  **Paused** and retryable, so a Blueprint Switch on the outcome gains a **Paused** pin and code that
  only checked Denied should handle Paused too. A read or watch of such a server keeps trying. See
  [Outcomes](/unreal-sdk/exec/troubleshooting#outcomes).
- **The Game Session tells you the app is paused.** `UCrowdyGameSession` gains **Is App Paused**,
  **Get App Paused Reason** and the event **On App Paused Changed**, so a game can show a "the world
  is paused" message instead of retrying. The realtime log line for the refusal names the code
  `AppPaused`. See [When the app is paused](/unreal-sdk/services/authentication#when-the-app-is-paused).
- **The Game Session tells you the player's access ended, and Server Objects stop.** `UCrowdyGameSession`
  gains the event **On Access Ended** (`Reason`, `BlockedUntil`) and **Has Access Ended**, **Get Access
  Ended Reason** and **Get Access Blocked Until**. Every Server Object then fails with "Your access
  ended: " and the reason, calls finish with the new outcome **Access Ended** (not retryable), and
  nothing reconnects until the player signs in again. See
  [When the player's access ends](/unreal-sdk/services/authentication#when-the-players-access-ends).
- **A revoked, suspended or missing access is told so too.** When a sign-in or the background token
  renewal is refused with `ACCESS_REVOKED`, `ACCESS_SUSPENDED` or `ACCESS_NOT_GRANTED`, **On Access
  Ended** fires with the server's message, **Blocked Until** carries a suspension's end, and the
  renewal stops until the next sign-in, also in a game that holds no Server Object. A realtime
  reconnect refused for an invalid token now asks for a new one at once, so a restored player
  reconnects instead of failing until the game restarts. See
  [When the app refuses the player's access](/unreal-sdk/services/authentication#when-the-app-refuses-the-players-access).
- **A blocked account is told so at sign-in.** Sign-in, register, the magic link, a social sign-in and a
  restored session fail with the server's message, **On Access Ended** fires with **Blocked Until**,
  and the app token is not rotated in the background until the next sign-in. See
  [When the account is blocked](/unreal-sdk/services/authentication#when-the-account-is-blocked).
- **Ban and unban a channel or team member.** New nodes **Ban Channel Member**, **Unban Channel
  Member**, **Ban Team Member** and **Unban Team Member**, with matching C++ calls; a ban takes an
  optional reason of up to 500 characters. A banned user's join, request or add fails with the new
  error code `Banned`. See [Ban a member](/unreal-sdk/runtime/channels#ban-a-member) and
  [Ban a member](/unreal-sdk/services/teams#ban-a-member).
- **On Error shows the error on Channels, Teams, Avatars and sign-in nodes.** **On Success** and
  **On Error** share one set of pins: the result, `Error` (with its `Code`) and `Message`; the
  sign-in nodes carry `Result` and `Message`. Existing graphs keep their links. **Breaking in C++:**
  the pin delegate types are renamed (`FChannelAsyncResult`, `FTeamAsyncResult`, `FAuthAsyncResult` and
  the rest), so a handler bound with `AddDynamic` takes the added parameters. See [Channels](/unreal-sdk/runtime/channels#the-full-surface).
- **A Server Object gateway must be on the Game API's own domains.** A new Project Settings entry,
  **Allowed Exec Gateway Domains** (`AllowedExecGatewayDomains`), lists extra domains for a server
  you host yourself; a gateway outside both is refused for good. See
  [Server Object gateway domains](/unreal-sdk/reference/project-settings#server-object-gateway-domains).
- **Players who left while a Server Object was stopped are cleaned up.** Generated code keeps the
  connection counts it restored as unconfirmed; a player not heard from within two minutes of a
  restart is treated as having left. The timer name `crowdy_sessions` is now reserved. See
  [Players who left while it was stopped](/unreal-sdk/exec/access-members-and-timers#players-who-left-while-it-was-stopped).
- **A changed timer keeps its old schedule if arming fails,** and an unchanged timer keeps its clock.
  See [Timers and events](/unreal-sdk/exec/access-members-and-timers#timers-and-events).
- **The limit on running Server Objects is documented:** 16 at once (and 1 GB) for an app with no
  funds, 16,384 (and 64 GB) for a funded one. For many players, keep a record per player in one
  shared object. See [Large groups](/unreal-sdk/exec/access-members-and-timers#large-groups).
- **A voxel update with more than 1,024 bytes of state is refused when it is sent,** with the reason,
  instead of being reported queued and then dropped.
- **Records in Blueprint.** A Server Object that keeps a record per entity gains **Holds Records**,
  **Num Records**, **Watch Record** and **Stop Watching Record**, and the event **On Records
  Updated**, which names each changed record's changed variables. **Watch Record** runs after each
  change of one record and when it is removed. See
  [From Blueprint](/unreal-sdk/exec/keep-a-record-per-entity#from-blueprint).
- **Variables added in the asset** (the List form) are read and followed by the typed **Get**,
  **Get Server State** and **On Changed** nodes, and a new **Get Definition** node gives the asset a
  Server Object was made from. A widget needs no component: **Get Server Object** with the widget as
  **Owner**, or a typed node with **Find By Asset**. See
  [Without the component](/unreal-sdk/exec/from-blueprint/get-a-server-object#without-the-component).
- **Ping Server Objects.** A new latent node measures the round trip to the platform over the open
  Server Object connection (**On Success** gives **Round Trip Ms**, **On Failed** a **Reason**); it
  never opens a connection, and the SDK refuses more than 60 pings every 10 seconds, the most the
  platform answers. See [Ping the platform](/unreal-sdk/exec/from-blueprint/call-functions#ping-the-platform).
- **A Call node can give up sooner.** An advanced **Timeout** input (`TimeoutSeconds` in C++) shortens
  one call's wait; when it runs out the call fails with **Timeout**, not retryable, and the call may
  still have run on the server. See
  [Give up sooner](/unreal-sdk/exec/from-blueprint/call-functions#give-up-sooner).
- **Server Object connection timeouts are settings.** Crowdy Studio's Connection tab has **Call
  Timeout** (11 to 120 seconds, default 20) and **Open Timeout** (1 to 60 seconds, default 10) under
  Server Objects, stored in `DefaultGame.ini` and applied from the next Play. See
  [Server Object timeouts](/unreal-sdk/reference/project-settings#server-object-timeouts).
- **Server Objects send messages.** A type's definition lists messages (**Server Messages**), and its
  server code sends one with `messages::send_<name>(&payload)` to everyone listening, once the
  function that sent it succeeds. A message is an event: not kept, not replayed. **Players Can
  Listen** (on by default) chooses whether players hear it or only other Server Object types.
  The editor warns that a message reaches every player who can connect to the type, whoever may read
  its variables. See [Server messages](/unreal-sdk/exec/create-a-type#server-messages).
- **Games hear messages.** Blueprint has a typed **On Message Received** node for each message,
  and **Watch Message** and **Stop Watching Message** by name; C++ has `WatchMessage` and
  `UnwatchMessage`. A message that arrives while the object reads its values is held and announced
  once they are current, and one sent while the connection is closed is lost. See
  [Hear its messages](/unreal-sdk/exec/from-blueprint/hear-server-messages).
- **A type can listen to another type's messages.** The new **Listen To** list adds the types to the
  type's `calls`; server code starts and stops listening with `listen::<type>::<message>` and gets an
  `on_<type>_<message>` handler. A listen takes effect only when its function succeeds. See
  [Listen to a message](/unreal-sdk/exec/write-server-logic#listen-to-a-message).
- **Server Function Libraries.** A definition's new **Kind** makes a type that is only functions, like
  a Blueprint Function Library: it saves nothing between calls, has no Instance Id and is answered by
  several instances at once (a ck-exec spoke). Its **Scaling** settings, **Min Instances**, **Max
  Instances** and **Parallel Calls per Instance**, send `replicas`, `max_replicas` and `concurrency`.
  The editor hides what a library cannot have, Server Compute shows its instances and the deploy
  names a change of kind. See [Make a Server Function Library](/unreal-sdk/exec/server-function-libraries).
- **Games call a library.** Blueprint has a **Call** node under **Server Function Libraries** that
  needs no Target and no Instance Id; C++ has `UCrowdyServerObjectLibrary::CallLibraryFunction`, which
  runs its `OnDone` exactly once. See
  [Call a Server Function Library](/unreal-sdk/exec/from-blueprint/call-a-library).
- **Can Call Any Type.** A check-box on a definition that deploys `calls: ["*"]` and gives the
  server code `calls::any`, a call to any type by name; the typed helpers still come from the lists.
  See [Call any type](/unreal-sdk/exec/access-members-and-timers#call-any-type).
- **Account settings in the game.** Request Password Reset, Resend Confirmation Email, Change
  Password, Add Password, Sign Out Everywhere and Delete Account, as nodes and on
  `UCrowdyAuthentication`, with an error `Code` for the refusals worth handling. See
  [Account settings](/unreal-sdk/services/authentication#account-settings).
- **Sign-out ends the session on the server**, in the game and in Crowdy Studio, without waiting for
  the answer. See [Session persistence and sign-out](/unreal-sdk/services/authentication#session-persistence-and-sign-out).
- **The player's own access, and free access.** Get My Access reads it, also while the app refuses
  the player; Claim Free Access claims the app's free access after an `ACCESS_NOT_GRANTED` sign-in and
  finishes that sign-in. See [When the player has no access yet](/unreal-sdk/services/authentication#when-the-player-has-no-access-yet).
- **Player names.** `UCrowdyPlayers` reads one or up to 100 players' public names and renames the
  signed-in player. See [Player Names](/unreal-sdk/services/player-names).
- **Crowdy Studio's Account page** sets your own name and password and signs out everywhere. See
  [Your account](/unreal-sdk/studio/sign-in#your-account).
- **Server Compute's Overview** lists the types beside the selected one's details, with search and
  filters, and **Deploy** is always in the title row. See [Overview](/unreal-sdk/exec/deploy-with-server-compute#overview).

## 2026-10-15 (dev: the economy; ckx-sdk 0.12.1, CrowdyJS 18.13.0, CrowdyCPP 0.66.0, CrowdyPy 0.14.0, ckx-kit 0.5.0)

- **The economy, in hub state and not a ledger.** Two starters: `player`, one hub per player
  (inventory with mail for overflow, soft currencies, crafting, loot with pity, idle production,
  levels, achievements, quests with first-session tutorials), and `market` (vendors that restock,
  order books, trades between two players, with what each puts up held in their own hub). Every
  SDK's kit gains `player` and its views (`inventory`, `wallet`, `progression`, `achievements`,
  `quests`, `crafting`, `loot`, `production`) and `shops`, `market` and `trades`. Read [the
  economy and its limits](/game-kit/economy) before you put anything of value in it.
- **The refusal code `unavailable`**: a hub could not finish a change because another hub did not
  answer, and kept no receipt for it. The kits send a call with an action id again (see [the
  protocol](/game-kit/protocol#refusals-carry-a-code)).
- `ckx_sdk::kit::econ` (ckx-sdk 0.12.0) has the pieces: items, wallets, holds, references
  answered once, recipes, loot, production, vendors, an order book, levels, achievements, quests.
  0.12.1, the version the kit publishes, gives references their own bound (128 bytes); the
  market makes every reference from its own key and a counter, never from a client's action id
  (see [how it stays consistent](/game-kit/economy#how-it-stays-consistent)).
- The open [dev kit](/exec/develop-locally) carries ckx-sdk 0.12.1 and the `player` and `market`
  templates (kit 0.5.0).

## 2026-10-15 (dev: the genre starters; ckx-sdk 0.11.0, CrowdyJS 18.12.0, CrowdyCPP 0.65.0, CrowdyPy 0.13.0, ckx-kit 0.4.0)

- **Nine genre starters.** `leaderboard` (boards hubs submit to, seasons on a schedule), `deck`
  (card tables with private hands), `tactics` (grid battles in phases), `director` (waves, towers,
  a boss), `minigame` (duels of hidden throws), `instance` (a party's private run: seeded floors,
  permadeath, expiry, depth to a leaderboard), `arena` (classes and abilities in real time),
  `racing` (`race` and `ball`) and `territory` (`territory` and `zone`). Every SDK's kit gains a
  module for each: `leaderboards`, `tables`, `tactics`, `encounters`, `minigames`, `instances`,
  `arenas`, `racing` and `territory`. See [the starters](/game-kit/starters) and [genres and the
  kit](/game-kit/genres).
- **ckx-sdk 0.11.0** adds the pieces they are made of (`kit::play`, `kit::sim`, `kit::ai`, with a
  movement warden for reported positions) and `kit::args_or_default`; a debug build refuses a kit
  message body that names a header field (`v`, `epoch`, `seq`, `kind`).
- **A build may take 10 minutes** (it was 5): a build compiles its crates one after another,
  and the whole starter pack is thirteen. See [builds](/exec/builds#limits).
- The open [dev kit](/exec/develop-locally) carries ckx-sdk 0.11.0 (kit 0.4.0).

## 2026-10-15 (dev: the Game Kit on ck-exec; ckx-sdk 0.10.0, CrowdyJS 18.11.0, CrowdyCPP 0.64.0, CrowdyPy 0.12.0, ckx-kit 0.3.0)

- **The Game Kit.** `ckx_sdk::kit` (ckx-sdk 0.10.0) is the server half of a game kit whose
  client half is in every SDK: CrowdyJS's `client.kit(appId)`, CrowdyCPP's `makeKit` and
  CrowdyPy's `client.kit(app_id)` gain typed clients for the starter hubs (`world`,
  `matchmaking`, `sessions`, `npcs`), `topology` to compose, build and deploy them, and the
  conventions `spectate`, `emotes` and `shards`. See the [Game Kit](/game-kit/intro).
- **The starter hubs speak the kit protocol.** Their topics carry numbered `snapshot` and
  `delta` messages a client mirrors and resyncs, their changes take an `action_id` they answer
  once, and their refusals carry a `kit:<code>:` code. Their earlier endpoints and topics are
  unchanged. The matchmaker matches parties whole, and the areas keep players' pets. See [the
  protocol](/game-kit/protocol) and [the starters](/game-kit/starters).
- **Exec connections reconnect with jitter** in every SDK, and CrowdyCPP's `call` takes a
  per-call timeout. **A CrowdyJS fix:** a `number` of 2^32 or more in a call's arguments went
  out as a float, which a hub's integer field refuses (timestamps, player ids); it goes out as a
  64-bit integer now (CrowdyJS 18.11.0).
- The open [dev kit](/exec/develop-locally) carries ckx-sdk 0.10.0 (kit 0.3.0).

## 2026-10-14 (dev: a sanction reaches a player in a paused app, one player's share of an app's instances, Crowd Altar answers `ACCOUNT_BLOCKED`; replication server v0.40.1, Game API v2.45.0, ck-exec 0.17.0, CrowdyPy 0.11.0, Crowd Altar v1.10.2)

- **A sanction reaches a player in a paused app.** A paused app keeps its rule for players
  whose access stands: their sends are answered `APP_PAUSED` and they still receive. A player
  whose access is revoked, expired or suspended now stops receiving channel traffic there too,
  as in any other app; their sends still answer `APP_PAUSED` first (replication server
  v0.40.1).
- **A sanction lifted within seconds stays lifted.** After a suspension, revoke or block, the
  server looks again ten seconds later and ends any token minted since. If the sanction was
  lifted inside those ten seconds (unsuspended, granted again, unblocked), that second look now
  leaves the player alone; before, it ended the token they minted after being let back in
  (Game API v2.45.0).
- **One player's share of an app's ck-exec instances.** Hubs placed for one player's own calls
  (a call or subscription to a new key, or `execConnect` placing one beside them) count against
  that player, at most 64 at once. Past it their next new key is answered `Unavailable`
  naming the bound, while every other player still places. The root hub and spoke replicas
  count against nobody, and a stopped instance that holds no snapshot is forgotten after
  10 minutes (ck-exec 0.17.0). See [instances](/exec/operations#call-limits).
- **Crowd Altar's sign-in answers `ACCOUNT_BLOCKED`** for a blocked account, with
  `extensions.blockedUntil` for a timed block: the refusal ck-api gives (Crowd Altar v1.10.2).
  It answered `FORBIDDEN` before.
- **CrowdyPy 0.11.0** catches up with CrowdyCPP 0.63.0: `client.channels.ban` / `unban` and
  `client.teams.ban` / `unban`; `account_blocked_of` and `group_member_banned_of` read the
  refusals; a ck-exec connection closed `4403` is final, and `on_access_ended` hears why.

## 2026-10-13 (dev: suspending, revoking or blocking a player cuts every access path, and channel and team bans; replication server v0.39.0, Game API v2.44.1, ck-exec 0.16.0, CrowdyJS 18.10.0, CrowdyCPP 0.63.0)

- **A suspension or a revoke now cuts everything the player does in the app.** Before, it
  ended their gameplay tokens and refused signing in, but an open ck-exec connection stayed
  open, a channel kept delivering to and from them, their mods kept running, and some calls
  into the app still answered. Now their realtime connection is dropped and channel messages
  stop in both directions (a channel send that still reaches a realtime server is refused with
  `UNAUTHORIZED`; a ranged one used to answer `INVALID_APP_ID`), their ck-exec connections close
  with code `4403`, their mods in the
  app stop, and their other calls into the app (purchases, model calls, joining a channel or
  team, your server code's `players.features` and `players.check_permission`) are refused with
  `ACCESS_REVOKED` or `ACCESS_SUSPENDED`. Their wallet, receipts and own input logs stay
  readable, and a member of your organization keeps their developer access. A grant that
  expires is cut the same way within a minute, and can be bought or granted again. See
  [revoking, suspending and banning](/management-api/game-setup#revoking-suspending-and-banning).
- **Channel and team bans.** `banChannelMember` / `unbanChannelMember` and `banTeamMember` /
  `unbanTeamMember`, with the group's `manage_members` permission. A banned user is removed,
  stops receiving the channel, and joining, requesting to join and being added are refused
  with [`GROUP_MEMBER_BANNED`](/overview/error-codes) until the ban is lifted. Leaving or
  being removed does not lift it.
- **Account blocks.** Crowded Kingdoms can block an account on the whole platform. Its
  requests, and signing in (after the password check), are refused with
  [`ACCOUNT_BLOCKED`](/overview/error-codes) on every app; `extensions.blockedUntil` says when a
  timed block lapses. Crowd Altar refuses its sign-in too, with `FORBIDDEN` and a message that
  names the block. Show it; retrying will not help.
- **ck-exec 0.16.0.** A host closes a connection with code `4403` and the reason when what it
  rests on ends: the player's access, their session (signing out, everywhere too, or
  withdrawing the app's authorization), the account, or a developer's place in the
  organization. For 90 seconds it refuses the connect tokens that cut covers if they were
  minted before it (`HTTP 401`, "access ended"). See
  [when the gateway refuses](/exec/connect-from-a-game#when-the-gateway-refuses).
- **CrowdyJS 18.10.0 and CrowdyCPP 0.63.0.** `ban` and `unban` on channels and teams;
  `accountBlockedOf` and `groupMemberBannedOf`; an `ExecConnection` closed with `4403`
  (`EXEC_CLOSE_ACCESS_ENDED`, `kExecCloseAccessEnded`) does not reconnect, fails its pending
  calls `Denied`, and `onAccessEnded` hears the reason. Older SDKs treat the close as a lost
  connection, and their reconnect is refused. CrowdyPy picks it up when it vendors CrowdyCPP
  0.63.0.
- **Hub voxel writes no longer wait for the list of realtime servers.** A hub's
  `world.set_voxels` paid about 430 ms whenever it wrote more than two seconds after its last
  write, while the Game API read the list of realtime servers it announces writes to. The list
  is now refreshed in the background: on dev a hub's 16-voxel write takes about 15 ms (p50 14 ms
  in `or` and 19 ms in `va`, against 435 and 437 before).
- **`rollbackVoxelUpdates` respects a closed wilderness.** When the app's wilderness is closed,
  an applied rollback that would write any chunk of closed, unclaimed wilderness is refused
  (403) before it writes anything. A dry run is unchanged.
- **Build limits.** Each step of an `execBuild` may use 120 CPU-seconds per process, and cargo
  runs two jobs at a time. The largest crate we know of builds in about 20. A step killed at
  the limit fails the build with a message that says so.

## 2026-10-13 (rate card: the legacy automation and compile rows are gone)

- **Four rows that only the legacy engines fed are off the rate card.** On the developer
  card, `automation_compute_units`, the automations' share of the pooled CPU allowance; on
  the player card, `player_automation_units`, `player_wasm_compile_count` and
  `player_wasm_compile_cpu_ms`. Automations and server-side player compiles went with the
  [legacy engines](#2026-09-28-dev-the-legacy-engines-removed), and no usage has been
  recorded against these rows since, so no bill changes.
- **The pools are what they already were in practice.** The 20 CPU-hours a month each app
  gets are pooled across GraphQL resolvers and your app's ck-exec code, and a player's
  monthly trial is spent by mod compute (`player_wasm_compute_units`). The four names
  disappear from `billingRateCard` and from new statements, and `setBillingRate` refuses
  them, as it refuses the dimensions retired before. `appPlayerUsage` keeps
  `automationUnits` and `compileCount` so the API shape does not change; both stay 0. See
  [the shared environment](/management-api/shared-environment#free-tier) and
  [player billing](/management-api/player-billing#the-free-trial).

## 2026-10-13 (CrowdyCPP 0.62.0, CrowdyPy 0.10.0: the input log says what it lost)

Both SDKs catch up with CrowdyJS 18.9.0, and both need the Game API release after v2.40.2,
because every sessions read selects `missingRecords`.

- **CrowdyCPP 0.62.0.** Sessions carry `missingRecords`. `graphql::inputLogReadRetryable(errors)`
  says when a read is worth repeating with the same cursor, and `graphql::inputLogFundsNeededOf`
  reads `requiredMicrousd` / `spendableMicrousd` from `INPUT_LOG_FUNDS_NEEDED`. A new
  `graphql::CancelToken` cancels a request from any thread: each input-log read has an overload
  taking one, and `GraphQLClient` takes it through `RequestOptions`. A cancelled request ends as
  `CrowdyCancelledError` / `GraphQLErrorKind::Cancelled`; the client's timeout still applies. A
  `switch` over `GraphQLErrorKind` or `Errc` needs the new `Cancelled` case. See
  [compatibility](/crowdycpp/compatibility).
- **CrowdyPy 0.10.0.** Sessions carry `missingRecords`, and the docstrings carry the new end
  reasons and the retry rules. Cancelling a read's task closes its request. It vendors
  CrowdyCPP 0.62.0. See [compatibility](/crowdypy/compatibility).

## 2026-10-13 (rate card: rows written by compute modules are no longer priced)

- **Writes by compute modules are charged by the byte only.** The rate card's
  `wasm_db_rows_written` row (40¢ per million rows, no allowance) is gone from every
  environment; writes go on being charged as `wasm_write_bytes`, 25¢ per decimal GB above
  the 1 GB each app gets a month. Nothing changes in the API or the SDKs: the dimension
  disappears from `billingRateCard` and from new hourly statements, and `setBillingRate`
  refuses the name, as it refuses the counts retired on 2026-09-06. The
  [Free Tier and Billing Basis](https://crowdedkingdoms.com/billing-basis.html) and the
  [Pricing page](https://crowdedkingdoms.com/pricing.html) say so. See
  [the shared environment](/management-api/shared-environment#free-tier).

## 2026-10-12 (Unreal SDK v2.19.0: Game Models removed; crowds with Mass, records per entity, the terms and age prompt)

The release after Server Objects removes the SDK's Game Model API, which is breaking for every
project that still uses it. The release vendors CrowdyCPP 0.57.0 on every tier. Per-item detail:
[What's Changed](/unreal-sdk/guides/whats-changed#2026-10-12-sdk-v2190).

- **Signing in asks the player to agree to the terms and confirm their age.** For the Game API's
  terms and age gate, a refused sign-in, restore or token refresh is held, and a prompt in the
  Crowded Kingdoms colors opens over the game; **Accept** records the agreement and the sign-in
  completes. A game can turn the prompt off and draw its own. Crowdy Studio shows the same prompt.
  The SDK vendors CrowdyCPP 0.57.0. See
  [Let the player agree to the terms](/unreal-sdk/services/authentication#let-the-player-agree-to-the-terms).

- **CrowdyMass is part of the Unreal SDK.** There is no separate plugin to enable: a map opts in by
  setting its profile's **Backend Class** to **Crowdy Mass Rendering Backend**, and the actor pool
  stays the default. Module names are unchanged, the shipped assets live under `/CrowdySDK/Mass/`,
  and the CrowdyMass entry comes out of your `.uproject` and any `.uplugin` of your own that names
  it, or a C++ build stops naming that file. A class whose anim set names a **Bank**
  animates with nothing else authored, and its rows stand where its mesh stands, even when the
  mesh is nested under other components. The SDK turns off the engine's animation pass for you,
  so no `Config/DefaultMass.ini` is needed; that holds in every project with the SDK, so a skinned
  Mass crowd of your own that stands still gets no animation updates. A Blueprint **Receive Crowdy Event on Entity** node
  no longer stops a row playing its declared action. C++ gains the typed
  `CROWDY_MASS_SEND_EVENT` and `GetServerValueAs`. A map that does not use the Mass backend now
  pays almost nothing for it, and your own world subsystems should gate themselves with
  `ShouldCreateSubsystem`. See
  [Draw a crowd with Mass](/unreal-sdk/mass/draw-a-crowd-with-mass).
- **The Unreal SDK's Game Model API is removed.** Containers and attributes, model functions,
  Crowdy Effects and the Apply Effect nodes, sessions, automations, pre-seeding, the Game Kit and
  `UCrowdyGameModelSubsystem` are gone, along with the **Server Owned** replication choice,
  CrowdyMass's Game Model values and Crowdy Studio's Game Model page. Studio gains an **Access**
  page for features and tier-feature grants, which now read and change correctly (the old page
  sent them with the wrong credential). Some C++ API changes break a build
  (`ICrowdyEntitySubscriber::ApplyModelChanges`, the sub-participant functions,
  `FCrowdyModelIdentity`). Channels no longer drop payloads starting `cmc:`, `csg:` or `gms|`.
  Open and compile your project on the Server Objects release first to list every use, search
  your C++ for `CrowdyModel`, and do a clean cook after upgrading. See
  [Move from Game Models](/unreal-sdk/exec/move-from-game-models).
- **A Server Object function can require a feature.** **Required Feature** names a feature key the
  caller's access tier must grant; other players are refused. See
  [Required Feature](/unreal-sdk/exec/access-members-and-timers#required-feature).
- **Server Object timers can run on a schedule.** **On Schedule** takes a cron expression and a
  UTC offset; the generated code re-arms each run before your function is called. See
  [Access, members and timers](/unreal-sdk/exec/access-members-and-timers#timers-and-events).
- **A changed timer reaches running Server Objects.** After a deploy that changes a timer's
  **Runs**, a pending timer is armed again under the new Runs and a new automatic timer starts;
  generate again, and the first deploy of the new code re-arms nothing. See
  [Access, members and timers](/unreal-sdk/exec/access-members-and-timers#timers-and-events).
- **Fixes:** a Player's Team Server Object component asks for the player's teams again every 5
  seconds while it waits; a Type Name change offers the crate Generate wrote last when two name
  one definition; a Server Object waiting to connect gives the connection's error as its reason,
  and one type that cannot be placed no longer holds up the others; seamless travel pauses the
  grace period; Deploy refuses two types that share a Logic File.
- **Server code the SDK did not generate is left alone.** Generate Server Code refuses, and
  **Remove from project...** keeps, a `Server/<Type Name>/` folder holding a crate you wrote
  yourself; Deploy names the live types it takes offline right after its first sentence, and
  Deploy starter pack names every type the live version runs. See
  [Deploy](/unreal-sdk/exec/deploy-with-server-compute#deploy).
- **A Server Object can keep a record per entity.** For a crowd: the same variables kept once for
  each entity in one Server Object per area, match or team, each variable visible to everyone, to
  the entity's owner, to its team, or to nobody. The component has a This Actor's Area mode, and
  crowd rows read the values. See
  [Keep a record per entity](/unreal-sdk/exec/keep-a-record-per-entity).
- **A Server Object type can read world data.** **Reads World Data** lets its server code ask which
  actors are near a chunk; deploying asks for the `world.read` permission. See
  [Reads World Data](/unreal-sdk/exec/access-members-and-timers#platform-data).

## 2026-10-12 (dev, latest: input logging reports what it lost, ends every session and says when to retry; replication server v0.38.1, Game API v2.41.0, CrowdyJS 18.9.0)

Input logging fixes and one new requirement. See [Input logging](/replication-api/input-logging).

- **Turning replay logging on needs funds for what it will keep.** `updateApp` refuses
  `replayLoggingEnabled: true` with `INPUT_LOG_FUNDS_NEEDED` unless the organization's wallet can
  spend at least the projected cost of keeping one retention period of the app's recent traffic
  (`extensions.requiredMicrousd` and `spendableMicrousd` say how much), or the organization is
  exempt from billing. Recordings already kept go on being billed after logging is turned off,
  until they age out.
- **Every recorded session gets an end.** Turning replay logging off while a session is open ends
  it as `logging_off`; a replication server that stops (a deploy) ends its open sessions as
  `shutdown`, and the client reconnects to another server, where the same session continues and
  its end is replaced. Recording that pauses because the app's logging setting could not be
  confirmed ends its sessions as `paused`, which the player does not see. A session whose end was
  not recorded is closed as `unrecorded` at its last input, once an hour has passed without one.
  A session that records again after it ended reopens.
- **A session says how many of its inputs were lost.** `InputLogSession.missingRecords` counts the
  inputs the replication server accepted that never reached the log. Recording is best-effort:
  an overloaded server or a broker outage leaves a gap, and this is how it shows. A lost end of
  a recording cannot be counted; its session closes as `unrecorded`.
- **Reads say when to retry.** `inputLogMessages` answers `INPUT_LOG_TEMPORARILY_UNAVAILABLE`
  when the log cannot be read right now, where it used to answer `INPUT_LOG_UNAVAILABLE` or an
  empty page. Each server runs one read per user, and two per app and per organization, at a
  time: a read over that share waits for an earlier one within its few-second deadline, and
  answers `INPUT_LOG_RATE_LIMITED` if the wait runs out. Both carry `extensions.retryable`: retry
  with the same cursor, a bounded number of times. A read whose HTTP request is closed stops and
  frees its share at once (CrowdyJS 18.9.0: the `signal` option of `inputLog.messages`), and ends
  as `INPUT_LOG_READ_ABORTED`, a client error nobody receives. An operation may select
  `inputLogMessages` only once.
- **A cursor belongs to its session.** `inputLogMessages` refuses a cursor from another session
  with `BAD_USER_INPUT`, as it refuses a malformed one.
- **Offset cursors are bounded.** A connection cursor that points past 10,000,000 rows is
  `BAD_USER_INPUT`; `first: 0` returns one edge. `walletTransactions` clamps `limit` to 1 to 200
  and `offset` to 0 to 9,999,999.
- **`appUsageSummary` and `orgUsageSummary` report each total once.** An app with both
  replication and GraphQL usage in the window had its replication bytes multiplied by its number
  of GraphQL usage rows, and the other way round, and an organization's summary counted only its
  own apps from the derived tables. Crowdy Studio's usage figures were affected too. Charges were
  never affected.
- **CrowdyJS 18.9.0** selects `missingRecords` and documents the above, so it needs this Game
  API. CrowdyCPP and CrowdyPy follow it.

## 2026-10-10 (dev, later: faster hub voxel writes, mods hear every Game API voxel write, builds report their SDK; Game API v2.40.2, CrowdyJS 18.8.0, CrowdyCPP 0.61.0, CrowdyPy 0.9.0)

- **Hub voxel writes are faster.** `world.set_voxels` writes its batch in one statement and
  sends it to nearby players once, instead of one write and one send per voxel. On dev a
  16-voxel batch used to outlast ckx-sdk's 2-second node call deadline: the write landed and the
  hub got `DeadlineExceeded`. The batch is still all or none, and a voxel listed twice keeps
  the later write and reaches players once. See
  [World and platform data](/exec/world-and-platform-data).
- **Mods hear every Game API voxel write.** A mod's `on_world` `voxels` events now come from
  `world.set_voxels` (the app's hubs and mods, the mod's own included), `updateChunk` and an
  applied rollback, as well as `updateVoxel`; before, only `updateVoxel` produced them. A
  player's realtime voxel edit still produces none. See [Mods](/exec/mods).
- **Builds report their SDK.** `ExecBuild.sdkVersion` (from `execBuildStatus`,
  `execModBuildStatus` and the build mutations) is the `ckx-sdk` version a build compiled
  against, or `crowdy-client-sdk`'s for a CLIENT half, and the build log's first line names the
  toolchain. The platform compiles every crate against its own copy of the SDK, whatever version
  the crate names. CrowdyJS 18.8.0, CrowdyCPP 0.61.0 and CrowdyPy 0.9.0 return it, and need
  Game API v2.40.2: an older API refuses their build calls. See [Builds](/exec/builds#building).

## 2026-10-10 (dev: the open mod dev kit; ckx-sdk 0.9.0 on crates.io, with native tests)

Additive. Modules are unchanged (guest ABI 5).

- **Develop hubs, spokes and mods on your machine.** The open dev kit, `ckx-kit`
  (`@crowdedkingdoms/ckx-kit` on npm; MIT or Apache-2.0,
  [github.com/CrowdedKingdoms/ckx-kit](https://github.com/CrowdedKingdoms/ckx-kit)), starts a
  crate from the templates and starter packs, runs the platform's source checks, builds with the
  Rust release, release profile and dependency versions the platform pins, checks the module and
  the mod limits, and meters a mod's CLIENT half, printing the capability summary and hash the
  platform's build reports. A crate that passes there builds on the platform. See [develop on
  your machine](/exec/develop-locally).
- **`ckx-sdk` and `crowdy-client-sdk` are on crates.io**, under MIT or Apache-2.0.
- **`ckx-sdk` 0.9.0 tests nodes natively.** `ckx_sdk::testing` runs a hub, a spoke or a mod under
  `cargo test` against a fake of the platform: calls, timers on a clock the test moves, topics,
  presence, sessions, a mod's world events, snapshots and restarts, each call held to the
  platform's bounds. A mod's `FakeGrid` answers it as the node API does, refusals included.
  `ckx_sdk::limits` states the platform's bounds. See [test](/exec/develop-locally#test).

## 2026-10-10 (dev: free hub tier, pause signals, app-defined voxels, channel voice, hub grid and access APIs; replication server v0.37.0, Game API v2.40.1, ck-exec 0.15.0, CrowdyJS 18.7.0, CrowdyCPP 0.60.0, CrowdyPy 0.8.0)

Additive, apart from three behaviour changes called out below. From the asks of a studio
building a Minecraft integration.

- **Hubs run free for a small game.** The monthly quota now includes **1 GB of
  compute-module writes** per app (what hubs write when they save), and a save identical to the
  last one is neither stored nor billed. An app whose organization cannot be charged may run 16
  hub instances reserving 1 GB per datacenter; a funded one 16,384 and 64 GB. `execAppStatus`
  reports the limits and current use. See [free tier](/management-api/shared-environment#free-tier).
- **A paused app says so.** `mintAppToken`, `refreshAppToken` and `exchangePortalCode` still mint
  and report `runtimeGate { status reason }`; `gameClientBootstrap` reports it instead of failing,
  with `wildernessWritesOpen`; the realtime proxy refuses with `APP_PAUSED`; replication answers a
  paused app's sends with error code **33 (`APP_PAUSED`)** instead of silence, and serves the
  session again once the app is active. A paused hub's refusal names the cause. See
  [what "access denied" means](/management-api/shared-environment#what-access-denied-means).
- **Voxel positions and types are yours to define** within signed 16 bits on every write path;
  nothing checks 0-15 or 0-255 any more. One 1 KiB cap on a voxel's state, replication included.
  A chunk read applies up to 65,536 recorded edits (`voxelStatesTruncated` past that); a rollback
  is stamped with its own time, so readers of edits since their last sync see it; a chunk's state
  is capped at 64 KiB. **Behaviour change:** an accepted voxel edit is always delivered back to its
  sender, once. See [voxel positions and types](/application-api/grids-and-permissions#voxel-positions-and-types-are-yours-to-define).
- **Typed refusals.** `ACTOR_EXISTS` (with `ownedByCaller`) for a uuid the app already has;
  `ACCESS_REVOKED`, `ACCESS_SUSPENDED` (with `suspendedUntil`) and `ACCESS_NOT_GRANTED` from the
  mint paths, none of which tell the player to buy anything. See [error codes](/overview/error-codes).
- **Other players' accounts are private.** **Behaviour change:** `user(id)` returns private fields
  only to the player themselves; game clients use `playerProfile` / `playerProfiles` for names.
- **Voice on a channel.** `sendChannelAudio` and `ChannelAudioNotification` (opcodes 35 and 36), a
  channel `send_voice` right and `membersCanSpeak`. See [voice on a channel](/application-api/channels#voice-on-a-channel).
- **Hub code manages grids and access** (ck-exec 0.15.0, ckx-sdk 0.8.0): `grids.write`
  (create and delete its own grids, give groups keys, open grids), `access.read` / `access.write`
  (grant, revoke, suspend players), `world.set_chunk_state`, voxel authors, the grid owner and the
  wilderness setting; an app's own hub writes skip the wilderness rule. `execRestartType` moves a
  type's running instances to the active version. Players can be suspended until a time
  (`suspendAppAccess`), tier keys re-applied (`resyncTierGridPermissions`), and claims can grant
  keys (`claimOwnerKeys`). Permission changes reach every Game API server at once. See
  [world and platform data](/exec/world-and-platform-data). **Behaviour change** for module
  authors: ckx-sdk 0.8.0 makes `Player.disambiguation` optional and voxel types `i16`.
- **Idle players on different servers meet.** A heartbeat that reached a server ahead of the
  first update kept two idle players on different servers apart; they now see each other at the
  first full update (3 s with the SDK defaults). No client cadence is required.
- **CrowdyJS 18.7.0 / CrowdyCPP 0.60.0 / CrowdyPy 0.8.0**: optional voice payload helpers (a
  10-byte header, a packetizer, a jitter buffer; CrowdyCPP optionally wraps libopus), channel
  audio, opcode 140 delivered to the app, chunk stores that keep wide edits, CrowdyCPP's
  `onVoxel`, and wrappers for everything above. They need Game API v2.40 or later.

## 2026-10-09 (dev: input logging; replication server v0.36.1, Game API v2.39.0, CrowdyJS 18.6.0, CrowdyCPP 0.59.0, CrowdyPy 0.7.0)

Additive. Nothing records until an app turns it on.

- **An app can record its players' inputs.** With replay logging on
  (`App.replayLoggingEnabled`, set with `updateApp` by `manage_apps`, or in Crowdy Studio's
  app settings), every client message the replication servers accept for the app is recorded
  with its arrival time, player and session. `inputLogSessions` lists the recorded sessions
  and `inputLogMessages` reads one session's inputs, each as the client sent it without its
  authentication tail. A player reads their own; `manage_apps` reads every session. Inputs are
  kept for the published retention (7 days). See [Input logging](/replication-api/input-logging).
- **Stored input logs are a new rate-card line**, `input_log_storage_byte_hours`, priced per
  GB-month with no free allowance. Turning logging on is refused with `INPUT_LOG_FUNDS_NEEDED`
  unless the organization's wallet has a spendable balance. See
  [Shared environment](/management-api/shared-environment).
- **CrowdyJS 18.6.0**: `client.inputLog.sessions` / `messages`; every app read selects
  `replayLoggingEnabled`.
- **CrowdyCPP 0.59.0**: `client.inputLog().sessions` / `messages`, each with an `Async` twin.
  Parity is pinned to CrowdyJS 18.6.0.
- **CrowdyPy 0.7.0**: `client.input_log.sessions` / `messages`.

## 2026-10-09 (dev: channel messages limited by distance; replication server v0.35.0, Game API v2.38.0, CrowdyJS 18.5.0, CrowdyCPP 0.58.0, CrowdyPy 0.6.0)

Additive; receivers change nothing.

- **A channel message can reach only the members near an origin chunk.** The new
  `sendRangedChannelMessage` mutation and the `CHANNEL_MESSAGE_RANGED_REQUEST` UDP message
  (type 32) take an origin chunk and a `maxDistance` in chunks. A member receives the
  message when one of its live actors is within that straight-line (Euclidean) distance of
  the origin, boundary included, so 5 reaches a member 3 chunks east and 4 north but not one
  4 east and 4 north. Any distance up to 2147483647 is accepted. Members receive the ordinary
  `ChannelMessageNotification`, the send right is `sendChannelMessage`'s, the sender gets no
  echo, and a member with no live actor receives nothing. A replication server older than
  v0.35.0 drops the request. See
  [Limit delivery by distance](/application-api/channels#limit-delivery-by-distance) and the
  [wire format](/replication-api/wire-formats#channel_message_ranged_request-client--server).
- **Channel publishes are rate-limited like every other client message** (replication server
  v0.35.0). A `CHANNEL_MESSAGE_REQUEST` now counts against the session's message rate, and
  one over it is dropped; once the session's token has expired it is answered
  `TOKEN_EXPIRED`. Spatial sends already behaved this way.
- **CrowdyJS 18.5.0**: `client.udp.sendRangedChannelMessage`, `serializeRangedChannelMessage`
  and `CHANNEL_RANGED_MAX_DISTANCE`.
- **CrowdyCPP 0.58.0**: `Connection::sendRangedChannelMessage` and
  `wire::encodeRangedChannelMessage`. Parity is pinned to CrowdyJS 18.5.0.
- **CrowdyPy 0.6.0**: `client.udp.send_ranged_channel_message` and
  `crowdypy.wire.encode_ranged_channel_message`, plus CrowdyJS 18.4.0's terms and age gate:
  `auth.record_player_consents`, `auth.player_legal_acceptance`, `register`'s
  `accept_legal` and `attest_age_of_majority`, and `is_legal_acceptance_required_error`.

## 2026-10-07 (Unreal SDK v2.18.0: Server Objects; Game Models deprecated)

Server Objects are additive; the Game Model deprecation below is not, and
affects every project that uses Game Models. The release vendors CrowdyCPP 0.56.0 on every tier.
Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-07-sdk-v2180).

- **The Unreal SDK's Game Model API is deprecated and does nothing; a later release removes it.**
  Every call fails at once with `GAME_MODEL_DEPRECATED`, C++ warns at each use, each Blueprint that
  uses Game Models gets one compiler warning listing them, and Crowdy Studio's Game Model page and
  CrowdyMass's Game Model values stop working. Server Objects replace it.
  See [Move from Game Models](/unreal-sdk/exec/move-from-game-models).
- **Server Objects bring ck-exec to the Unreal SDK, from C++.** A data asset describes a type of
  server-owned state (the struct the server keeps, the fields players may watch, the functions they
  may call); the game acquires a shared Server Object by type and Instance Id, is told each time its
  watched values change, and calls its Server Functions, with a busy server retried for it.
  Blueprint use is in a later entry below. See
  [Server Logic](/unreal-sdk/exec/overview).
- **Generate Server Code writes a Server Object type's server code from its definition asset.**
  Right-click the asset in the Content Browser: the editor writes a Rust crate under
  `Server/<Type Name>/` in the project, regenerates the glue that keeps watched values, Owner Only
  and Who Can Call in step with the definition, and leaves you one file, `logic.rs`, for what
  each Server Function does. It warns before a regeneration drops a field or enum value. The
  asset's editor also has a **Server Code** tab: an external-editor button and an editor for the
  code with Save and Revert, and a **Generate** button in its toolbar. **Code Source** lets you choose **My own file**, a
  `.rs` file of your own, instead of the generated `logic.rs`; Generate Server Code then never
  creates or overwrites it, and Server Compute sends it as the type's `logic.rs`.
  See [Write its server logic](/unreal-sdk/exec/write-server-logic).
- **Server Compute builds and deploys a project's server code, and shows how it runs.** Open
  Crowdy Studio and choose **Server Compute** in its navigation; it uses Studio's sign-in and the
  app set there. **Deploy** sends every Server Object type in the project to ck-exec's build and
  deploys the result as the app's active server code, with the build output shown on the page.
  Its tabs list the versions (with **Make active** to go back to an earlier one), switch one type
  or the whole app off and on, read the logs, including one call's lines, and show how the calls
  to each Server Function went. The same operations run from the command line for CI with
  `UnrealEditor-Cmd <project> -run=CrowdyServerCompute -op=deploy -yes`; `deploy`, `starters`,
  `activate`, `disable` and `enable` refuse without `-yes` and send nothing. See
  [Server Compute](/unreal-sdk/exec/deploy-with-server-compute).
- **The Server Object definition asset has its own editor, and Server Compute tracks what changed.**
  Double-clicking the asset opens an editor like the Material or Blueprint editors: a toolbar with
  **Generate**, **Deploy** and a status readout, a **Server Code** tab with line numbers and Rust
  colouring, and a **Details** tab with the settings, the watched values ticked from State's fields
  and the Type Name suggested and checked as you type. Some settings read differently, for example **Who
  Can Read** and **Players See**. **Open Server Compute** in the Deploy dropdown opens Crowdy Studio on
  that page. **Who Can Call** (Players or Server only) replaces Player Callable: a Server only
  function refuses a player's call. Each deploy now records what it sent beside the type's crate,
  in `revisions.json`, so the Server Compute page can tell you, per type, that it has **No
  changes**, has **Changed**, is **New** or is a **Removed** type still live, and offers **Deploy**
  only when something changed. The asset lists the type's earlier deployed code to view, compare
  or restore, a type can be removed from the project from its menu, and a **Settings** tab sets how
  many revisions are kept. `-op=changes` reports the same comparison for CI. Commit
  `revisions.json` with the crate. See [Create a Server Object type](/unreal-sdk/exec/create-a-type)
  and [Server Compute](/unreal-sdk/exec/deploy-with-server-compute).
- **A Server Object's State, params and reply can be Lists instead of structs.** Set **State As**,
  **Sends As** or **Replies As** to **List** and add named values right in the asset, each with a
  type and a starting value, with no struct to write. A List travels exactly like a struct with the
  same fields, and the generated server code gives it the name a struct would have
  (`VillageBeaconState`, `FeedBeaconParams`, `FeedBeaconReply`), so `logic.rs` does not change.
  From C++, `MakeParams` and a `Call` overload send a List, `CrowdyExec::ToList` reads a List reply
  and `GetStateList` a List State, all by name. Existing definitions stay Struct. See
  [Create a Server Object type](/unreal-sdk/exec/create-a-type#variables-inputs-and-outputs-or-a-struct).
- **Each Server Functions entry labels its header row** with **Function** before the name and
  **Who can call** before the Players / Server only choice, each with a tooltip saying what it does.
- **The Server Object asset editor now works like the Blueprint editor.** A **Server Object** panel,
  where My Blueprint is, lists the type's **Variables** (each with its type pill and an eye for
  **Visible to Players**) and **Functions** (each with its pins, such as `(Oil) -> Oil`), and
  **Details** follows the selection. Labels use Blueprint's words: **Readable By** (was Who Can
  Read), **Callable By** (was Who Can Call; **Players** or **Server Only**), **Visible to Players**
  (was Players See), **Inputs** and **Outputs** (were Sends and Replies), each with a **Use Struct**
  check-box in place of State As, Sends As and Replies As, and Lists are now variables, inputs or
  outputs added in the asset. The wire, saved data and C++ calls are unchanged. See
  [Create a Server Object type](/unreal-sdk/exec/create-a-type#the-asset-editor).
- **Server Objects work from Blueprint.** A **Crowdy Server Object** component holds a Server Object
  for its actor from Begin Play to End Play: pick the definition and an **Instance Mode**, **Instance
  Id** (actors with the same id share one), **Signed-In Player** (the player's own, for Owner Only
  types) or **This Actor** (a placed actor's place in the level), and it raises **On Variables
  Changed** and **On Status Changed**. The **Server Objects** nodes cover the rest: **Get Server
  Object**, **Release Server Object**, **Get Player Instance Id**, **Call Server Function** (with
  **On Success** and **On Failed**, exactly one of which runs), **Make Inputs**, **Set Server Value**
  and **Get Server Value** (by name), and on the object **Get Status**, **Get Failure Reason**, **Get
  Instance Id**, **Get Variables**, **Watch Variables** and **Stop Watching Variables**. Typed nodes
  with typed pins follow in a later entry below. See
  [Get a Server Object, from Blueprint](/unreal-sdk/exec/from-blueprint/get-a-server-object).
- **Server Objects get members, access rules, timers and Can Call.** In the asset, **Readable By**
  gains **Members** and **Callable By** gains **Members** and **Leader**; each function can have a
  **Cooldown** (seconds, per player) and each number input a **Value Range**. **Members From** is
  **None**, **This Object** (Join, Leave, Add Member, Remove Member, Make Leader and Set Open For
  Joining, a leader, **Max Members**, and **Open For Joining**) or **Crowdy Team**. **Timers**
  (**Every** or **After**, each a function in `logic.rs`) and the **On Player Joined** and **On Player
  Left** events run on the server, and **Can Call** lets one type call another with typed calls. A
  refusal by one of these rules reaches the caller as **Denied**, and a cooldown as **Denied** and
  retryable. The component gains the **Player's Team** and **From Server Value** modes, and the
  object the nodes **Get Members**, **Get Member Count**, **Get Leader**, **Is Open For Joining**,
  **Is Member** and **Is Leader**. Generate and deploy a type again to use them. See
  [Access, members and timers](/unreal-sdk/exec/access-members-and-timers) and
  [Guild halls and arena lobbies](/unreal-sdk/exec/examples/guild-halls-and-arenas).
- **Typed Blueprint nodes, find by asset and Only One Instance.** In any Blueprint graph, a variable's name now offers `Get <Variable> (<Asset>)` and `On <Variable> Changed (<Asset>)`, a function's name `Call <Function> (<Asset>)`, and each asset `Get Server State (<Asset>)`, all under **Server Objects**, with a real pin for every value: Boolean to Map, enums, vectors, colors, dates, tags, soft references and your own structs (**Split Struct Pin**). `On <Variable> Changed` is bound once from Begin Play, runs at once with the current value and after every change of that variable, and needs no unbinding. `Call <Function>` has typed inputs and outputs, with **On Success** and **On Failed**. The object comes from **Target** (**Self** by default) or from **Find By Asset**: **Instance Id**, **Signed-In Player** or **Player's Team**. A new **Only One Instance** setting gives a type one shared instance for every player, which needs no Instance at all. Only variables ticked **Visible to Players** are offered, and a value that does not fit its pin is refused, not cut: a **Call** sends nothing and runs **On Failed** naming the input. **Get** has an advanced **Has Value** pin, false until the server has sent the values. A name that clashes with a node's own pin (such as `Team Id` or `On Success`) gets no node, and the compile says to rename it. The untyped nodes stay for dynamic cases. **Behavior change:** the names in **On Variables Changed** and **Watch Variables** are now the ones **Get Server Value** finds, also for variables renamed with **Server Names**. A new walkthrough, [Tip jar: your first Server Object](/unreal-sdk/exec/examples/tip-jar), builds a tip jar with only the editor. See [Get a Server Object, from Blueprint](/unreal-sdk/exec/from-blueprint/get-a-server-object).
- **A shared boss, end to end, and a trace for Server Objects.** A new example page,
  [Shared boss fight](/unreal-sdk/exec/examples/shared-boss), builds one boss that every player hits, with
  its health on the server, a per-player cooldown, a 1 to 25 damage range, hits refused while it is
  defeated and a Respawn timer that brings it back, then plays it with two players and switches the
  type off and on from Server Compute. The new console variable `crowdy.exec.trace` (off by default,
  log category `LogCrowdyExec`) prints each Server Object's status changes, the reads and pushes it
  applied with their epoch, sequence number and changed variable names, why it read again, its
  subscribes, each call sent and answered with its time, and connection closes and redials. It prints
  no values and no tokens. See [Seeing what a Server Object is doing](/unreal-sdk/exec/troubleshooting#seeing-what-a-server-object-is-doing).
- **A timer that cannot start refuses the call.** If the platform refuses a timer a Server Function starts, the call fails as `ServerError` ("the change was not kept: timer Respawn could not start: ..."), nothing it changed is kept or published, and timers it already started in that call are cancelled. See [Timers and events](/unreal-sdk/exec/access-members-and-timers#timers-and-events).
- **Renames ask, every value is checked.** Renaming a variable, input or output added in the asset now asks at Generate whether to keep the old name on the server, so saved values carry over; a new Type Name offers to move the old server code folder; the generated code checks every value an Unreal client would refuse, including a state loaded from an older save (`unreadable`); each function keeps its own default values; and a function name can no longer reach the server in the wrong letter case in a packaged game. Generate and deploy your types again. See [After you change the definition](/unreal-sdk/exec/write-server-logic#after-you-change-the-definition).
- **Type Settings, CSO_ names, tidier nodes.** The Server Object panel opens on a pinned **Type Settings** row, with a matching toolbar button, for the type's own settings. New assets come from **Add > Crowdy > Server Object** and are named `CSO_`; older `DA_` assets keep working. Details reads more plainly (seconds, **Min** and **Max**, timers that run **Every** or **Once After**), Call nodes tuck **Outcome**, **Reason** and **Retryable** under the arrow at the bottom (wired ones stay), and an `On <Variable> Changed` can be placed more than once. A new page, [Relate Server Objects to each other](/unreal-sdk/exec/relate-server-objects), covers registries, shared objects, lobbies and teams. Nothing to do.
- **Generate fills in what logic.rs is missing.** A Server Function, timer or event added after `logic.rs` was written is now offered as an empty version at Generate, or with **Add Stubs** in the Server Code tab, instead of only breaking the build; a method the type no longer has is named. Each timer's name is a constant, `timers::END_MATCH`, so a misspelt timer no longer compiles. The Server Code tab now picks up a save from another editor by itself. Generate again. See [After you change the definition](/unreal-sdk/exec/write-server-logic#after-you-change-the-definition).
- **The Crowdy Teams cache keeps itself current.** Signing in clears and refills the "my teams" cache, signing out empties it (`OnMyTeamsCacheChanged` fires with an empty list), and a successful create, join, leave, delete, update, member removal or role change refreshes it; Request To Join does not, since the membership is pending. A stale Get My Teams answer never fills it. C++ gains `ClearMyTeamsCache()`. See [Crowdy Teams](/unreal-sdk/services/teams#reading-the-cache-first).
- **Too many new names no longer fail a whole Server Object message.** A client accepts at most 1 Mi (1,048,576) characters of new names per run; past it a new Name reads as None, an object path of new names reads as empty, the rest of the message still applies and the client logs one warning. See [Create a Server Object type](/unreal-sdk/exec/create-a-type#field-types).
- **Lists that start with different values get their own struct in the generated code.** A List that shares another's shape but starts with different values is its own struct, not a `pub type` alias, and Generate shows a notice when a List switches; one that starts with the same values stays an alias. Generate again and fix any `logic.rs` that used one for the other. See [Create a Server Object type](/unreal-sdk/exec/create-a-type#variables-inputs-and-outputs-or-a-struct).
- **Moving or renaming a definition asset keeps its server code findable.** Saving it updates its crate's `Cargo.toml` record, so a later Type Name change still finds the folder. A Ready Server Object also stops keeping an earlier read refusal's text as its failure reason.
- **Smaller changes.** Actor updates carry the payload type id their sender used; the `CrowdySDK`
  module no longer lists HTTP as a public dependency (add `"HTTP"` to your own `Build.cs` if you
  relied on it); `FCrowdyCppClient`'s test-only accessors exist only with automation tests; and
  updates for actors not yet on screen wait in a bounded queue
  (`crowdy.replication.tracker.maxqueuedupdates`). See
  [What's Changed](/unreal-sdk/guides/whats-changed#2026-10-07-sdk-v2180).

## 2026-10-07 (the terms and age gate: Game API v2.35.0 on dev, test and prod; CrowdyJS 18.4.0 and CrowdyCPP 0.57.0 on dev)

- **Players agree to the terms and attest the age of majority before playing.** Since Game
  API v2.35.0, `mintAppToken`, `createPortalAuthorizationCode` and `refreshAppToken` answer
  `LEGAL_ACCEPTANCE_REQUIRED` (403) until the player has agreed to the current required
  documents (Game Terms, API Terms, SDK Developer Terms, Free Tier and Billing Basis, Overworld
  Privacy Policy) and attested that they are at least 18, or the age of majority where they
  live if that is higher.
  - Studio's hosted `/authorize` and its register page ask for both, so a browser game changes
    nothing. When a refresh is refused this way, send the player back through hosted sign-in.
  - A native client shows its own two checkboxes and calls the new `recordPlayerConsents`.
    `playerLegalAcceptance` says whether that is still needed.
  - A browser `register` must send `acceptLegal` and `attestAgeOfMajority`.

  See [Terms and age of majority](/management-api/portals-and-app-tokens#terms-age-and-country).
- **CrowdyJS 18.4.0** (dev): `client.auth.recordPlayerConsents`,
  `client.auth.playerLegalAcceptance`, the two fields on `auth.register`, and
  `isLegalAcceptanceRequiredError`.
- **CrowdyCPP 0.57.0** (dev): `auth().recordPlayerConsents` and `auth().playerLegalAcceptance`
  (each with an `Async` twin), and a `registerUser` overload carrying both fields. Parity is
  pinned to CrowdyJS 18.4.0.

## 2026-10-07 (dev: a grid mod's page-held host calls; CrowdyJS 18.3.0)

- **CrowdyJS 18.3.0**: `createGridHostCalls` takes a `local.page(fn, args)` hook for the host
  calls only the page can answer:
  - the player's input (`input_axes`, `input_look`, `input_key`);
  - the player's own body (`pose_get`, `pose_set`, `pose_release`, `teleport_request`);
  - the mod's own actors (`actor_spawn`, `actor_pose`, `actor_despawn`);
  - the scene (`scene_catalog`, `scene_instances`);
  - presentation (`avatar_appearance`, `avatar_state_set`, `voice_set`, `video_set`);
  - the player's own sends (`send_client_event`, `events_poll`, `send_text`,
    `send_actor_message`, `send_channel_message`).

  Without the hook each is refused as not offered, as before, and `clock` is answered locally.
  The server refuses all of them. See
  [Answering host calls](/exec/client-halves#answering-host-calls).

## 2026-10-03 (dev: chunk loads show recorded voxel edits; CrowdyJS 18.2.0, CrowdyCPP 0.56.0)

Every voxel write except a chunk write-back lands only in the chunk's edit log: a hub's or
mod's `world.set_voxels`, `updateVoxel`, and realtime voxel updates. Since Game API v2.33.0 on
the dev environment, `getChunk` and `getChunksByDistance` return each recorded edit as a
`voxelStates` entry with its voxel type (`getChunksByDistance` only when `voxelStates` is
selected). The stored `voxels` hold none of them, so a client that reads only `voxels` loses a
hub's block on reload.

- **CrowdyCPP 0.56.0**: `ChunkStore::ensureAround`'s one bulk load selects `voxelStates` and puts
  each entry over the stored grid. An `IChunkSource` of your own reports them in
  `StoredChunk::voxelStates`. See [WorldSession](/crowdycpp/world-session).
- **CrowdyJS 18.2.0**: `ChunkStore` keeps a chunk it has already loaded when a later bulk load
  returns it again; before, moving put the stored grid back over the hydrated edits. Hydration
  also puts the edits on a chunk stored with `voxels: null`. A store hydrates when it has a
  `voxelStateCodec` or `hydrateVoxelStates: true`. See [World Stores](/crowdyjs/stores).
- A chunk that has never been stored comes back from neither read, even when edits were
  recorded for it.

## 2026-10-01 (CrowdyPy 0.5.0)

CrowdyPy catches up with CrowdyJS 18.1.0 and CrowdyCPP 0.55.0.

- **`client.exec.connect` sends the connect token only to a gateway on the platform's own
  domain**, as CrowdyJS and CrowdyCPP do. See
  [Where the connect token goes](/exec/connect-from-a-game#where-the-connect-token-goes). A
  gateway that refuses the token is reported as `Denied`, with its reason.
- **Open grids:** `game_apps.open_permissions` and `set_open_permissions`.
- CrowdyPy is on PyPI: `pip install crowdypy`.

## 2026-10-01 (open grids in the SDKs, CrowdyJS 18.1.0, CrowdyCPP 0.55.0; ck-exec limits)

The SDK side of the ck-exec preview's security review. On the dev environment.

- **Open grids in the SDKs.** `client.gameApps.setOpenPermissions` / `openPermissions`
  (CrowdyJS) and `gameApps().setOpenPermissions` / `openPermissions` (CrowdyCPP) wrap
  `setGridOpenPermissions` / `gridOpenPermissions`: the keys a grid grants every player with
  access. A zone everyone may build in has to grant `update_voxel_data` itself now, because the
  most specific grid over a chunk decides who builds there. See
  [open grids](/application-api/grids-and-permissions#open-grids).
- **Where the connect token goes.** `exec.connect` dials a ck-exec gateway only when it is on the
  platform's own domain, over `wss:` whenever the game API is `https:`; any other gateway is
  refused without being dialed. See
  [connect from a game](/exec/connect-from-a-game#where-the-connect-token-goes).
- **A refused connect token is `Denied` again** in Node (CrowdyJS with the `ws` package) and in
  CrowdyCPP, with the gateway's reason where the transport can read it. A browser cannot read
  the refusal and still reports `Unavailable`. See
  [when the gateway refuses](/exec/connect-from-a-game#when-the-gateway-refuses).
- **ck-exec's limits are written down**: 16 connections per player and app through a host
  (`HTTP 429` past them), what closes a connection (a text message, too many WebSocket pings), a
  ceiling of 1,024 running instances per app, and what one handler call may send, return and
  save. See [call limits](/exec/operations#call-limits) and
  [what one call may send and return](/exec/intro#what-one-call-may-send-and-return).

## 2026-10-01 (CrowdyPy 0.4.0, the Python SDK)

**CrowdyPy is the new official Python SDK.** It covers CrowdyJS's whole surface with
Python names, and its realtime path is CrowdyCPP's native UDP replication client,
compiled into the wheel. See the [CrowdyPy docs](/crowdypy/intro).

- One `cp312-abi3` wheel per platform for CPython 3.12 and later, plus free-threaded
  3.14. Both an asyncio client (`crowdypy.AsyncCrowdyClient`) and a blocking one
  (`crowdypy.sync.CrowdyClient`) are included.
- Native UDP replication with batched sends and zero-copy notification batches, plus
  the World Stores, the Game Kit, the ck-exec gateway, GraphQL subscriptions, the
  headless Crowdy Studio and the player-host observation contract.
- The [HMAC guide](/replication-api/hmac#python--sign-clientserver-and-verify-serverclient)
  gains a Python example.

## 2026-09-29 to 2026-09-30 (dev: who may build where, and the security review's fixes)

The ck-exec preview's security review, on the dev environment. CrowdyJS 18.0.2 to 18.0.4 and
CrowdyCPP 0.52.0 and 0.53.0 carry the SDK side.

- **The most specific grid decides a voxel write.** Every app has a world grid that grants
  every player, so a write used to pass wherever any grid covering the chunk granted it. Now
  the smallest grid covering the chunk decides: the player needs `update_voxel_data` on that
  grid, the world grid decides only the wilderness, and a chunk no grid covers is refused.
  `updateVoxel`, `updateChunk`, `sendVoxelUpdate`, a mod's `world.set_voxels` and, from
  replication server v0.34.0, a client's direct UDP voxel update all apply it. A zone everyone
  should build in grants everyone itself (`setGridOpenPermissions`, at most 32 open grids per
  app), and `claimGridChunk` claims only the wilderness (`GRID_NOT_CLAIMABLE` inside another
  grid). See [which grid decides a voxel write](/application-api/grids-and-permissions#which-grid-decides-a-voxel-write).
- **The wilderness setting.** `App.wildernessWritesOpen` (default true; `updateApp` sets it)
  closes the wilderness to every voxel write when false. `updateChunk` now needs `manage_apps`
  or the voxel permission for that chunk. See [wilderness](/application-api/grids-and-permissions#wilderness).
- **Voxel writes are range-checked.** A voxel outside 0–15 on any axis of its chunk, or a type
  outside 0–255, is refused on every write path: `updateVoxel`, `sendVoxelUpdate`,
  `updateChunk`'s `voxelStates` and `world.set_voxels`.
- **A player can take back an agreement to a CLIENT half**: `execRevokeClientModConsent` and
  `execRevokeAuthorTrust` (CrowdyJS 18.0.3 `revokeClientModConsent`, `revokeAuthorTrust`,
  `ExecClientHalves.revoke` and `forgetAuthor`; CrowdyCPP 0.52.0). See
  [serving it to visitors](/exec/client-halves#serving-it-to-visitors).
- **CLIENT halves hold to the page's rules** (CrowdyJS 18.0.2): a spatial or channel send goes
  out as an actor uuid the page derives for the grid, never one the CLIENT half names, and the
  page asks the player before the in-browser agent tests a draft.
- **A refused chunk write-back is dropped** by `ChunkStore` instead of being retried (CrowdyJS
  18.0.4, CrowdyCPP 0.53.0).
- **ck-exec 0.10's gateway** checks the connect token before the WebSocket opens (a refusal is
  `HTTP 401`, no longer a `4401` close) and limits pings, subscriptions, message size and new
  connections from one address. See [call limits](/exec/operations#call-limits).

## 2026-09-28 (dev: the legacy engines removed)

**Breaking, with no deprecation window, and on the dev environment only so far.** The game API
removed its four legacy developer-code engines: game models, automations, compute modules, and
player code with its browser client modules and player models. That took 129 root fields, 140
types and 11 error codes out of the schema. ck-exec replaces them, and
[from the legacy engines](/exec/from-the-legacy-engines) maps every removed call to what
replaces it; the engines' deleted pages redirect to their sections there. Test and production
keep the engines until they move to ck-exec. (They did: test on 2026-10-04 and production on
2026-10-06.)

- **CrowdyJS 18.0** removes their SDK surface (`client.gameModel`, `client.compute`,
  `client.playerCompute`, `client.playerModel`, the Game Kit's engines and `client.operator`),
  and Crowdy Studio runs on ck-exec only. 18.0.1 also drops what only platform staff can call.
  See CrowdyJS's [migration notes](https://github.com/CrowdedKingdoms/CrowdyJS/blob/dev/MIGRATION.md).
- **CrowdyCPP 0.50.0** removes the same, and 0.51.0 wraps only what players, developers and org
  admins can call.

## 2026-09-25 to 2026-09-27 (dev: the ck-exec preview)

**ck-exec, the runtime for your game's server code, is in preview on the dev environment.** You
write hubs (state, one instance per key) and spokes (stateless, scaled out) in Rust, build them
to WebAssembly, and deploy them with the app; players call them over a WebSocket to an execution
host. See the [ck-exec overview](/exec/intro). Each line below arrived in the CrowdyJS and
CrowdyCPP versions it names, on their dev releases.

- **Connecting players** (`execConnect`; CrowdyJS 17.9.0, CrowdyCPP 0.44.0):
  [connect from a game](/exec/connect-from-a-game).
- **Operating your code** (`execLogs`, `execInstances`, `execVersions`, `execActivateVersion`,
  `execSetEnabled`, `execConnectAsDeveloper`; CrowdyJS 17.10.0, CrowdyCPP 0.45.0):
  [operations](/exec/operations).
- **Builds on the platform and starter packs** (`execBuild`, `execBuildStatus`, `execStarters`;
  CrowdyJS 17.11.0, CrowdyCPP 0.46.0): [builds and starter packs](/exec/builds).
- **Mods**, players' code on grids they own (`execModBuild`, `execModDeploy` and the rest;
  CrowdyJS 17.12.0, CrowdyCPP 0.47.0): [mods](/exec/mods). Since 2026-09-27 a mod bills its
  owner's player wallet once the owner's monthly trial (250,000 compute units in each app) is
  used, and an empty wallet or a spend cap switches off only that owner's mods
  (`PLAYER_WALLET_EMPTY`, `PLAYER_SPEND_CAP`): [who pays for a mod](/exec/mods#who-pays-for-a-mod).
- **Following one call** and counters per endpoint (`execLogs(flow:)`, `execEndpointStats`;
  CrowdyJS 17.13.0, CrowdyCPP 0.48.0). From CrowdyJS 17.13.0 Crowdy Studio deploys a SERVER
  target as a mod.
- **CLIENT halves**, a mod's browser code (`execModClientBuild`, `execModClientDeploy`,
  `execGridClientMods`, `execConsentClientMod`, `execTrustAuthor`, `execModClientArtifact`;
  CrowdyJS 17.14.0 with `ExecClientHalves`, CrowdyCPP 0.49.0): [CLIENT halves](/exec/client-halves).

## 2026-09-23 (CPU price)

**The CPU rate is $0.20 per CPU-hour, one core.** It was $3.60. A CPU-hour is one core busy for one hour, not one machine. The same price covers GraphQL resolvers, automations, compute modules, and player-authored compute. The monthly allowance is unchanged: **20 CPU-hours** pooled per app. The price in effect is the rate card in your account and on the [pricing page](https://crowdedkingdoms.com/pricing.html). A price applies from the next settlement period for usage that has already been billed this month.

## 2026-09-26 (Unreal SDK v2.17.0)

Entities that went missing now appear, and the Game Model path makes fewer calls. Most projects change nothing;
read the HTTP/2 logging caveat if you ship or collect logs from a build with logging on. Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed#2026-09-26-sdk-v2170).

- **Remote entities no longer go missing past eight per class.** The actor pool grows on demand up to
  `MaxPoolSizePerClass` (256), keeps a spawn event's actor until a pool actor is secured, and retries an entity
  it cannot draw yet instead of dropping it. See [Rendering backends](/unreal-sdk/runtime/rendering-backends#configure-it).
- **The Game Model path makes fewer, cheaper calls.** Only invokes count toward the invoke allowance; one
  state-applying pull per container is in flight at a time; remote copies bind from one paged list per type;
  your own invokes no longer pull back what they wrote; busy refusals are retried by the SDK; HTTP/2 by
  default (`crowdy.net.http2 0` turns it off: a failed request's curl diagnostics can log its headers, bearer
  token included, in a build with logging on); `ListContainers` reads every page; `crowdy.gamemodel.stats` for diagnostics. See
  [Move from Game Models](/unreal-sdk/exec/move-from-game-models).
- **A value that changes only in letter case now applies**, in the runtime and in Crowdy Studio.
- **Known server issue:** a player who just joined can stay invisible to others until they move. See
  [Troubleshooting](/unreal-sdk/guides/troubleshooting#a-player-who-just-joined-is-invisible-until-they-move).

## 2026-09-23 (Unreal SDK v2.16.0)

One change, additive: the Backend selector gains a Test tier. Per-item detail: [What's Changed](/unreal-sdk/guides/whats-changed).

- **Backend gains a Test tier, and its default now follows the SDK build's own release tier.** The
  built-in hosts behind Dev and Production moved to `ck.dev.crowdedkingdoms.com` and
  `ck.prod.crowdedkingdoms.com`; the old `api.dev.crowdedkingdoms.com` and `api.crowdedkingdoms.com`
  hosts no longer resolve. The new Test tier resolves to `ck.test.crowdedkingdoms.com`. A project's
  default Backend now follows the build's own release tier instead of always defaulting to
  Production, so the public release still defaults to Production. Each tier vendors its own
  CrowdyCPP (0.42.1). See [Project settings](/unreal-sdk/reference/project-settings#the-default-backend).

## 2026-09-22 (grid-scoped parity: Game API, CrowdyJS 17.7.0, CrowdyCPP 0.43.0, crowdy-dsh 0.4.0)

Player code inside a grid can now do everything app-scoped code can, confined
to the grid. Additive, except that the crowdy-dsh bridge protocol moves to v4
(CrowdyJS 17.7 pairs with crowdy-dsh 0.4).

- **Player host parity.** `emit_channel` and `emit_event` no longer return
  `denied_v1`. A module posts into its grid's
  [grid channels](/application-api/channels#grid-channels) and publishes on the
  grid event bus (other modules on the grid; studio modules that add a
  `grid_event` trigger). `container_get_batch`, `edge_add` / `edge_delete`,
  `sessions_list` and `avatar_state_get` answer on a grid. Every spatial kind
  originates in the grid and reaches `min(distance, 8, spatialMaxDistance)`.
  Details: [Player code](/exec/from-the-legacy-engines#player-code).
- **Studio `emit_spatial`**: `server_event` is opcode 139 and `client_event`
  138 for studio modules too (they were 140 / 139, which CrowdyJS never
  decoded), and both require the `[u16 eventType]` prefix.
- **New GraphQL**: `mintGridToken` ([grid-scoped tokens](/application-api/grid-tokens)),
  `createGridChannel`, `gridChannels`, `gameModelSessions(gridId)`,
  `CreateSessionInput.gridId`, `GmSession.gridId`, `Group.gridId`,
  `PlayerComputeDeployInput.gridEvents`, and the `channelEgress` /
  `spatialMaxDistance` / `gridEventEgress` player policy knobs.
- **Compute SDK 0.1.6**: `api::emit_event_to(target, name, payload)`;
  game kit `kit-core::grid` (publish, send_to, post, decode).
- **CrowdyJS 17.7.0**: `client.grid(appId, gridId)`, `client.grids`,
  `@crowdedkingdoms/crowdyjs/grid-program` (the full SDK in a sandboxed JS
  program), `startGridMod` / `createGridHostCalls`, the broker allowlist from
  the platform host catalog, the page-local grid event bus for CLIENT mods.
  [Guide](/crowdyjs/grid-programs).
- **CrowdyCPP 0.43.0**: `client.grids()` and `sessions(..., gridId)`.
- **crowdy-dsh 0.4.0**: `grid_context`, `grid_program_run`,
  `grid_program_status` agent tools.

## 2026-09-22 (Unreal SDK v2.15.0)

Six changes. One is a source break for C++ projects and is the only one that asks anything of a
game; the rest are additive or remove work a project may have done. Per-item detail and the
before-and-after of each: [What's Changed](/unreal-sdk/guides/whats-changed).

- **Eighteen array delegates pass `const TArray<T>&` instead of `TArray<T>` by value**: the ten
  single-cast teams, avatars and channels callbacks, three multicast cache events, and five Game
  Model outcome events. A C++ project that updates and rebuilds gets a compile error naming the
  handler's parameter, and changes `TArray<FCrowdyTeam> Teams` to `const TArray<FCrowdyTeam>&
  Teams`. Blueprint pins are unaffected. Nothing changes silently: if it builds, it is right.
- **The actor pool draws with no Backend Config at all.** Up to 2.14.0 a map profile with an empty
  Backend Config, or one naming no Replication Policy Class, tracked remote entities and drew
  none of them. It now falls back to the built-in `UCrowdyTransformRepPolicy`, so authoring a
  Backend Config is optional. A project that worked around the blank screen can drop the
  workaround. See [Rendering backends](/unreal-sdk/runtime/rendering-backends).
- **The shipped transform policy interpolates across a ring of samples** instead of the two it
  used to keep, and extrapolates for at most 0.2 s past the newest, so a late or lost update no
  longer shows as a pause and a jump.
- **A Player Derived pawn possessed after it begins play gets its account identity on
  possession**, respawned pawns included. Up to 2.14.0 the identity was read once at `BeginPlay`,
  which every runtime-spawned player pawn misses, so it registered under a random id and anything
  keyed on the local player id did not work for it. **Read the pawn's id and `IsLocallyOwned()`
  from On Crowdy Ownership Assigned, not at `BeginPlay`.** See
  [Entities, identity and ownership](/unreal-sdk/concepts/entities-identity-ownership).
- **The Unreal client reads signed downlink bundles** (CrowdyCPP 0.42.1 vendored). It
  advertises `BUNDLE_SIGNED` once the realtime connection is up and every 15 s after, and a
  Replication API v0.30.0 server then sends its notifications as `MESSAGE_BUNDLE_SIGNED`:
  one HMAC per datagram verified in the transport instead of one per member, with the messages
  a game receives unchanged. An older server ignores the advertisement and keeps the per-member
  form. `crowdy.net.recv.signedbundles 0`, read when a connection opens, turns the
  advertisement off for a before-and-after comparison. See
  [Connection and reconnect](/unreal-sdk/runtime/connection-and-reconnect#signed-inbound-bundles).
- **Crowdy Studio shows every value a live model holds.** The Game Model page's Live tab used
  to summarize a selected live model on one line that named a few attributes and then said
  "and N more". It now fills a panel under the instance list: one row per attribute with its
  value, what it holds and its description, the attributes the model declares that this live
  model has no value for (reading **not set**), a search box over names and values, **Copy
  value** and **Copy values**, and an **Internal** switch for the keys the runtime keeps for
  itself. The page's pre-seed strip hides itself while the Live tab is open, so the list and the
  panel get its height. See
  [Game Models authoring](/exec/from-the-legacy-engines#tools).

## 2026-09-21 (Replication API v0.30.0 / v0.31.0, Game API v2.8, CrowdyJS 17.6, CrowdyCPP 0.42)

Everything here is additive; a client that does nothing new sees nothing new.

- **Signed downlink bundles, opt-in** (Replication API v0.30.0). A client that
  sends `CLIENT_CAPABILITIES` (opcode 29) with the `BUNDLE_SIGNED` bit receives its
  bundled notifications as `MESSAGE_BUNDLE_SIGNED` (opcode 30): the same framing,
  members without a per-member HMAC, and **one** 32-byte HMAC over the whole
  datagram. Seven actor members fit per bundle instead of six and the server does
  one HMAC per datagram instead of one per member; measured on the test tier, egress
  per delivered notification fell 18 %. A client that never advertises is served
  exactly as before, and a server older than v0.30.0 ignores opcode 29. Details and
  the verification recipe: [Wire formats — signed bundles](/replication-api/wire-formats#signed-bundles--message_bundle_signed-30-and-client_capabilities-29).
- **CrowdyJS 17.6.0 and CrowdyCPP 0.42.1 advertise `BUNDLE_SIGNED`** on every
  `ready` and every 15 s (a token refresh or a server-side migration resets the
  server's record). CrowdyCPP 0.42.0 built opcode 29 and never put it on the wire.
  CrowdyCPP verifies the trailing HMAC; CrowdyJS strips it and walks
  (it never verified downlink HMACs). Nothing to change in a game that is on
  CrowdyJS 17.6.0 or CrowdyCPP 0.42.1.
- **Replication API v0.31.0 — interest-scoped peer presence.** Server-internal: the
  peer heartbeat no longer announces every actor to every server, so a sparse world
  no longer hits a fleet-wide chunk ceiling (~8 000 populated chunks) however many
  servers run. No wire change; nothing to change in a client.
- **CLIENT compute mods: tick rate and mouse input** (Game API v2.8.0, CrowdyJS
  17.6.0). A CLIENT crate may set `[package.metadata.crowdy] tick_interval_ms`
  (16–1000; default 1000) in its `Cargo.toml` — the only key admitted in that table —
  and call `api::pointer_clicks()` (CLIENT only, `input` capability group, 400/s) to
  drain the host game's mouse clicks each tick. See
  [Build mods — tick rate and mouse input](/build-a-game/bwf-mod-development#tick-rate-and-mouse-input).
- **`emit_spatial("server_event", …)` is opcode 139** (`SERVER_EVENT_NOTIFICATION`)
  with the payload framed `[u16 eventType LE][state…]`, and `client_event` is 138
  (Game API v2.8.0). Before this a `server_event` went out as an untyped generic
  spatial blob that typed decoders (CrowdyJS's event router, a CLIENT mod's scene
  catalog) never saw. [Compute host API](/exec/from-the-legacy-engines#realtime).

## 2026-09-19 (Game API v2.7.0, Replication API v0.29.x)

- **`refreshAppToken` may now answer `authorizedServer: null` while your server is
  healthy.** A native client that passes `currentServer` on refresh is told to keep
  its socket when the reply names a server and to call `serverWithLeastClients`
  again when it is `null`; since v2.7.0 `null` is also returned when the node is
  running near its capacity and a cooler sibling has room — the refresh is the
  cheapest moment for the fleet to spread players, so under load expect to be moved
  occasionally. CrowdyJS `PortalAPI.refresh(currentServer)` and CrowdyCPP
  `refreshToken` already do this; browser clients on the UDP proxy re-place on every
  refresh by design. [Portals & app-scoped tokens](/management-api/portals-and-app-tokens).
- **Placement avoids hot servers** (Game API v2.7.0) and the replication servers
  rebalance resident players below their Full line (Replication API v0.29.0–v0.29.5,
  which also bundles server-to-server traffic). Server-side only; a client sees at
  most a `COMMAND_RECONNECT` it already had to handle.

## 2026-09-16 (Game API v2.6.0, CrowdyJS 17.5, CrowdyCPP 0.41)

- **Bulk container reads and keyed seeding.** `gameModelContainers` pages for real
  (omitted `limit` = 200, max 1 000, `BAD_REQUEST` above) and forwards `bindingKey`;
  `containerStates(appId, containerIds)` (max 500) is the bulk twin of
  `containerState`; `seed` accepts a per-container `bindingKey` and a per-type
  `scope: session | app`; `createSession({ seedFromApp })` stamps the app's keyed
  template rows into the new session (max 2 000 rows). Seeded copies of an ended
  session are dropped after the tier's retention window — **7 days on every tier**.
  CrowdyJS 17.5.0 wraps all of it (`containers()`, `containerStates()`, `seed`,
  `createSession({ seedFromApp })`, `kit.matches.create({ seedFromApp })`); CrowdyCPP
  0.41.0 mirrors it. [Game models](/exec/from-the-legacy-engines#running-your-logic),
  [CrowdyJS game model](/exec/from-the-legacy-engines#calling-it-from-clients).

## 2026-09-15 (Replication API v0.28.0, Game API / Management API)

Security hardening from an internal review of authentication and authorization.
Nothing here changes a conforming client; each item says what would.

- **Client→server spatial messages must be signed** (Replication API v0.28.0). A
  long-spatial datagram from a client with `containsAuth = 0` is now dropped without a
  reply. The unsigned tail bound a packet to its session only by the `gameTokenId` in
  it, which is not a secret. CrowdyJS, CrowdyCPP and the Unreal SDK have always signed;
  only a hand-rolled client that omitted the HMAC is affected. See
  [HMAC](/replication-api/hmac) and the [worked example](/replication-api/example-packet).
- **Per-session send-rate limit** (Replication API v0.28.0): 500 messages/second
  sustained, bursts to 1,000, silent drop beyond. The busiest legitimate mix the docs
  describe (voice + video + actor updates, every bundle member counted) is roughly a
  quarter of that. See [Rate limits](/overview/rate-limits).
- **Revocation reaches the realtime plane.** `logout`, `logoutAllDevices`,
  `changePassword`, `resetPassword` and `revokeAppAuthorization` now tell the
  replication servers, so a native client's session ends within seconds instead of at
  its app token's expiry.
- **Tokens are stored hashed.** Session, e-mail confirmation, password-reset and
  organization tokens are stored as a hash and cannot be shown again after the response
  or e-mail that carries them. App-scoped tokens are the exception (they are the
  per-message HMAC key). **When each tier took this change every credential was reset
  once**: signed-in sessions, app-scoped tokens held by game clients, organization
  tokens, and confirmation / reset links minted before it. Sign in again, re-mint app
  tokens, and request a new link where needed.
- **A group fetched by id is served only to an app token for its own app.**
  `channel(groupId)`, `channelMembers`, `team`, `teamMembers`, the role reads and every
  by-id channel/team mutation answer `NOT_FOUND` when the app-scoped token belongs to a
  different app — and when the caller presents an identity session token, which is
  never a gameplay credential. Mint an app token (`mintAppToken`) to work on groups, as
  every first-party client already does. Same-app app tokens are unchanged.
- `OrgTokenWithSecret.token`'s description now says what is true: returned once, stored
  hashed.

## 2026-09-14 (Game API v2.1–v2.4, CrowdyJS 17.2–17.4, CrowdyCPP 0.38–0.40)

- **Game-model sessions** (Game API v2.4.0, CrowdyJS 17.4.0): `leaveSession`,
  `setSessionAdmission`, `transferSessionHost`, `endSession`, `sessionSnapshot`,
  `sessionEvents`, `sessionInspect` and the `sessionChanged` subscription; `GmSession`
  carries `admission`, `maxParticipants`, `participantCount`, `hostUserId`,
  `hostTerm`, `revision`, `endedAt`, `endReason`. Two rules: `leaveSession` requires
  the `incarnation` the join returned, and **presence is the player's replicated
  actor** — a participant with no fresh actor after the join grace window is expired
  by the server (create with `presence: 'none'` to opt out). Error codes
  `SESSION_FULL`, `SESSION_LOCKED`, `SESSION_CLOSED`, `SESSION_ENDED`,
  `SESSION_NOT_PARTICIPANT`, `SESSION_TARGET_NOT_PARTICIPANT`,
  `SESSION_INCARNATION_STALE`, `SESSION_HOST_TERM_STALE`.
  [Roster, admission, host and presence](/exec/from-the-legacy-engines#running-your-logic).
- **Third-party hosting on Crowdy Games** (Game API v2.1.0, CrowdyJS 17.2.0):
  `client.hosting` (claim a slug, publish a bundle, list), the Node subpath
  `@crowdedkingdoms/crowdyjs/hosting` (`publishDirectory`), and `EmbeddedHost` for
  sign-in under the Crowdy Games shell. Hosting mutations take an identity session,
  never an app token. [Hosting](/crowdyjs/hosting).
- **Guided "Create repository on GitHub"** (Game API v2.3.0, CrowdyJS 17.3.0):
  `githubNewRepositoryUrl` / `githubRepositorySlug`,
  `controller.createGitHubRepository()`, `status.repositorySelection`. The GitHub
  App still cannot create a repository itself. [Crowdy Studio and GitHub](/application-api/crowdy-studio-github).

## 2026-09-13 (Replication API v0.27.0, CrowdyCPP 0.37, CrowdyJS 17.1)

**Clients may bundle their requests.** `MESSAGE_BUNDLE` (opcode 2) — the framing the
replication server has always used to pack several notifications into one datagram —
is now accepted on the uplink too. Nothing removed; a client that keeps sending one
message per datagram is unaffected.

- **Replication server v0.27.0:** a client datagram whose first byte is `2` is
  unpacked and every member is gated, authenticated and rate-accounted exactly as if
  it had arrived alone. Rules: ≤ 1232 bytes, ≤ 32 members, no nesting (a nested
  member is dropped, its siblings proceed), a framing fault drops the remainder of
  the datagram but keeps the members already processed, and the datagram's wire bytes
  are metered once. See
  [Message Bundle per Datagram](/replication-api/wire-formats#message-bundle-per-datagram).
- **CrowdyCPP 0.37.0:** `replication::Connection` bundles outbound sends by default
  (`Config::bundleSends`, `Config::bundleWindowMs` = 1 ms), flushing on the window,
  on capacity, on `Connection::flushSends()`, at the end of `WorldSession::tick()`,
  before `*AndWait`, and on disconnect. A lone message is sent unwrapped.
  `Stats::bundlesSent` is new; `datagramsSent` may now be less than `messagesSent`.
  `bundleSends = false` is the 0.36 behaviour. See
  [Replication client](/crowdycpp/replication-client#bundled-sends-0370).
- **CrowdyJS 17.1.0:** the same on the binary relay (`realtime.binaryTransport`):
  `realtime.bundleSends`, `realtime.bundleWindowMs`, `client.udp.flushSends()`,
  `client.realtime.binaryRelayStats()`. The GraphQL transport is unchanged — the
  proxy signs one message per mutation.
- **Rollout order:** deploy the replication server before shipping an SDK build
  that bundles. Against an older server, two messages sent within a window are
  dropped together; `bundleSends: false` is the escape hatch.
## 2026-09-13 (Game API v2.0.0, CrowdyJS 17, crowdy-dsh 0.3)

**A bound GitHub repository is the project's working tree; GitHub stays
optional.** Breaking, without a deprecation window: the GitHub surface was
nine days old and the deploy-input change is what makes "what compiles is
what was saved" true.

- **Optional, reversible.** `CrowdyStudioProject.source` is `STUDIO` until the
  owner binds a repository and `GITHUB` while one is bound;
  `crowdyStudioProjectCreate` is unchanged. `crowdyStudioGitHubBind` gains a
  required `initial` — `PUSH_PROJECT` commits the project into the branch
  (`GITHUB_REPO_HAS_FILES` if it already has rust under the layout roots),
  `TAKE_REPOSITORY` adopts the branch (`GITHUB_REPO_EMPTY` if it has none).
  Unbind keeps the files.
- **While bound, `files` is the server's mirror** of the rust under the layout
  roots at `githubSha`, read as before. `crowdyStudioProjectSaveFiles`,
  `crowdyStudioProjectSave` with file bodies and
  `crowdyStudioProjectImportFile` refuse with `GITHUB_BOUND_USE_CONTENTS`;
  writes are `crowdyStudioGitHubPutFile` / new `crowdyStudioGitHubDeleteFile`
  commits carrying `expectedCommitSha` (stale → `GITHUB_STALE_SHA`; the blob
  `sha` is now optional). New `crowdyStudioGitHubRefresh` brings the mirror to
  the branch head; new `crowdyStudioGitHubLayout` resolves `crowdy.json`
  server-side (clients must not parse it). `crowdyStudioGitHubTree` returns
  `{ commitSha, entries }`; `Tree` / `File` / `Layout` take an optional full
  40-hex `commitSha`.
- **Removed:** `crowdyStudioGitHubSetAutosave` and
  `CrowdyStudioGitHubStatus.autosave`; `DeployPlayerComputeInput.sourceFilesJson`,
  `sdkVersion`, `abiVersion`. **`playerComputeDeploy` now takes `projectId`**
  (+ `commitSha` for a `GITHUB` project) and the server resolves the source;
  `PlayerWasmModuleVersion` gains `projectId`, `sourceRevision`,
  `githubCommitSha`. The org compute API (`computeDeployVersion`) is unchanged.
- **Tokens:** the app token may call Status / Layout / Tree / File / PutFile /
  DeleteFile / Refresh (owner-scoped); ConnectUrl / Repos / Bind / Unbind need
  the identity session. A game never needs an identity session for GitHub.
  Every GitHub field is datacenter-only.
- **CrowdyJS 17.0.0:** `saveProject` commits a bound project automatically
  (one commit per changed file); `bind(…, initial)`, `refresh()`, `layout()`,
  `deleteFile()`, the `github` embed option; `pushToGitHub`, `pullFromGitHub`,
  `setAutosave`, the Push / Pull buttons and the SDK-side `crowdy.json`
  helpers are gone. Bridge protocol v3; `@crowdedkingdoms/crowdy-dsh` 0.3.x
  writes a bound project the same way.
- See [Connect your GitHub repo to a Studio project](/application-api/crowdy-studio-github)
  and [Player code](/exec/from-the-legacy-engines#player-code).

## 2026-09-11 (Game API, CrowdyJS 16, CrowdyCPP 0.34)

**The Crowdy Agent orchestrator is replaced by the in-browser DeepSeek Harness
and a metered model endpoint.** Breaking, without a deprecation window: the
orchestrator was allowlisted development that no released game depended on
except through CrowdyJS 15's agent dock, which is retired with it.

- **Removed from the Game API (21 root fields):** queries
  `crowdyStudioAgentSession`, `crowdyStudioAgentSessions`,
  `crowdyStudioAgentHistory`, `crowdyStudioAgentToolDescriptors`,
  `crowdyStudioAgentBudget`; mutations `crowdyStudioAgentCreateSession`,
  `...AttachClient`, `...SetMode`, `...AcknowledgeEvents`, `...Heartbeat`,
  `...SendMessage`, `...ApproveTool`, `...RejectTool`, `...ToolResult`,
  `...GrantLease`, `...RevokeLease`, `...Pause`, `...Resume`, `...CancelRun`,
  `...CloseSession`; subscription `crowdyStudioAgentEvents`. The six tables
  behind them are dropped. A CrowdyJS 15.x client loses its agent dock when
  this deploys.
- **Added:** REST `GET /v1/model/models` and `POST /v1/model/chat/completions`
  (OpenAI-compatible, app-token bearer, ZDR routing, per-request reservation
  and settlement at the app's rate card); GraphQL
  `crowdyStudioProviderConsent`, `crowdyStudioSetProviderConsent`,
  `crowdyStudioModelUsage`; `SetCrowdyStudioAgentAppPolicyInput.funding`
  with `payerKind: PLAYER | ORG` (default `PLAYER`; `ORG` needs
  `manage_billing`); the `player_model_microusd` metric in hourly player
  billing and `AGENT_FUNDS_NEEDED` (HTTP 402). See
  [Agentic Crowdy Studio and the model endpoint](/application-api/agentic-crowdy-studio).
- **CrowdyJS 16.0.0:** `dsh` mount option and `@crowdedkingdoms/crowdyjs/crowdy-dsh`
  replace the `agent` option, `client.crowdyStudioAgent`, `/crowdy-agent`,
  `PlayerControlGate`, `AgentControlBanner` and the lease manager. Games ship
  the harness from the published `@crowdedkingdoms/crowdy-dsh` package under
  `/dsh/` of their origin. See [Agentic Crowdy Studio](/crowdyjs/agentic-crowdy-studio).
- **CrowdyCPP 0.34.0:** `crowdy/agent/*`, the Studio host adapter, agent
  projection, lease manager and control gate are removed;
  `CrowdyStudioAgentAPI` keeps policy/usage and gains consent and model usage.
- **Management UI:** the app's Agent policy panel gains "Who pays for model
  usage" (player wallet by default; org wallet for billing admins) and a
  usage table with the payer.
- **Rollout order:** ck-api first (this removes the 15.x dock on that tier),
  then CrowdyJS `16.0.0-<tier>.N`, then `@crowdedkingdoms/crowdy-dsh`, then the
  games' pins. Schema contraction (the six tables) is a separate
  `--allow-contract` order after the ck-api deploy.

## 2026-09-10 (Game API)

**Cookie CSRF matches any presented `ck_csrf`.** (ck-api v1.98.0, Studio
v1.23.0)

- Prod's `.crowdedkingdoms.com` Domain leftover plus the tier cookie no longer
  fails hosted `/authorize` with `CSRF_MISMATCH`. The guard accepts a header
  that matches any `ck_csrf` on the Cookie header. Studio last-wins and
  prefers this tier's API-host Domain.
- **Action:** none for SDK / game clients (Bearer skips CSRF). Do not ask us
  to narrow the prod cookie Domain — public `studio.crowdedkingdoms.com`
  needs it.

## 2026-09-09 (Game API)

**Studio session moves to an HttpOnly cookie + CSRF.** (ck-api v1.92.1, Studio
v1.21.0)

- Sign-in still returns `AuthResponse.token` for native clients, CrowdyJS,
  Construct, and scripts. Those keep `Authorization: Bearer` and skip CSRF.
- Studio no longer writes `localStorage.auth_token`. ck-api sets `ck_session`
  (HttpOnly; Secure; SameSite=Lax) and readable `ck_csrf`. Subsequent Studio
  GraphQL calls send credentials plus `X-CSRF-Token`.
- Cookie auth from a non-first-party `Origin` is
  `COOKIE_AUTH_ORIGIN_REFUSED`. Missing or mismatched CSRF is `CSRF_REQUIRED` /
  `CSRF_MISMATCH`. Customer origins still hold only app tokens from hosted
  `/authorize`.
- Prod cookie Domain is `.crowdedkingdoms.com` so public
  `studio.crowdedkingdoms.com` can send CSRF. `v1.92.0` derived
  `.prod.crowdedkingdoms.com` from the labelled `FRONTEND_URL` and public
  Studio never received `ck_csrf`.
- **Action:** none for SDK / game clients. Studio users sign in again if an
  old `localStorage` bearer has expired; leftover bearers keep working until
  then.

**Idempotent replay keeps ISO timestamps; `voxelState` is optional.** (ck-api
v1.91.0, CrowdyJS 15.8.0)

- Nest's default DateTime scalar serialized a replayed ISO string as `null`,
  which 500'd `grantAppAccess` (and any other `@Idempotent()` Date field) on
  retry. The registered `DateTime` scalar accepts the string.
- `VoxelUpdateRequestInput.voxelState` is optional. CrowdyJS `setVoxel` omits
  the field when there is no state.
- CrowdyCPP **0.31.0** adds `refreshAsync(ip4, port)` so an async gameplay
  token rotation can name the current Buddy (the sync overloads already could).

## 2026-09-08 (Game API)

**Invoke policies now apply to app admins. `bypassPolicy` is the explicit, audited
override.** (ck-api v1.89.0)

- Until now a caller holding `manage_apps` skipped every Game Model invoke policy
  implicitly, with nothing on the result to say so. A developer testing their own
  game with their own account therefore saw policies that appeared unenforced. From
  v1.89.0 an admin's `gameModelInvoke` is judged exactly like a player's.
- `InvokeFunctionInput.bypassPolicy: Boolean` (default `false`) skips the policy for
  one call. Honoured only with `manage_apps` (`NOT_ALLOWED` otherwise); the result
  carries `GmInvokeResult.policyBypassed: true` and the call is audit-logged.
- A stored `condition` leaf with no compiled `ast` now refuses rather than throws.
- Clarified in [Game models](/exec/from-the-legacy-engines#running-your-logic):
  `gameModelFunctions` strips the compiled `ast` from `invokePolicyJson` on read-back,
  and `self.owner_user_id` in a condition is a declared property, never the row owner
  (`$self_owner_id` / `owner_of_self`).
- **Action:** GM tooling that ran with an admin account and depended on the skip must
  add `bypassPolicy: true`. Nothing else changes.

## 2026-09-08

**Hosted sign-in: a browser game on its own domain signs players in through Studio.
Direct sign-in is first-party only. No deprecation window.**

- **Breaking, and deliberately without a window** (the platform has no third-party
  customers in production yet). Every direct sign-in mutation on the Management API --
  `login`, `register`, `requestLoginLink`, `completeLoginLink`, `socialLoginStart`,
  `socialLoginComplete`, `checkAuthMethod`, `requestPasswordReset`, `resetPassword`,
  `confirmEmail`, `resendConfirmationEmail`, and the `/auth/*` REST twins -- is served
  only to **first-party browser origins** (Crowded Kingdoms Studio, crowdy.games) and
  to **non-browser callers** (no `Origin` header: Node, CLIs, Unreal/Unity, CrowdyCPP).
  From any other browser origin the answer is `extensions.code`
  **`HOSTED_SIGN_IN_REQUIRED`** (403). ck-api `v1.88.0`.
- **What to do instead:** send the player to Studio's hosted sign-in page
  (`https://studio.<tier>.crowdedkingdoms.com/authorize`) with a PKCE challenge and
  exchange the code they return with for an **app-scoped token**
  (`exchangePortalCode`, unchanged and public). In **CrowdyJS 15.6.0** that is
  `client.portal.signIn({ appId, redirectUri })` and
  `client.portal.handleSignInCallback()`; `isHostedSignInRequiredError` recognises
  the refusal. Your origin must be one of the app's **redirect URIs** (Studio > Apps >
  Settings > Sign-in & redirect URIs). Why: a page on a customer's domain that
  collects a Crowded Kingdoms password is indistinguishable from a phishing page.
  [Sign in](/management-api/authentication) ·
  [Portals & app-scoped tokens](/management-api/portals-and-app-tokens#hosted-sign-in-for-a-game-on-its-own-domain).
- **CORS follows the same registry.** The API accepts browser requests from
  first-party origins and from every origin in some app's redirect URIs -- read live,
  honoured within ten seconds of a save, no restart. Anything else gets no CORS
  headers. Until now the API reflected any origin.
- **Sessions are revoked on recovery.** `resetPassword` deletes every session of the
  account (and every app token minted from one); `changePassword` deletes every
  session but the calling one. Both used to leave them alone.
- **Rate limits** on every public sign-in mutation, per address and per client;
  `login` counts failures per address (ten in fifteen minutes answers
  `RATE_LIMITED`). Masked mutations stay masked when limited.
- **GraphQL introspection is off on every tier.** The SDL is published
  [here](/management-api/reference/graphql-overview) and ships in CrowdyJS. Queries
  deeper than 12 levels or wider than 2,000 fields are refused at validation.
- **The Construct 0.3.0** follows: hosted sign-in, and Setup runs from `npm run setup`
  (it needs a session the browser no longer holds). **Crowdy-Games**: every game's
  authorize URL is Studio's; the Overworld's `authorize.html` forwards there.

## 2026-09-07

**The Construct — the public starter repository; `simple-web-demo` retired**

- [`CrowdedKingdoms/the-construct`](https://github.com/CrowdedKingdoms/the-construct) is
  the public starter for browser games on Crowded Kingdoms and the
  [build-a-game](/build-a-game/intro) tutorial's companion: an engine-agnostic platform
  layer over CrowdyJS 15.4 (two tokens, datacenter routing, token rotation, World Stores),
  a three.js hub and a pixi.js paint program driven by one session, a kit-seeded game
  model, Crowdy Studio embedded with **SERVER and CLIENT** mods, and a Setup that
  creates your organization and app with no card (from inside the game until
  [2026-09-08](#2026-09-08); from `npm run setup` since). MIT; a GitHub
  template repository; clone `prod`.
- The `simple-web-demo` repository (June 2026; a `file:` SDK dependency and the retired
  per-developer environment handles) is removed. Nothing it demonstrated is lost: every
  chapter of the tutorial still stands alone, and The Construct's `PaintScene` is the same
  shared canvas built with World Stores.
- [Embed Crowdy Studio](/crowdyjs/crowdy-studio-embed) no longer tells new games to start
  SERVER-only; it describes both postures and points at The Construct for the full one.
- [Create your first app](/management-ui/create-your-first-app) now matches the live
  wizard: App (with datacenter) → Review, no billing step; the free allowance is monthly.

## 2026-09-06

**ck-api v1.85.0 — the card is bytes, CPU-hours and storage; usage is charged as it arrives; the development quota is monthly**

One pricing change, one cadence change, and the counts are gone.

- **Six count dimensions are retired**: `replication_recv_msgs`,
  `replication_send_msgs`, `graphql_recv_ops`, `udp_notifications`,
  `wasm_egress_msgs` (shared card) and `player_egress_msgs` (player card). A
  datagram, an API operation or a notification is paid for by the bytes it moves
  and the CPU it takes — both of which were already priced — so a count was the
  same action billed twice. Their rate and allowance rows are deleted on every
  tier; `setBillingRate` refuses the names; the counts are still recorded and
  shown in `appUsageSummary`. Every operation a client can call is now audited
  against the card in `docs/billing-coverage.md` (ck-api repo).
- **Every dimension is charged as the usage arrives.** Until now bytes were billed
  within a minute (monthly aggregate, rounded up once, debited as each cent was
  crossed) while every other dimension waited 60–75 minutes for the hour to close
  and settle. Now every dimension takes the byte path. The hourly rows in
  `appSharedUsageCharges` continue, as a **statement**: `amountCents` is what was
  debited during that hour and `walletTransactionId` is null (the debits have
  their own `shared_usage` transactions); `usageSnapshot._pricing.mode` is
  `"statement"` on rows written under the new rule.
- **The free tier is a monthly development quota.** Per app per UTC calendar
  month: 5 GB egress, 5 GB ingress, **20 CPU-hours pooled** across GraphQL
  resolvers, automations and compute modules (`compute_cpu_ms` on the card), and
  1 GB-month of stored data. Compute-module writes carry no allowance. The hourly
  allowances are gone.
- **Rate card fields.** `RateCardEntry` / `PublicRateCardEntry` gain `freeUnits`
  and `freePeriod` (`HOUR | DAY | MONTH`); `freePerHour` is now null for any
  allowance that is not hourly, and `freePerMonth` is the monthly-allowances table
  (the byte aggregates and the player trial) as before. `SetBillingRateInput`
  gains `freeUnits` and `freePeriod`; `freePerHour` still works and means
  `freeUnits` with `freePeriod: HOUR`.
- Player billing is unchanged in cadence (per closed hour against the monthly
  trial pool); the retired `player_egress_msgs` is the only player-card change.

## 2026-09-01

**ck-api v1.73.0 — nothing runs for an app with no player in it; reservations split**

Three behaviour changes, one reprice, and the API Terms are published at last.

- **`alwaysOn` is retired and `computeUpsertModule` REFUSES `alwaysOn: true`.**
  `WasmModule.alwaysOn` is `@deprecated` and always `false`. A compute module now
  ticks only while its app has at least one player connected somewhere in the
  fleet, and stops when the last one leaves. This is a removal without a
  deprecation window on the INPUT side, because the alternative was to keep
  accepting a flag that no longer did anything: an app passing `true` would have
  believed its world was advancing while it was not. The `always_on_module_minutes`
  billing dimension is gone with it — it could only ever meter zero.

- **Scheduled work is presence-gated.** A `schedule` automation that comes due
  while its app is empty is **skipped** and rescheduled from the moment a player
  returns; the missed runs are **never made up**. Timers **wait** and fire late
  rather than firing into an empty world. `event` and `manual` triggers, and
  synchronous `computeInvoke`, are unaffected.

  **Write for it.** Advance the world by `now - lastRun` rather than one step per
  run, and store expiries as timestamps rather than remaining-tick counters. An
  automation that assumes a cadence will silently fall behind whenever nobody is
  playing. See [Presence](/exec/from-the-legacy-engines#timers-and-triggers).

- **Reservations split into two dimensions and mean something different.**
  `App.reservedEgressBytesPerSec` is `@deprecated` in favour of
  `App.reservedUdpBytesPerSec`, joined by a new `App.reservedGraphqlOpsPerSec`
  (GraphQL operations/sec). Reserving one does not reserve the other.

  A reservation is now a **capacity floor**: it obliges Crowded Kingdoms to provision and hold
  that much for you. It is **not a ceiling** (use above it is metered, not
  refused), **not a data allowance** (the fee buys capacity, not volume, and is
  charged in addition to metered usage — reserving 5 MB/s does not make the first
  5 MB/s free), and **not how the free-tier cap is lifted**. Funding the org
  wallet or enabling auto-billing lifts the ~1 MB/s shaping; before today a
  reservation doubled as that bypass. See
  [Reserved capacity](/management-api/shared-environment#reserved-capacity).

- **Egress repriced to 19c.** Byte dimensions moved from 15c to 19c per GiB, and
  `aggregate_data_volume` is 19c per decimal GB. The free tier is unchanged at
  5 decimal GB of client egress per app per calendar month.

- **The measurement basis is stated.** Volume is **egress only**, measured as
  wire bytes at the network interface — including the transport and network
  headers each frame carries — and counted after any compression the service
  applies. **Ingress is metered but does not count** toward Aggregate Data Volume.
  A client-side byte counter will not match your bill.

- **The API Terms of Service and Rate Card are now published.** Previously they
  existed but were not reachable:
  [API Terms of Service](https://crowdedkingdoms.com/api-terms.html),
  [Free Tier and Billing Basis](https://crowdedkingdoms.com/billing-basis.html),
  [SDK Developer Terms](https://crowdedkingdoms.com/sdk-terms.html).

- **SDKs.** CrowdyJS **15.4.0** drops `alwaysOn` from the module fragment, adds
  `sharedEnvironment.setReservedThroughput()`, and reads both reservation
  dimensions. CrowdyCPP **0.29.0** does the same and documents that
  `Connection::Stats` byte counters are a local diagnostic that will not
  reconcile against a bill. Both previously told developers to set `alwaysOn` for
  modules that must run without connected players.

## 2026-08-28

**ck-api v1.67.0 — a notification aimed at another app's channel is now caught**

- **`channel_name`, and why you should switch to it.** A
  [channel notification](/exec/from-the-legacy-engines#realtime) now takes `payload`
  plus **exactly one of** `channel_id` or `channel_name`. A name is resolved on every
  invocation against the app the function is running in; an id is resolved once, when
  you wrote it. That matters because channel membership is scoped to the app, so a
  function naming a channel that belongs to a **different** app produces a
  notification that is built, sent to every server, and dropped for want of a
  recipient — while your invoke succeeds and the run records success, because
  emission is best-effort and never fails your function. The only symptom is silence.
  This is what an app **recreated or moved between organizations** leaves behind when
  its model is copied with an id in it. Your client was never affected: it joins
  `__crowdy_session_<appId>` by name and follows the app it is connected to. This
  gives the server the same property. Existing `channel_id` notifications keep
  working unchanged.
- **Two new system params**, `$app_id` and `$session_channel_name`, so a model never
  has to write down which app it belongs to.
- **Two new lint codes** on
  [`gameModelLint`](/exec/from-the-legacy-engines#running-your-logic):
  `notification_channel_foreign` (error — the channel belongs to another app) and
  `notification_channel_unknown` (warning — no such channel here). Only literal ids
  and names can be checked; a computed one cannot, which is a further reason to
  prefer a name.
- **You can now see it happening.** `gameModelAppDiagnostics` gains
  `notificationsEmitted24h` and `notificationsUndeliverable24h`; a non-zero
  undeliverable count beside a healthy run history is this bug. The offending
  function is named by a new `NOTIFICATION_UNDELIVERABLE` entry in `userCodeFaults`.
  Note this is not "delivery is broken" — it counts datagrams that were delivered to
  every server successfully and had no recipient.

## 2026-08-22

**ck-api v1.61.0 → v1.63.0 — a completed purchase is now fulfilled**

All three releases are on dev, test and production (`prod/v1.63.0`).

- **Purchases were being charged and not fulfilled.** A payment provider tells us a
  session completed by calling a webhook, and that callback was the half that was
  broken: the URL each provider held named a host that had been decommissioned, on
  every tier. The hosted checkout worked, the card was charged and the money moved —
  and nothing on our side ever heard about it, so no entitlement was granted and no
  checkout reached `completed`. If you have a customer whose payment succeeded and
  whose entitlement never arrived, that is this, and it is fixed.
- **PayPal webhook signatures are verified against PayPal's published certificate**
  rather than only through the provider's verification endpoint (v1.61.0). Both
  verdicts must agree, so a forged callback is rejected even if one path is
  unavailable.
- **A webhook naming a checkout we no longer hold is recorded instead of dropped**
  (v1.62.0). It previously failed to insert and was retried forever.
- **Stripe's `Invoice.subscription` moved in their Basil API version** and we were
  reading the old location, so subscription-lifecycle events were delivered,
  verified, recorded — and inert (v1.63.0). Renewals and cancellations act again.

Nothing about the request you make changed: no field was added, removed or renamed
by any of the three. This is behaviour a client cannot see and can only be told
about.

## 2026-08-21

**ck-api v1.60.0 + CrowdyJS 15.1.0 — error codes are correct, and a passwordless account can add a password**

Two changes an integrator has to act on, both live on dev, test and production.

- **`extensions.code` is now correct for roughly 155 refusals.** Until v1.60.0 only
  four HTTP statuses reached you as a distinct code (400, 401, 403, 422); everything
  else — every `NOT_FOUND`, every `CONFLICT` — arrived as `INTERNAL_SERVER_ERROR` with
  the real status in `extensions.httpStatus`. If you branched on `httpStatus` you are
  unaffected. If you branched on `code`, re-read
  **[Error codes](/overview/error-codes)** before your next release.
- **`Throws CONFLICT` no longer appears in any mutation description.** Where a refusal
  stopped carrying that code, the description stopped claiming it.
- **New: `setInitialPassword(newPassword)`.** A signed-in user whose account has no
  password — one created by magic link or a social provider — can add one from the
  session alone. `changePassword` still requires the current password and now refuses
  such an account with `PASSWORD_NOT_SET` instead of `UNAUTHENTICATED`.
- **Four new codes**, all of which mean the session is fine and the user should *not*
  be signed out: `PASSWORD_ALREADY_SET`, `PASSWORD_NOT_SET`, `INVALID_CURRENT_PASSWORD`,
  `EMAIL_ALREADY_REGISTERED`. The first three previously arrived as `UNAUTHENTICATED`,
  which is also what an expired session looks like — so a client that signs the user out
  on `UNAUTHENTICATED` was signing them out for mistyping a password.
- **CrowdyJS 15.1.0** wraps all four password mutations (`auth.setInitialPassword`,
  `auth.changePassword`, `auth.requestPasswordReset`, `auth.resetPassword`) and adds
  three error-code predicates. Games pin the SDK exactly; there is no caret to carry
  you onto it.

See **[Sign in](/management-api/authentication)** and
**[Error codes](/overview/error-codes)**.

## 2026-08-20 (email)

**ck-api v1.53.0 — transactional email is actually sent**

- **Magic links, email confirmations and password resets now arrive.** Sending was
  switched off on every tier before this release, so every flow that depends on the
  player reading an email could be started and never completed. They are sent from
  `noreply@crowdedkingdomstudios.com` on dev, test and production.
- **This is what makes the bypass removal below survivable**, and the order matters:
  an account the bypass created has no password, and a magic link is the way back
  into it.
- **A hard bounce or a spam complaint suppresses an address**, and a later successful
  delivery clears only a *transient* bounce. If a player reports never receiving
  anything, a bad address earlier in that address's history is the first thing to
  check rather than the last.
- No schema change: no field was added, removed or renamed.

## 2026-08-20

**BREAKING — the dev sign-in bypass is gone from every tier**

- **`devLogin` is deleted**, and so is the **`devToken`** field on `requestLoginLink`.
  Neither exists on dev, test or production; there is no environment in which
  authentication is weaker than production. `devLogin` returned a session for any
  address with no proof of ownership, and `devToken` put the emailed one-time token in
  the response body.
- **Use `login` / `register` instead.** Email + password has existed throughout and is
  a first-class permanent method, not a fallback: any page that described this platform
  as passwordless was wrong.
- SDK wrappers were removed in **CrowdyJS 15.0.0** and **CrowdyCPP 0.26.0**. The Unreal
  SDK's `DevLogin` entry point and its **Dev Login** Blueprint node have nothing to call
  in any build that still ships them.
- An account the bypass created has **no password**, so the bypass going away removes
  the only way it was ever signed into. Sign in with a magic link to that address, then
  `setInitialPassword` (above) to attach one.

## 2026-08-18

**BEHAVIOUR CHANGE — a player's free usage is a monthly trial, not an hourly allowance**

- **There is no hourly free allowance for a player any more.** It is zero. In its place
  each **(player, app)** pair gets a pooled **monthly trial** — 250,000 compute units
  by default — after which usage is charged to the player's wallet. An hourly figure
  made a small mod permanently free, which is not what a trial is for; a monthly pool
  is spendable in one afternoon or across a month, and it is the same total either way.
- **Read the allowance rather than assuming it.** `billingRateCard(scope:)` carries the
  per-metric free monthly and free hourly figures alongside the price. A tier's card is
  data an operator can correct, so a figure quoted in a client is a figure that will be
  wrong.
- **Read the unit as well as the price.** A rate is a price *and* a unit
  (`unitLabel` / `unitQuantity`), and they are one number: `20c per GiB-month` and
  `20c per 100 MB-hour` are the same price and differ by four orders of magnitude in
  what they cost. ck-api v1.50.0 made a rate correction move both together.
- **Sub-cent usage no longer rounds up per metric.** It carries in whole micro-cents
  and rounds once across all metrics at the end of the hour. Without that, zero hourly
  free would have put a floor of roughly 60c–$1.20 a month on a player who does almost
  nothing.
- **A developer's markup is paid into the org wallet in the same transaction as the
  player debit** (ledger entry type `markup_payout`), instead of accruing to a balance
  nothing ever paid out from.
- The **org**'s own shared free allowance is a separate figure and is still hourly.
  Nothing above changes it.

## 2026-07-27

**BREAKING — one API origin, and customer-provisioned environments are retired**

> **Draft — the wording of this entry is under review.** It records a change that
> reached customers on 2026-07-27 and was never written down here, which is why an
> integrator could still find a five-step provisioning recipe in these docs a month
> later.

- **The Management API and the Game API are two surfaces of one origin**, and one
  server answers both. The separate management service was absorbed on 2026-07-27 and
  its repository archived. `management-api.graphql` is now that unified SDL — it is the
  same schema `game-api.graphql` describes, published under both names because the
  guides are split that way. Base URLs are per **tier**, never per organization.
- **The customer-provisioned environment surface is gone from the published SDL**:
  `environmentDatacenters`, `environmentFlavors`, `environmentQuote`,
  `createEnvironment`, `orgEnvironment`, `linkAppToEnvironment`,
  `redeployEnvironment` and `environmentRedeployPlan`. Both classes went with it — the
  multi-VM **dedicated** stack and the single-VM **developer sandbox**
  (`environmentClass: "dev_single"`). They were **retired without replacement in that
  form**; there is no per-tenant stack to provision and no API for one.
- **What to use instead: `publishAppToShared`.** Every app runs on the tier's shared
  platform, scoped by its `appId`. It has been in the published SDL since this
  changelog began, so this is a surface being removed rather than a capability
  arriving: publishing is free under your org's app-slot quota
  (`platformConfig.freeAppsPerOrg`, default 3) and metered against the org wallet
  beyond it. Read the app's `gameApiUrl` / `deploymentTarget` before a player joins,
  and discover the tier's origin from `platformConfig.sharedGameApiUrl` rather than
  hard-coding it. See **[Shared environment & billing](/management-api/shared-environment)**.
- **This is not a deprecation window.** The fields are absent, so a call naming one
  fails to validate against the schema rather than returning a deprecation warning. If
  you built against them, `publishAppToShared` plus the app's routing fields is the
  whole migration — there is no per-component flavor, scaling bound or datacenter
  choice to carry across, because there is no stack to size.
- Customer-provisioned environments stay retired; every app uses the shared
  platform (`publishAppToShared`). Contact Crowded Kingdoms if you need
  enterprise isolation.

## 2026-07-24

**Game API v0.21.0 + CrowdyJS 12.2.0 + CrowdyCPP 0.15.0 — app-scoped active player-count events (additive)**

- New `gameModelActivePlayerCount(appId)` snapshot returns the best-known
  app-wide gameplay-session count plus `status` (`FRESH` / `PARTIAL` /
  `UNAVAILABLE`), nullable `observedAt`, and `revision`. Only `FRESH` is
  authoritative; missing telemetry is never silently reported as an
  authoritative zero. Requests require a bearer app-scoped token matching
  `appId`.
- New best-effort, post-observation
  `gameModelActivePlayerCountChanged(appId)` subscription publishes
  `previousCount`, `currentCount`, `delta`, `revision`, and `observedAt`.
  Consumers deduplicate by revision and re-query the snapshot on startup,
  reconnect, or a revision gap.
- The gauge counts active app-scoped gameplay sessions, not distinct users,
  actors, game-model sessions, or per-server load. Explicit disconnect or
  deauthorization, token expiry, and inactivity expiry remove a session;
  abandoned sessions can linger for roughly 120 seconds plus observation
  latency, and brief reconnect overlap can transiently count twice.
- Automations can use
  `gameModelUpsertAutomationTrigger(onEvent: "player_count_changed")`.
  Runs receive `previous_player_count`, `current_player_count`,
  `player_count_delta`, and `player_count_revision`; event values override
  same-named static params. `debounceMs` uses trailing-edge coalescing, while
  model-event filters are invalid. Existing autonomous-function guards,
  budgets, circuit breakers, and metering still apply.
- CrowdyJS exposes `client.gameModel.activePlayerCount(appId)` and
  `client.gameModel.activePlayerCountChanged({ appId }, handlers)`.
- CrowdyCPP exposes typed `gameModel().activePlayerCount(appId)` sync/async
  reads and `gameModel().activePlayerCountChanged(appId, callbacks)` over its
  GraphQL subscription client.

See [Game Models → Active player count](/exec/from-the-legacy-engines#calling-it-from-clients)
and [Autonomous processes → Player-count changes](/exec/from-the-legacy-engines#timers-and-triggers).

## 2026-07-24

**Game API `v0.20.0` — ensured containers and `$self_container_id`**

Additive Game API release for game-model developers:

- New **`gameModelEnsureContainer`** mutation: an atomic get-or-create for
  game model containers keyed by an opaque, caller-chosen **`bindingKey`**
  (scoped to app + type + session). N concurrent callers converge on one
  container without client-side leader election. Returns the container plus a
  `created` flag; creation-only inputs (`displayName`, `properties`, …) are
  ignored when the container already exists. See
  [Ensured containers](/exec/from-the-legacy-engines#state).
- `GmContainer` exposes the new nullable **`bindingKey`** field, and
  `gameModelContainers` accepts a `bindingKey` filter.
- New **`$self_container_id`** system parameter available in model function
  bodies, policy `condition` expressions, and notification `args`
  expressions — it names the container the expression runs against and cannot
  be spoofed by caller-supplied params. See
  [Model-driven notifications](/exec/from-the-legacy-engines#realtime).

Schema change is additive only (nullable column + partial unique index); no
realtime wire or Replication API impact.

## 2026-07-24

**Agentic Crowdy Studio — historical development rollout (superseded)**

> **Historical.** The version numbers in this entry describe the July 2026
> development train. They are **not** the live stack. Current CrowdyJS:
> `npm view @crowdedkingdoms/crowdyjs dist-tags`.

The coordinated development stack at that time was: environment release
**`v0.1.94`** with Game API **`v0.19.16`**, Management API
**`v0.1.193-dev`**, CrowdyJS **`12.0.0`**, the matching Blocks with Friends
bundle, and these public docs. It was a **development** rollout—not
production or general availability—and did not authorize unattended
real-money activity.

- OpenRouter now uses the stable streaming
  **`/api/v1/chat/completions`** transport, not the Responses beta. Requests
  enforce `require_parameters`, ZDR, `data_collection: "deny"`, no plugins, and
  no unsafe fallback. Multi-tool provider rounds are rejected or serialized
  locally; every tool name, input, and output remains strictly validated
  against the local pinned descriptor.
- The allowlisted development model is **`openai/gpt-oss-120b`** because its
  tool endpoint supports ZDR. Model, request/token/cost caps, and usage remain
  platform allowlisted and funded. The provider key remains encrypted and
  server-only.
- Sanitized live evidence passed Ask's expected exact response; Build
  `workspace.file.read`; checkpointed `workspace.file.patch` with a source
  revision advance; and an agent-edited draft compile after ordinary platform
  ABI boilerplate was added.
- Play completed a bounded `game.observe` dispatch/result and dispatched
  `game.control.move`. Human input then revoked the lease and preempted the run;
  a late success from the old context was rejected with
  `AGENT_CONTEXT_STALE`.
- The deployed BWF bundle, visible takeover banner, and offline/local Stop
  browser gates passed.
- **Stabilization train (historical):** `v0.1.94` was the final tracked
  environment manifest for that July 2026 train. Intermediary direct-ingest
  manifests used during stabilization were backfilled into release history and
  are not separate supported targets. **Do not redeploy from this entry** —
  use `deployed-versions.sh` for what is live.

The public record deliberately excludes account identifiers, session/tool IDs,
credentials, content hashes, secret values, and provider bodies.

## 2026-07-23

**Development preview — Agentic Crowdy Studio (CrowdyJS 12, Game API,
Management API, Blocks with Friends)**

This coordinated contract is implemented on development branches and reflected
in the downloadable development schemas. It is **not a production deployment or
general-availability announcement**. The feature remains disabled/killed by
default, and this preview does **not** authorize production, unattended
real-money activity, wallet actions, or broad autonomous gameplay.

- **CrowdyJS 12 (breaking greenfield agent contract):** adds
  `@crowdedkingdoms/crowdyjs/agent` and `/player-host`, while
  `/crowdy-studio` gains the integrated Ask/Build/Play dock.
  `client.crowdyStudioAgent` is the typed app-token Game API transport for
  durable replay/ack, epochs, exact approvals, leases, heartbeat, tool results,
  and reconnect. The immutable `crowdy.agent-tools/1` registry, execute-once
  browser dispatcher, checkpoint-aware project controller, and
  `crowdy.player-host/1` contracts contain no provider key, raw GraphQL
  executor, DOM driver, shell, fetch, UDP escape hatch, or client-mod bridge.
  Existing manual Studio mounts remain unchanged when `agent` is omitted.
- **Game API Agent GraphQL:** adds five owner/app queries, 15 idempotent control
  mutations, and the ordered `crowdyStudioAgentEvents` subscription under the
  `crowdyStudioAgent*` prefix. Durable sessions/runs/events/tool calls,
  approvals, workspace/Play leases, checkpoints, budgets/usage, client epochs,
  provider orchestration, policy freshness, and stable `AGENT_*` errors live in
  the Game API. The pilot registry advertises only implemented,
  policy/mode/host-filtered tools and separately requires
  `use_studio_agent`; live deploy, destructive, trust, economic, and
  irreversible work remains exact-human-approval gated.
- **Management policy GraphQL and S2S:** adds app reads
  `crowdyStudioAgentPolicy`, `crowdyStudioAgentEffectivePolicy`,
  `crowdyStudioAgentUsage`, app mutation `setCrowdyStudioAgentPolicy`, and
  operator `cpCrowdyStudioAgentPlatformPolicy`,
  `cpSetCrowdyStudioAgentPlatformPolicy`, and
  `cpSetCrowdyStudioAgentAppKill`. Platform/app model, tool, mode, risk,
  budget, privacy, retention, and kill layers publish the nested
  `crowdy.studio-agent-policy/1` replica contract; sanitized terminal usage
  returns through `crowdy.studio-agent-usage/1`. Missing/stale policy fails
  closed. `use_studio_agent` is app-only, separately grantable, and not in the
  default tier. The pilot is platform-funded and never debits a player wallet.
- **Blocks with Friends host:** adds a bounded `BwfPlayerHostAdapter`,
  observation builder, exact generic command router over the same typed intent
  services used by humans, synchronous input/death/offline takeover, and an
  accessible external lease/Pause/Stop banner. Observations expire and are
  bounded; commands bind observation/host/entity revisions. High-risk
  grid/trust/commerce and PvP actions remain unadvertised.
- Public guides now cover the
  [player/SDK flow](/crowdyjs/agentic-crowdy-studio),
  [game-host boundary](/application-api/agentic-crowdy-studio), and
  [Management app policy](/management-api/agentic-crowdy-studio-policy).

**CrowdyJS 11.1 + Blocks with Friends: resizable Crowdy Studio**

- Crowdy Studio now fills and observes its host element, relayouts Monaco when
  a split pane changes size, and responds to container width instead of the
  whole browser viewport.
- Blocks with Friends embeds it as a resizable right-hand desktop dock with a
  live game viewport, focus-scoped game/editor input, and a full-screen
  narrow-screen fallback.
- Source still autosaves independently from runtime. Creators explicitly choose
  **Test draft** or **Deploy live** before SERVER or CLIENT changes compile and
  apply; this release adds no auto-deploy and changes no GraphQL schema.

**CrowdyJS 11 + Game API: Crowdy Studio rename**

- New private Game API project storage separates autosaved SERVER/CLIENT
  source from immutable compile versions. Projects use optimistic revisions;
  personal-library files stay owner-only; studio common files are immutable
  and copy into projects by value.
- Final Game API roots are `crowdyStudioProjects`, `crowdyStudioProject`,
  `crowdyStudioProjectCreate`, atomic `crowdyStudioProjectSave`,
  `crowdyStudioProjectSaveMetadata`, `crowdyStudioProjectSaveFiles`,
  `crowdyStudioProjectSetArchived`, `crowdyStudioLibraryFiles`,
  `crowdyStudioLibrarySave`, `crowdyStudioLibrarySetArchived`,
  `crowdyStudioCommonFiles`, `crowdyStudioCommonPublish`,
  `crowdyStudioProjectImportFile`, and
  `crowdyStudioProjectCreateFromModules`. Project, library, common-file,
  input, and enum schema types now use `CrowdyStudio*`; the `playerCompute*`
  deployment/runtime surface is intentionally unchanged.
- CrowdyJS `11.0.0` exports `mountCrowdyStudio` and
  `CrowdyStudioController` from
  `@crowdedkingdoms/crowdyjs/crowdy-studio`; the project provider is
  `client.crowdyStudio`. Crowdy Studio adds cloud autosave/conflicts, project
  file CRUD, My Library/Common Files, target-aware Monaco/fallback editors,
  authoritative rustc markers, full-stack deploy/pairing, Runs/Logs/Invoke,
  wallet/quota status, and truthful server+client stop behavior.
- The v10 `mountModStudio`, `ModStudioController`,
  `client.playerCodeProjects`, `mod-studio` package subpath, and
  `playerCodeProject*` / `PlayerCodeProject*` GraphQL names are removed, not
  deprecated. That authoring surface was still greenfield, so there are no
  legacy aliases to preserve.
- Blocks with Friends embeds the accessible Crowdy Studio, passes authoritative
  grid bounds and target-specific permissions, and seeds its first-party
  entrypoints into the common-file catalog.

**CrowdyJS 9.0.0: browser-local Rust authoring**

- CrowdyJS `9.0.0` is published. Blocks with Friends dev and test use it and
  load the Rust analysis worker, parser/grammar WASM, and generated platform
  symbol index as same-origin browser assets.
- This breaking major removes `languageServiceUrl` and `appToken` from
  `MountLiveCodingIDEOptions`. Monaco instead talks to a lazily loaded browser
  module worker over local LSP/JSON-RPC messages. Parser/grammar WASM and the
  generated platform symbol index are packaged assets; there is no public
  authoring endpoint, authoring token, or server language-service fallback.
- Syntax diagnostics, completion, hover, symbols, and workspace
  navigation are advisory. The worker is not rustc or rust-analyzer and does
  not provide borrow checking, complete trait/procedural-macro/build-script
  semantics, or a full Cargo build. **Deploy** still uses the authoritative
  server-side compiler.
- This migration changes no GraphQL field, SDL, or replication wire format.
  Dev and test now return HTTP 410 for a WebSocket Upgrade to the retired
  `/authoring-lsp` route. No production deployment is claimed by this entry.

## 2026-07-22

**Durable environment deployment progress (Management API)**

- `cpChangeOrder`, `orgEnvironment.deployProgress`, and destroy progress can
  now return read-only projected task/step progress for durable change orders
  instead of empty arrays. Recorded execution progress remains authoritative
  when available.
- Planned work remains `pending` until an outcome is observed or inferred.
  Fields unavailable for projected progress remain null, and identifiers
  should be treated as opaque.
- For projected step progress, `attempt` is `0` when no attempt or outcome has
  been observed or inferred, and `1` when an attempt or outcome has been
  observed or inferred.

**Machine-readable Game API permission metadata**

- The refreshed downloadable Game API SDL now publishes
  `@requiresPermission` metadata on permission-gated root fields. This makes
  existing authorization requirements discoverable to tools and agents; it
  does not change runtime authorization behavior.

## 2026-07-20

**Terrain grounding for engine agents + `chunk_get` repair (game-api v0.14.5)**

- `chunk_get` now works (its SQL had referenced a nonexistent column since
  Phase 3, so every call errored) and returns the dense voxel grid as
  `stateBase64` plus the game's opaque metadata blob as `chunkStateBase64`.
- New `crowdy-game-kit-sim` `terrain::TerrainCache`: cached, per-tick
  budgeted ground sampling over dense chunks (`ground_y(x, z)` — the
  server-side equivalent of a client ground scan), fail-soft on unloaded
  chunks and non-voxel games.
- The `mob-engine` and `npc-engine` templates (and Blocks with Friends'
  `bwf-mobs`) now walk agents ON the terrain instead of approximating
  height from nearby players — the approximation floated/flew mobs whenever
  players jumped or flew, and NPC heights froze at their seeded values.

**Redeploy dry run: preview what a release will do before running it**

> **Retired 2026-07-27** along with the rest of the customer-provisioned environment
> surface. `environmentRedeployPlan` is not in the published SDL. See the
> [2026-07-27 entry](#2026-07-27).

- New Management API query `environmentRedeployPlan(input)` — the DRY RUN
  of `redeployEnvironment`. Same input, read-only: it resolves the same
  target version and returns per-component version diffs (game-api, Buddy,
  base images), whether game-DB schema DDL applies or is skipped
  (`schemaWillApply` + `schemaGitRef`), Buddy artifact resolution, the
  exact pipeline tasks/steps the change order would run (enumerated
  through the real planner), and `blockers` — everything that would make
  the real mutation fail (active change order, missing flavors,
  non-deployable version) reported instead of thrown. Requires
  `view_environments` (the mutation still requires `manage_environments`).
- SDK coverage: CrowdyJS **8.15** (`client.environments.redeployPlan(input)`)
  and CrowdyCPP **v0.11.0** (`admin_().redeployPlan(input)`).

**Complete flow timelines: demand-driven compute runs always record**

- `wasm_module_runs` now records every demand-driven run — `invoke` and
  `event` entries, success or failure, each carrying its `flowId` — in
  addition to the existing init rows, failures, and circuit probes. Flow
  timelines (`gameModelFlow`) therefore show the compute leg of a
  cross-engine chain instead of only its Model/Automation legs. Healthy
  high-frequency ticks still aggregate into per-minute usage rather than
  one row per tick.
- `computeAppDiagnostics` gains `toolchainRustVersion` /
  `toolchainWasmOptVersion`: the compile-toolchain fingerprint of the
  replica that served the query (null when the toolchain is not
  provisioned). Skewed replicas compile correct but non-shared artifacts,
  so surfacing the fingerprint makes fleet drift visible from the studio.
  CrowdyJS **8.14.1** / CrowdyCPP **v0.10.1** select the new fields.

**Operator-editable platform compute ceilings (Management API)**

- New operator-only Management API surface: query `cpComputePlatformCeilings`
  and mutation `cpSetComputePlatformCeilings` read and patch the nine
  platform ceilings the Game API's `computeSetPolicy` clamps per-app compute
  policies against (`maxModules`, `maxTickHz`, `fuelPerTick`,
  `fuelPerInvoke`, `maxMemoryMb`, `maxRunMs`, `maxDbOpsPerTick`,
  `maxEgressMsgsPerMin`, `maxEgressBytesPerMin`). Patch semantics: omitted =
  unchanged, explicit `null` = clear the override (env/default bootstrap
  values apply), value > 0 = set. Requires `is_operator`; changes are
  audited. Both fields went with the legacy engines: see [policy and
  ceilings](/exec/from-the-legacy-engines#operations).
- Ceiling edits replica-sync to every game-api and take effect in the
  `computeSetPolicy` clamp within ~30 seconds — no game-api restart. The
  `COMPUTE_PLATFORM_MAX_*` environment variables remain bootstrap defaults.
- Game API behavior change (non-breaking): the `computeSetPolicy` ceiling
  clamp now reflects operator-set values, so the ceiling named in the
  `... exceeds the platform ceiling (N)` error can change over time.
- SDK coverage: CrowdyJS **8.14** (`client.operator.computePlatformCeilings()`
  / `setComputePlatformCeilings(input)`) and CrowdyCPP **v0.10.0**
  (`operator_().computePlatformCeilings()` / `setComputePlatformCeilings`)
  wrap the two fields with the same patch semantics.

## 2026-07-19

**Flow-correlation query + SDK sweep (CrowdyJS 8.13 / CrowdyCPP 0.9)**

- New Game API query `gameModelFlow(appId, flowId)`: stitch one flow
  correlation id into a single cross-engine timeline — the `gameModelEvents`
  rows, `gameModelAutomationRuns` and `computeModuleRuns` sharing the
  `flowId` minted at the entry edge, each array ordered by time ascending. A
  diagnostics surface gated by app-admin `manage_apps`; see
  [Tracing a flow](/exec/from-the-legacy-engines#operations). Partial indexes
  back the `flow_id` lookups on all three tables.
- CrowdyJS **8.13** / CrowdyCPP **0.9**: the default event/run selections now
  include `flowId`, and `gameModel.flow({ appId, flowId })` /
  `gameModel().flow(appId, flowId)` fetch the stitched timeline (parity 0
  missing). Older servers reject the new field/operation with a validation
  error — everything else keeps working.
- Kit invoke helpers treat `computeInvoke`'s typed **contract violation**
  (`BAD_REQUEST` "Invoke params violate …") as a gameplay verdict: `kitInvoke`
  resolves `{ success: false, errorMessage }` and engine invokes resolve
  `{ success: false, reason }` instead of throwing (new `isKitVerdictError`
  predicate in CrowdyJS).

**Compute fleet hardening: revision-guarded state, flow correlation, shared artifacts, lane codegen**

- State-blob writes are revision-guarded: the tick-lease holder always wins
  and a non-lease instance's stale `state_set` is dropped with an observable
  module-log warning — keep referee-critical records in Model, not the blob
  (see the new state-contract warning in
  [Compute Modules](/exec/from-the-legacy-engines#running-your-logic)).
- New `flowId` on `gameModelEvents`, `gameModelAutomationRuns` and
  `computeModuleRuns`: one correlation id per entry call, carried across
  `model_invoke`, event triggers and `emit_event` cascades — cross-engine
  flows ("what happened to this kill's reward") are now stitchable.
- `wasm_module_artifacts`: modules compile once per fleet; replicas fetch
  bytes by cache key instead of recompiling, and instances log a toolchain
  fingerprint at boot (`COMPUTE_EXPECTED_RUST_VERSION` turns skew into a
  loud error).
- `crowdy-compute lanes`: declare a fixed-size actor-lane layout once
  (JSON) and generate matched little-endian codecs for Rust, TypeScript and
  C++ — no more hand-packing the same bytes on every side.

**Container-change push, typed invoke contracts, optimistic-action kit**

- New subscription `gameModelContainerChanged`: post-commit, metadata-only
  container-change events (which container, which keys — pull the
  visibility-filtered state on receipt) with typeName/session filters,
  fanned out across API replicas. Replaces interval polling with
  pull-on-push; Blocks with Friends' NPC reconcile loop now rides it with a
  polling fallback for older servers.
- Compute invoke triggers may declare a typed **contract**
  (`contractJson`): declared params are validated pre-sandbox (structured
  `BAD_REQUEST` instead of a guest runtime error), contracts surface on
  `computeModuleTriggers`, and `crowdy-compute types` generates TypeScript
  wrappers from them.
- CrowdyJS **8.11** adds `gameModel.containerChanged(...)` and the
  `runOptimisticAction` kit helper (the packaged optimistic apply → referee
  invoke → confirm/rollback loop with actionId receipts); CrowdyCPP **0.8**
  mirrors with `crowdy::kit::run_optimistic_action` (parity 0 missing; the
  push stream is waived for native clients).

**Container query predicates, automation compute actions, event deltas**

- `gameModelContainers` gains `where` (up to 8 AND-combined property
  predicates, the automation-selector shape, type defaults honored) plus
  `limit`/`offset` paging; the compute host mirrors it as
  `containers_list_where` (SDK `0.1.5`).
- Automations gain `actionKind: compute_invoke`: bind a schedule/event/
  manual automation directly to a compute module's invoke export (trusted
  server path, `targetMode: global`) — the first-class home for cron-shaped
  compute work, replacing the marker-function pattern.
- `property_changed` event deliveries to compute modules now carry the
  `oldValue`/`newValue` delta.
- SDKs: CrowdyJS **8.11** / CrowdyCPP **0.8** expose the new arguments and
  fields (`containersWhere` convenience in CPP); older servers reject the
  new arguments — omit them and everything else keeps working.

**Compute SDK 0.1.4 — atomic world+model referee commits**

- New host call `model_invoke_with_world`: up to 16 voxel writes commit on
  the **same SQL transaction** as an `autonomousInvocable` Model function.
  A denied function touches no voxel; a failed voxel write rolls the Model
  commit back. Each write charges one data op.
- Blocks with Friends' `mine`/`place` referee moved onto the atomic call —
  the earlier compensation/refund ordering and its bounded loss windows are
  retired (action receipts remain for client retry idempotency).
- No GraphQL schema changes; see the
  [Compute host API](/exec/from-the-legacy-engines#world-and-platform-data) reference.

**Docs: the "self-reported vitals" client-trust pattern**

- [Choosing Game APIs](/exec/from-the-legacy-engines) now names the
  self-reported vitals pattern (client-committed survival stats under
  `owner_of_self`) with its four guardrails: clamp every write, gate
  restoration on consumed resources, never gate grants or competitive
  results on self-reported state, and move abuse-sensitive writes behind a
  compute referee (the expression language deliberately has no clock
  builtin, so Model invoke policies cannot express cooldowns).

**Choosing Game APIs + BWF/TMS authority dogfood**

- The canonical five-tier API guide now maps mechanics and genre starters to
  platform primitives, Model functions, automations, compute engines and
  client conventions.
- Compute SDK `0.1.3` adds app-scoped `model_invoke`, preserving Model
  transactions/events/notifications when a live referee commits durable
  results.
- CrowdyJS 8.10 / CrowdyCPP 0.7 add atomic inventory crafting and barter,
  including a hardened server-grant posture.
- BWF schema v6 moves craft/smelt/trade/chests/quests to atomic Model
  transactions and PvP/fishing/mine/place/rewards to compute referees.
- TMS now routes all battle actions, turns, enemy AI and outcomes through
  `tms-battle`; automations remain test fixtures only.

**Compute hardening complete -- measured limits, calibrated billing, failure containment, and the Model-vs-Compute guide**

Compute hardening for this release:

- Compute billing's deterministic equivalent is now **22M fuel per unit**
  instead of the earlier 28M placeholder.
- Failure handling covers compile rollback, fuel/watchdog/OOM/panic
  containment, circuit reset, 256 KB state rejection, deploy mid-tick,
  event cascade depth, and spend-cap pausing.
- Runtime fixes: trigger upserts no longer stack duplicate rows; tick-rate
  edits reload a live module; failed compiles restore the prior succeeded
  version.
- New [Model API vs Compute](/exec/from-the-legacy-engines) decision guide,
  measured engine policy-footprint table, and calibrated billing/limits
  prose.

## 2026-07-19

**Realtime + live-ops engines and the template registry -- the game-kit catalog complete (CrowdyJS 8.9.0, CrowdyCPP v0.6.0)**

Wave 3 closes out the 30-abstraction game-kit catalog with the realtime/
competitive set (all additive):

- **New GraphQL surface**: `computeTemplates` +
  **`computeDeployTemplate`** — the platform's engine-template registry.
  Deploy any canonical engine by NAME (source-hash-deduped, triggers bound,
  enabled in one call); `moduleName` runs parameterizations side by side.
  SDK sugar: `client.compute.deployTemplate(...)` and
  `kit.deploy(blueprints, { engines: [...] })`.
- **Kit crates**: `kit-play` gains `abilities` (cast books, sub-stepped
  projectiles, AoE falloff) and `timing` (checkpoints/laps/ghost tracks);
  `kit-sim::zones` gains shrinking circles (BR schedules with
  warning/shrink/settle events).
- **Engine templates**: `abilities-engine` (AbilityDef-driven casts,
  type-94 events), `movement-warden` (observe/flag envelopes, type-95),
  `territory` (capture/decay/siege/income, type-96), `racing` (server-timed
  laps, auto-boarded results, ghost replays, type-97) + `possession` (the
  authoritative ball), `liveops-scheduler` (window modifiers on the compute
  bus) — plus the `arena-blitz` (G6) and `zone-rush` (G14 BR-lite)
  acceptance examples.
- **CrowdyJS 8.9.0 / CrowdyCPP v0.6.0**: new `kit.abilities` / `movement` /
  `territory` / `racing` / `liveops` / `moderation` / `telemetry` surfaces,
  the `kit.loot` engine path (pity rolls), liveops/moderation/telemetry
  blueprints, and event types 94–98 with parsers in both SDKs. Everything
  capability-detected; the movement warden observes and flags only — it
  never corrects (client prediction is untouched).

## 2026-07-19

**Session-genre engines -- kit-play completion, kit-econ, six new engine templates, and SDK surfaces (CrowdyJS 8.8.0, CrowdyCPP v0.5.0)**

Wave 2 of the game-kit program brings the session genres to the paved road
(all additive):

- **Kit crates**: `crowdy-game-kit-play` completes with `turns` (initiative,
  timeouts, simultaneous reveal), `score` (authoritative win conditions),
  and `cards` (server-held hidden hands, seeded shuffles);
  `crowdy-game-kit-ai` adds flow fields, a path cache, and budgeted
  turn-game movers; new **`crowdy-game-kit-econ`** ships order-book markets,
  server-computed standings, production chains with offline catch-up, and
  pity-timer loot. All allowlisted + vendored.
- **Engine templates**: `match-engine` (server-driven lifecycle over
  MatchMeta), `deck-engine` (true hidden information), `instance-engine`
  (private world slices, seeded runs), `director` (wave schedules, boss
  phases, party scaling), `matchmaking` (rating buckets, party blocks,
  compute-event handoff to matches), `market-engine` + `board-engine`
  (escrowed order books; tie-aware server rankings with season snapshots),
  and the `minigame` invoke-loop scaffold — plus playable examples per
  genre: `card-duel`, `dungeon-run`, `tower-defense`, `gacha-shrine`,
  `idle-factory`. The Tactical Model Simulator's enemy phase + outcome
  authority moved into a `tms-battle` compute referee (kit-ai).
- **CrowdyJS 8.8.0 / CrowdyCPP v0.5.0**: engine paths on
  `kit.matches`/`kit.decks`/`kit.leaderboards`, new
  `kit.instances`/`kit.director`/`kit.matchmaking`/`kit.minigames`,
  `kit.economy.orderBook`, quests FTUE tutorial sequencing, and reserved
  event types 91 (turn) / 92 (score) / 93 (proposal) with parsers in both
  SDKs. Everything capability-detected — model-only deployments keep their
  behavior.

## 2026-07-19

**Compute Engines -- the game-kit crate family, engine templates, and SDK engine surfaces (CrowdyJS 8.7.0, CrowdyCPP v0.4.0)**

Server-side game engines become a paved road (all additive):

- **Three new platform-vendored kit crates** join `crowdy-game-kit-core` on
  the module dependency allowlist: **`crowdy-game-kit-ai`** (budget-capped
  A* over a `CostProvider`, steering behaviors, FSM + JSON behavior-tree
  interpreter), **`crowdy-game-kit-sim`** (deterministic day cycle, weather
  fronts, resource nodes, timestamp growth/farming, wave schedules, rule
  zones), and **`crowdy-game-kit-play`** (the combat referee: presence-based
  hit validation, damage pipeline, kill credit, contact damage).
- **Engine templates** — deployable, data-driven reference engines in
  `compute-examples/engines/`: `npc-engine` (behavior-tree agents + pets),
  `mob-engine` (pooled spawns, aggro/leash/packs, refereed `attack_mob`),
  `world-engine` (weather + nodes + farming). The CLI scaffolds a copy with
  `crowdy-compute new <name> --engine <npc|mob|world>`; a `pets` example
  ships alongside the original five. New docs page:
  [Compute engines](/exec/from-the-legacy-engines#running-your-logic).
- **CrowdyJS 8.7.0** — engine kit surfaces: the `kit/wire` pose/lane
  registry (`engineLanes()`, `enginePoseCodec`, type-77/90 event parsers),
  `kit.mobs`, `kit.pets`, `kit.combat.attackRouted`, `kit.worldsim.forecast`,
  `kit.npcs.overlayLivePoses`, and per-session engine capability detection
  (`kit.engines`) so the same client code runs on model-only deployments.
- **CrowdyCPP v0.4.0** — the same surfaces in C++ (`crowdy/kit/wire.hpp`,
  `kit.mobs()`, `kit.pets()`, `attackRouted`, `forecast`), parity-tracked
  against CrowdyJS.

## 2026-07-18

**Compute Modules -- developer tooling: crowdy-compute CLI, game-kit utility crate, examples + tutorial**

The compute developer experience grows a paved road (all additive):

- **`crowdy-compute` CLI** (in the `compute-examples` repository folder):
  `new` scaffolds a module crate, `check` mirrors the deploy validation
  locally (plus a real `wasm32-wasip1` build when a toolchain is present),
  `deploy` runs the full upsert → compile-wait → triggers → enable flow
  idempotently, `watch`/`invoke`/`status` cover the observe loop.
- **`crowdy-game-kit-core`** — a platform-vendored Rust utility crate for
  module authors: durable-state harness, actor-pose wire codecs, chunk math,
  player presence, cadence helpers, event framing, invoke routing, seeded
  RNG. Add `crowdy-game-kit-core = "0.1.0"` to your module's dependencies.
- **SDK `0.1.2`** adds two host functions: `container_get_batch` (up to 32
  containers + properties in one data-op) and `actors_list_radius` (a chunk
  box of actors in one call), plus a native test-host shim so module crates
  can `cargo test` off-platform.
- **Five runnable examples** (tick-counter, scoreboard, npc-pathfinder,
  world-weather, mini-game) and a new
  [Compute tutorial](/exec/from-the-legacy-engines#running-your-logic) — zero to a live module in
  under 30 minutes.

**Game API -- Compute Modules: server-side Rust/WebAssembly logic (additive)**

The Game API gains **[Compute Modules](/exec/from-the-legacy-engines#running-your-logic)** — studios
write Rust, deploy the source through GraphQL, and the platform compiles it to
WebAssembly and runs it server-side, sandboxed and fuel-metered:

- **New GraphQL surface (additive):** mutations `computeUpsertModule`,
  `computeDeployVersion`, `computeSetModuleEnabled`, `computeDeleteModule`,
  `computeUpsertTrigger`, `computeDeleteTrigger`, `computeSetPolicy`,
  `computeInvoke`; queries `computeModules`, `computeModule`,
  `computeModuleVersions`, `computeModuleTriggers`, `computeModulePolicy`,
  `computeModuleRuns`, `computeModuleStats`, `computeModuleLogs`,
  `computeAppDiagnostics`. Full signatures in the
  [GraphQL reference](/application-api/reference/graphql-overview).
- **Triggers:** fixed-rate ticks, model/compute event subscriptions, and
  client-callable invoke exports (synchronous RPC via `computeInvoke`, gated by
  the same authority-policy trees as model functions).
- **Host API:** typed, app-scoped access to game-model data, app state blobs,
  chunks/voxels/actors, and replication emits that arrive on the existing
  `udpNotifications` stream — see the
  [Compute host API reference](/exec/from-the-legacy-engines#world-and-platform-data). Clients need no
  changes.
- **Permissions:** two new org permission keys — `manage_compute` (authoring)
  and `view_compute_diagnostics` (monitoring). Org owners hold both by
  default; existing `manage_apps` grants are unaffected.
- **Billing:** three new shared-environment usage metrics with free hourly
  allowances — `wasm_compute_units`, `wasm_egress_msgs`, `wasm_egress_bytes`
  (see [Shared environment](/management-api/shared-environment)). Rates are
  placeholders pending load-test calibration.
- The management UI app dashboard gains a **Compute** tab (author, deploy,
  watch compiles, monitor runs) driven by the same public API.

No existing schema fields, wire messages, or behaviors changed.

**Game API v0.13.13 -- invoke policy denials return results; `userAppState` round-trip fix**

Two consumer-facing behavior fixes in `gameModelInvoke` and the per-user app
state store (no schema shape or wire change):

- **Invoke policy denials are results, not errors.** A `gameModelInvoke`
  rejected by the function's invoke policy (`owner_of_self`, `condition`,
  `is_host`, ...) now resolves with `success: false` and an `errorMessage`,
  and writes a failure event visible in `gameModelEvents` — matching the
  documented kit contract ("authority denials are not exceptions — check
  `success`"). Scope violations (an `invokeScope: "server"` function called
  without app-admin rights) still throw `FORBIDDEN`. If your client caught
  `FORBIDDEN` to detect gameplay denials, check `success` instead;
  `@crowdedkingdoms/crowdyjs@8.4.6` and CrowdyCPP handle both server
  generations transparently in their kit helpers.
- **`updateUserAppState` stores what you send.** The mutation now decodes its
  base64 `state` input before storage, so `userAppState` / `userAppStates`
  return exactly the base64 that was written. Previously reads returned a
  double-encoded value; rows written through older servers return the correct
  encoding after their next write.

**CrowdyJS 8.4.5 / 8.4.6 (npm)** — `kitInvoke` maps `FORBIDDEN` policy
denials from older Game API builds onto the documented
`{ success: false, errorMessage }` result (8.4.6 republishes 8.4.5 with the
runtime `VERSION` constant synced).

**CrowdyCPP v0.1.0 -- initial public release of the native C++ SDK**

[CrowdyCPP](https://github.com/CrowdedKingdoms/CrowdyCPP) is the official
portable C++ SDK (C++20, CMake, Linux/Windows/macOS), now documented in the
new [CrowdyCPP](/crowdycpp/intro) docs tab:

- **Native UDP replication.** Unlike browser-first CrowdyJS, replication goes
  directly to the replication servers over the
  [Replication API wire protocol](/replication-api/wire-formats) — zero-copy
  framing, HMAC-signed sends, verified receives, automatic token refresh and
  reconnect. See [Replication client](/crowdycpp/replication-client).
- **Full GraphQL surface parity with CrowdyJS** (same domains, two-token
  model, and error codes), a [WorldSession](/crowdycpp/world-session) layer
  mirroring World Stores, and the full 15-layer
  [Game Kit](/exec/from-the-legacy-engines#running-your-logic) with blueprint equivalence — worlds
  deployed from either SDK are playable from both.
- **Engine-wrappable by design**: pluggable HTTP/crypto/clock/log interfaces
  and a thread-free manual-pump mode for engine plugins. See
  [Engine integration](/crowdycpp/engine-integration).

SDK-only: no schema or wire change; servers need no changes.

## 2026-07-18

**Game API v0.13.12.2 + CrowdyJS 8.4.1 -- schema hygiene + plot owner-mirror kinds (additive)**

A description-only hygiene pass on the Game API schema (no wire, DDL, or
behavior change) plus a small CrowdyJS Game Kit patch:

- **`ActorUpdateResponse` / `VoxelUpdateResponse` are formally marked
  legacy.** These `UdpNotification` union members are never emitted — the
  game server retired their dedicated opcodes; an applied update arrives as
  your own `*Notification` self-echo and failures arrive as
  `GenericErrorResponse`. Their type descriptions, the union description,
  and the [UDP proxy guide](/application-api/graphql-udp-proxy-api) now say so
  explicitly, and the guide's example subscription no longer selects them.
  They remain in the union for backward compatibility and will be removed in
  a future major version.
- **Deprecation reasons now carry removal dates** (per the agent-readiness
  checklist): the offset-pagination `limit`/`offset` args on
  `voxelUpdateHistory`/`gameModelEvents` (and their `*Connection` variants,
  where they are ignored) state removal no earlier than 2027-01-01.
- **CrowdyJS 8.4.1**: `plotBlueprint` gains `ownerIdKind: 'int' | 'string'`
  — string owner mirrors (the Blocks-with-Friends convention) now work with
  kit plots: guards compare via `to_string($caller_user_id)`, buying writes
  the owner as a string, and `""` is the for-sale sentinel. The bundled
  schema/reference pick up the hygiene descriptions.

Published SDL + GraphQL reference regenerated. Requires nothing — additive
documentation; clients need no changes.

## 2026-07-18

**CrowdyJS 8.4.0 -- World Stores: SDK-managed game state (additive)**

A new opt-in layer, `@crowdedkingdoms/crowdyjs/stores`, moves the client-side
bookkeeping every game hand-writes (actor registries, pose codecs, chunk
caches, chat rings, host polling — ~1,600+ LOC in the reference MMO) into the
SDK as typed, queryable, source-of-truth stores fed by ONE shared
`udpNotifications` subscription:

- **Codecs**: `StateCodec<T>` with `jsonCodec` / `textCodec` / `rawCodec` and
  `structCodec` — a declarative fixed-layout binary DSL for replication
  state (the 48-byte pose in ~10 lines). Developers register their custom
  types + encoders/decoders once; stores speak typed values everywhere.
- **`session.self`** (LocalActorStore): minted + persisted actor uuid, typed
  state, a **5 Hz send loop** with send-on-change dedup + periodic
  keyframes, and queryable `lastSent` / `lastAck` (the applied self-echo) /
  `lastError` / `status`.
- **`session.actors`** (RemoteActorStore): decode-once registry with
  self-echo filtering, timestamped sample history for interpolation,
  read-time staleness + reaping, join/update/leave events, and **lanes**
  (players vs mobs from one stream).
- **`session.errors`**: `GenericErrorResponse`s attributed to the tracked
  sends that caused them (per-actor lookup, ring buffer).
- **`session.chunks`** (ChunkStore): deduped `getChunksByDistance` loading
  with automatic sparse-voxel-state hydration, realtime `voxelUpdate` merge,
  typed voxel/chunk-state codecs, optimistic `setVoxel`, and the
  deterministic-worldgen write-back pattern (`onMissing` + throttled queue).
- **Messaging**: `channelInbox` (per-channel typed history — inbound channel
  fan-out at last), `actorInbox` (typed direct messages), `events`
  (per-eventType codecs for client/server events + `lastEvent`).
- **Durable**: `host` (heartbeat tracker), `save` (typed app save blob with
  debounced autosave), `avatar` (typed public/private/app state), `model`
  (ContainerMirror — typed game-model snapshots with notify-to-pull channel
  binding).

Ergonomics: **compile-time toggles** — the core client never imports the
layer (`"sideEffects": false`; unimported stores tree-shake away) and the
session's TypeScript type is conditional on the config, so unconfigured
stores don't exist. **Background-tab safe** — writes ride unthrottled
WebSocket events; timer-driven work runs on an injectable `Ticker` with a
`workerTicker()` (dedicated Web Worker, exempt from background-tab timer
throttling). SDK-only: no schema or wire change. See
[CrowdyJS → World Stores](/crowdyjs/stores).

## 2026-07-18

**CrowdyJS 8.3.0 -- Game Kit genre layers (additive)**

The Game Kit grows from four building blocks to a genre-covering catalog —
eleven new layers, each a blueprint builder + typed runtime helper, all pure
composition over the existing GraphQL surface (no schema change):

- **Economy** (`economyBlueprint` / `kit.economy`): multi-currency wallets,
  atomic shop buys, `$self_owner_id`-pinned escrow trades and player market,
  optional restock automation. Trusted mints default to server scope.
- **Progression** (`kit.progression`): xp/levels via the `fn:` curve-helper
  pattern, skill prerequisite chains, threshold achievements, host-gated
  rating for match results.
- **Loot** (`kit.loot`): weighted tables unrolled into seed-driven expression
  chains at build time, atomic single-claim grants, event-triggered pooled
  drops.
- **Quests** (`kit.quests`): event-automation progress, atomic
  claim-into-stack+wallet, cron daily resets.
- **Combat** (`kit.combat`): server-side damage/death, status-effect ticks
  via the selector-join pattern, `turnBased` / `hostSynced` / `reviveGroup`
  options.
- **Matches** (`kit.matches`): session-backed lobbies/rounds/turns/scores
  with a per-match notification channel (notify-to-pull; `onMatchChanged`)
  and counter-based turn ticks.
- **Decks** (`kit.decks`): hidden hands via owner-visibility properties (the
  two-property reveal trick) and shuffle-by-position automations.
- **World simulation** (`kit.worldsim`): day/night clock with a spatial
  notification, regenerating nodes, crops, host-read wave counters.
- **Social** (`kit.social` + `guildBlueprint`): parties/guilds/chat over
  teams + channels, grid territory grants, and a composite guild-hall + bank
  blueprint.
- **Leaderboards** (`kit.leaderboards`): trusted keep-best submits,
  client-side ranking, cron season rolls.
- **Monetization** (`kit.features` + `featureGate`): feature keys, tier
  grants, and `*policyExtra` gating options on the plot/lock builders.

Cross-cutting: `blueprints.ts` split into per-concept modules (import paths
unchanged), shared `KitTrustedAuthority` / `ownerIdKind` conventions, and a
new pattern guide (simulation tiers, notify-to-pull, timers without a clock,
hidden information, anti-cheat checklist). See
[CrowdyJS → Game Kit](/exec/from-the-legacy-engines#running-your-logic) and the expanded
[genre map](/exec/from-the-legacy-engines#running-your-logic). Requires
`cks-game-api` v0.13.12.1+.

## 2026-07-18

**Game API -- permission-read builtins + selector permission predicates (additive)**

Game-model logic can now **read** the runtime grid ACL and grid layout,
completing the read+write loop that permission effects opened:

- **Six new expression builtins**, usable in mutations, return expressions,
  notification args, permission-effect expressions, and policy `condition`
  rules: `has_grid_permission(user, key[, grid])`,
  `grid_at(cx, cy, cz[, mode])` (overlap modes `first` | `smallest` |
  `largest`), `has_chunk_permission(user, key, cx, cy, cz[, mode])`,
  `grid_contains`, `grid_min`, `grid_max`. Reads are app-scoped, cached per
  invocation, charged 25 gas per uncached lookup, and observe grants applied
  by the same invocation's permission effects (read-your-writes).
- **Automation selector permission predicates**: `selfPermissionWhere` /
  `candidatePermissionWhere` filter automation targets by whether the user
  behind a container has/lacks a grid permission (owner- or property-derived
  user id; literal, property-derived, or any-grid scope) — one batched ACL
  query per predicate. Validated at `gameModelUpsertAutomation` time.
- Upload static analysis warns on wrong builtin arity, invalid `mode`/axis
  literals, and unknown permission keys.

Read-only feature: no schema migration and no wire change. See
[Game Models → Reading permissions from expressions](/exec/from-the-legacy-engines#running-your-logic)
and [Autonomous processes → Permission predicates](/exec/from-the-legacy-engines#running-your-logic).
CrowdyJS 8.2.0 ships the matching Game Kit surface (`plotBlueprint`,
chunk-permission lock authority, typed selector predicates). Requires
`cks-game-api` v0.13.12+.

## 2026-07-17

**Game API -- model permission effects (additive)**

Game-model functions can now **write runtime grid permissions** as declared,
transactional effects. A new `permissionEffects` array on
`gameModelUpsertFunction` / `gameModelSeed` functions declares grants/revokes
(`{ action, permissionKeys, userExpression, gridIdExpression,
ttlSecondsExpression? }`) that apply **in the same transaction** as the
function's property mutations — "pay gold AND get plot access" is one atomic
invoke, immediately enforced by the replication layer on movement/voxel writes.
Details:

- Expressions are compiled server-side and evaluated in the invocation context;
  the system params `$caller_user_id`, `$current_turn_user_id`,
  `$self_owner_id`, and `$session_id` are now injected into **function-body**
  evaluation as well (previously policy `condition` expressions only) and
  cannot be spoofed by same-named caller params.
- Effects are capped at 4 per function, gas-charged, validated against the
  `runtime_permissions` catalog, and require the grantee to hold app access; a
  failing effect rolls back the whole invocation (`success: false`).
- New audit field `GmEvent.permissionEffectsAppliedJson` records every applied
  effect (player- and automation-driven alike).
- New types: `FunctionPermissionEffectInput`, `GmFunctionPermissionEffect`
  (returned on `GmFunction.permissionEffects`).

See [Game Models → Permission effects](/exec/from-the-legacy-engines#world-and-platform-data)
and the worked land-purchase example in
[Modeling game concepts](/exec/from-the-legacy-engines#running-your-logic).
Requires `cks-game-api` with the `2026-07-17-model-permission-effects` migration.

## 2026-07-10

**Unreal SDK 2.1.0 -- Crowdy State, replicated subsystems, and host authority**

A large, mostly additive release on the 2.0 architecture: a client-authoritative view plane for
per-property replication, non-actor subsystem participants, and an explicit host-authority and
ownership surface. New capabilities:

- **Crowdy State property replication.** Mark a `UPROPERTY` or a Blueprint variable with
  `meta=(CrowdyState)` and the owning client diffs and replicates just that value to peers on
  the client-authoritative view plane, with no snapshot struct or executor. Bare per-property
  markers tune it: `CrowdyOnRep` (a parameterless RepNotify), `CrowdyOwnerOnly` (deliver only
  to the entity's owner), `CrowdyManualDirty` (send on an explicit `MarkStateDirty` rather than
  every tick), and `CrowdyHeartbeat` (opt into the periodic keyframe re-send for late joiners).
  See [Crowdy State](/unreal-sdk/runtime/crowdy-state) and the
  [metadata keys reference](/unreal-sdk/reference/state-meta-keys).
- **Replicated subsystems.** A host-owned UE Subsystem can take part in both view planes
  (Crowdy State properties and CrowdyEvents) without becoming an actor, via a function library
  or two abstract base classes. See
  [Replicated subsystems](/unreal-sdk/runtime/replicated-subsystems).
- **Host authority and explicit ownership transfer.** New `Ownership`, `HostOverride`, and
  `StateHeartbeat` fields on `UCrowdyEntityComponent` for level-placed world entities and host
  super-user writes; a request/grant ownership-transfer flow (`UCrowdyOwnershipTransfer`); a
  server-validated host check (the **Is Crowdy Entity Host (Server)** node); and client-side
  ownership helpers (`DoesCrowdyEntityOwn`, `IsCrowdyEntityHost`, `GetCrowdyEntityComponent`).
  See [The Leader](/unreal-sdk/runtime/leader) (the host authority page's successor) and
  [Ownership transfer](/unreal-sdk/runtime/ownership-transfer).

**Breaking changes**

These are the only changes that touch an existing 2.0 project; everything above is additive.

- **`CrowdyHasAuthority` renamed.** The Blueprint-pure "am I the host" check on
  `UCrowdyUtilities` is now **`GetCrowdyHasAuthority`** (Blueprint DisplayName still "Crowdy Has
  Authority"). The old `CrowdyHasAuthority` name is now the exec/branch variant (Blueprint
  "Switch Crowdy Has Authority"). Update C++ callers from `CrowdyHasAuthority(this)` to
  `GetCrowdyHasAuthority(this)`; Blueprint nodes re-resolve on recompile. See
  [Checking who writes an entity](/unreal-sdk/runtime/leader#checking-who-writes-an-entity).
- **`ECrowdyDecayRate` corrected.** Removed the non-functional **`Linear_100`** value (the
  `CrowdyDecay` option on a `SpatialMulticast` CrowdyEvent). It shared an underlying value with
  `Linear_50`, so the two were indistinguishable on the wire. The ladder is now `No_Decay` (0),
  `Exponential_Decay` (1), `Linear_50` (2), `Linear_25` (3), `Linear_10` (4), `Linear_5` (5). A
  Blueprint that had selected "Linear 100 Decay" should re-select a rate; it behaved exactly
  like "Linear 50 Decay" before. See
  [Recipients and routing](/unreal-sdk/runtime/recipients-and-routing).
- **RPC container parameters hardened.** A CrowdyEvent parameter that buries a container
  (`TArray`/`TSet`/`TMap`) inside a struct is now rejected at registration, because a malformed
  packet could drive an unbounded allocation from its element count; pass the container as a
  top-level parameter instead. Direct `TArray`/`TSet`/`TMap` of supported element types still
  work. The set/map parameter wire format also changed (internal blob version 2), so every peer
  must run a build from this line -- a mixed 2.0/2.1 session drops set/map RPCs at the version
  gate. See [RPC parameter types](/unreal-sdk/reference/rpc-types).

## 2026-07-01

**Social and magic-link sign-in (Unreal SDK, additive)**

- Three new Blueprint Async Action latent nodes round out the sign-in surface: **Dev
  Login**, **Magic Link Sign In**, and **Social Sign In**, joining the existing
  Login / Register / Restore Session nodes on `UCrowdyAuthentication`. Each has
  Success/Error exec pins, so a Blueprint-only project no longer needs to wire the
  underlying delegates by hand. See
  [Blueprint nodes](/unreal-sdk/services/authentication#signing-in).
- **Crowdy Studio's** sign-in page now offers a federated social provider or an
  emailed magic link, alongside the existing email + password, dev sign-in, and
  organization token options. All four session-scoped methods (password, social,
  magic link, dev) grant full authoring access — teams, channels, grids, game
  models, Config Sync, and the Web Console; only the organization token remains
  management-only. See
  [Crowdy Studio: Signing in](/unreal-sdk/studio/overview#signing-in).

No breaking changes — email + password sign-in (`Login`/`Register`) remains fully
supported side by side with the new methods.

## 2026-06-28

**Dedicated environments available to all studios (Management API)**

> **Retired 2026-07-27.** Everything announced below was removed from the published
> SDL and is no longer served. Nothing here is a surface to build against; see the
> [2026-07-27 entry](#2026-07-27) and
> [Shared environment & billing](/management-api/shared-environment).

- You can now create **multi-VM dedicated environments** (`environmentClass: "dedicated"`,
  the default) directly — an isolated Game API fleet, database, and Buddy replication stack
  for your studio. Previously only the single-VM **developer sandbox**
  (`environmentClass: "dev_single"`) was available and dedicated returned a "coming soon"
  error. `createEnvironment` / `environmentQuote` take the four per-component flavors
  (`databaseFlavor`, `gameApiFlavor`, `udpBuddyFlavor`, `caddyFlavor`) plus scaling bounds;
  creation still gates on the org wallet (`environmentQuote.canCreate`) and requires
  `manage_environments`. The dedicated-environments page was removed; see
  [Shared environment & billing](/management-api/shared-environment).
- `CksEnvironment` gains an additive **`isShared`** boolean (true only for the platform's
  shared environment; always false for your environments). No breaking changes. Clients
  still discover an app's runtime via `app.gameApiUrl` / `platformConfig.sharedGameApiUrl` —
  the shared Game API endpoint is resolved dynamically, so never hard-code it.

## 2026-06-26

**CrowdyJS package — npm org move, v6 version line restored**

- The SDK is published as **`@crowdedkingdoms/crowdyjs`** (moved from the former
  `@crowdedkingdomstudios` org). The version line **continues the v6 series**: the
  current release is **`6.1.1`** (npm `latest`), the direct successor to the old org's
  `6.1.0` — **same code, new package name**. Two interim `1.0.x` publishes during the
  org move reset the version by mistake; they remain installable but are superseded by
  `6.1.1`. Install is unpinned, so `npm install @crowdedkingdoms/crowdyjs` resolves to
  `6.1.1`. See the [CrowdyJS SDK guide](/crowdyjs/readme).

## 2026-06-26

**Game model automations / NPCs (Game API, additive)**

- **Server-driven automations** invoke your [game model functions](/exec/from-the-legacy-engines#running-your-logic)
  on their own — on a schedule or in reaction to model activity — so you can build NPCs,
  spawners, and ticking world systems that run with no client connected. (**Superseded
2026-09-01:** scheduled automations are now skipped while an app has no players —
see [that entry](#2026-09-01) and [Presence](/exec/from-the-legacy-engines#timers-and-triggers).) New GraphQL:
  `gameModelUpsertAutomation`, `gameModelUpsertAutomationTrigger`, `gameModelRunAutomation`,
  `gameModelSetAutomationEnabled`/`Policy`, and the monitoring queries
  `gameModelAutomations`, `gameModelAutomationRuns`, `gameModelAutomationStats`, and
  `gameModelAppDiagnostics`. The entry-point function opts in with `autonomousInvocable`.
  All require `manage_apps`. See [Autonomous processes (NPCs)](/exec/from-the-legacy-engines#timers-and-triggers).

**Model-driven realtime notifications (Game API, additive)**

- A model function can now **push a realtime notification** to clients as part of its
  invocation, via a `notifications` array on `gameModelUpsertFunction` (and `gameModelSeed`).
  Each effect has a `kind` (`spatial` | `channel` | `actor`) and arguments built from model
  expressions; the notification arrives on the existing `udpNotifications` stream as a
  `ServerEventNotification`, `ChannelMessageNotification`, or `SingleActorMessageNotification`.
  Player-invoked and automation-driven changes notify players identically.
  See [Model-driven notifications](/exec/from-the-legacy-engines#realtime).

**`deleteGrid` (Game API, additive)**

- New `deleteGrid(input: { appId, gridId })` mutation removes a studio-created peer grid
  (e.g. to unblock `GRID_OVERLAPS_EXISTING`). Hybrid result like `createGrid`; refuses the
  default world grid and grids with nested children; requires `manage_apps`. See
  [Grids and permissions](/application-api/grids-and-permissions#deleting-a-grid).

**Management API additions (additive)**

- `environmentQuote` and `orgEnvironment(s)` now return `environmentClass` and
  `singleBoxFlavor`; `appUsageSummary` now returns automation activity totals
  (`automationRuns`, `automationInvocations`, `automationComputeUnits`); new
  `buddyBillingTiers` / `graphqlBillingTiers` / `postgresBillingTiers` catalogs with
  `updateEnvironmentBillingTiers`; and a `playerPulse` live-concurrency query.

**CrowdyJS v6.1 (SDK, additive)**

- The SDK now wraps the **full** public surface — every non-deprecated root field has a
  typed method, including the above. New highlights: `client.gameApps.deleteGrid`, the
  game-model automation + `notifications` wrappers, the game-model studio reads, and Relay
  `*Connection` cursor-pagination variants alongside the offset lists. `deleteGrid` requires
  a server on release `v0.1.33+`. See the CrowdyJS guides:
  [Automations](/exec/from-the-legacy-engines#timers-and-triggers), [Model-driven notifications](/exec/from-the-legacy-engines#realtime),
  and [Grids](/crowdyjs/grids).

## 2026-06-13

**Signed server→client notifications (Replication API)**

- Buddy now **signs server→client long-spatial notifications** (actor / voxel / audio /
  text / generic-spatial / single-actor) with a per-recipient **HMAC-SHA256** keyed on
  your 64-octet game token — the same scheme you already use to sign client→server
  messages. Signed notifications arrive with `containsAuth = 1` and a 32-byte HMAC in the
  spatial tail (the 8-byte slot after it carries server epoch-millis, not part of the HMAC).
- **Native (direct-UDP) clients:** verify the HMAC and drop any `containsAuth = 1`
  long-spatial notification whose tag doesn't match. See [HMAC](/replication-api/hmac)
  for the algorithm, key handling, and per-language libraries (OpenSSL/C++, .NET, Node,
  Python, Go, Rust), plus [Send and receive](/replication-api/send-and-receive).
- **Browser clients on the GraphQL UDP proxy are unaffected** — the proxy handles the
  signed format transparently.

Additive to the wire layout (the HMAC slot already existed); no fields removed.

## 2026-06-13 (load shedding)

**Resource-aware load shedding (additive)**

- **New `ServerState` values `NearCapacity` and `Full`.** Game servers now report a
  resource-overload state. `serverWithLeastClients` already returns only
  `ReadyForClients` servers, so an overloaded server is automatically skipped for new
  connections — no client change needed for host selection.
- **New Replication API opcode `COMMAND_RECONNECT` (22).** A server under hard overload
  asks a client to move: `[22][32B HMAC]`, where the HMAC (HMAC-SHA256 keyed on your
  64-octet game token over the type byte) authenticates the command as server-originated.
  Native (direct-UDP) clients should verify it, then re-query `serverWithLeastClients` and
  reconnect within the grace period; see [Operations → Load shedding](/replication-api/operations) and
  [Wire formats](/replication-api/wire-formats). **Browser clients on the GraphQL UDP
  proxy are migrated automatically** and never see this message.

No fields were removed; both changes are additive.

## 2026-06-13 (later)

**Agent-readiness design changes (additive)**

- **Idempotency keys.** Economy-sensitive and destructive mutations now accept an optional
  `idempotencyKey` (on the `input` object or as a top-level argument). Replaying with the
  same key + identical parameters returns the first result instead of re-applying; a
  different payload under the same key returns the new `IDEMPOTENCY_CONFLICT` error code.
  Covers Management API checkout/billing/grant/quota/app/environment/org mutations and Game
  API `rollbackVoxelUpdates`, `revokeGridPermissions`, team and actor/avatar deletes.
- **Relay cursor pagination.** New `*Connection` queries (`first`/`after`, `edges`/`pageInfo`)
  for the largest lists (e.g. `usersConnection`, `appsConnection`, `checkoutsConnection`,
  `paymentEventsConnection`, `walletTransactionsConnection`, `appUserAccessConnection`,
  `voxelUpdateHistoryConnection`, `actorsConnection`, `gameModelEventsConnection`). The
  offset queries remain; their `limit`/`offset` args are now `@deprecated`. See
  [Pagination](/overview/pagination).
- **Machine-readable permissions.** Guarded fields now carry a `@requiresPermission(scope:,
  permission:, scopeArg:)` directive in the SDL/introspection.
- **Structured errors.** New error codes (`SCOPE_MISSING`, `CONFLICT`, `IDEMPOTENCY_CONFLICT`,
  `RATE_LIMITED`, plus corrected `UNAUTHENTICATED`/`NOT_FOUND`) and `extensions.remediation` /
  `extensions.requiredPermission`. See [Error codes](/overview/error-codes).
- **Security fix.** `effectiveQuota` now requires `view_usage` on the most-specific scope
  (tier/app/org) instead of being readable by any authenticated user; metric-only lookups
  (free-tier defaults) remain open. This is a deliberate behavior change for cross-tenant
  callers.

No fields were removed. The ID/UUID scheme and the UDP wire-protocol versioning are
unchanged by design.

## 2026-06-13

**Documentation & schema self-description**

- Every public GraphQL query, mutation, subscription, argument, field, and enum value now
  carries a description across the Management API and Game API — including the required
  permission and side effects on each operation. These flow into the
  [GraphQL reference](/application-api/reference/graphql-overview) and the downloadable SDL.
- Published downloadable SDL at stable URLs:
  [`/schema/management-api.graphql`](pathname:///schema/management-api.graphql),
  [`/schema/game-api.graphql`](pathname:///schema/game-api.graphql),
  [`/schema/crowdyjs.graphql`](pathname:///schema/crowdyjs.graphql).
- Added an [`/llms.txt`](pathname:///llms.txt) index and a
  [For AI agents](/overview/for-ai-agents) quickstart, plus consolidated
  [Error codes](/overview/error-codes), [Pagination](/overview/pagination), and
  [Rate limits](/overview/rate-limits) references.
- Replication API: published a consolidated opcode/byte-layout reference, documented the
  NAK-vs-silent-drop failure model and the best-effort reliability contract, and added a
  [worked example packet](/replication-api/example-packet).

**Deprecations (Management API)**

- `CheckoutPurpose.DONATION` and `CheckoutPurpose.PROPERTY_TOKENS` are deprecated — these
  products are no longer purchasable. Use `ORG_WALLET_TOPUP` or `APP_ACCESS_PURCHASE`.
  Existing historical checkouts are unaffected.
- The `myDonationData` and `myPropertyTokens` queries are deprecated (legacy read paths
  retained for historical records only).

No fields were removed in this release. Deprecated fields continue to function.

## Earlier

Prior releases predate this public changelog. For SDK breaking-change notes, see the
CrowdyJS migration guide in the [CrowdyJS](/crowdyjs/readme) docs.
