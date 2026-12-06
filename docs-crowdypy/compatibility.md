---
slug: compatibility
sidebar_position: 8
title: Compatibility and parity
---

# Compatibility and parity

## API surface

CrowdyPy follows CrowdyJS at a pinned version and commit, recorded in its
`pyproject.toml`. A strict parity gate fails the build on any CrowdyJS method,
class, export or GraphQL root that CrowdyPy lacks. Each remaining difference
carries a reviewed reason, and the generated
[parity matrix](https://github.com/CrowdedKingdoms/CrowdyPy/blob/test/docs/parity-matrix.md)
lists them all:

- **Native equivalents.** The same contract, built CrowdyPy's way: the native
  replication client in place of the GraphQL UDP proxy, and Python naming.
- **Browser exclusions.** The DOM, iframe and Web Worker features no Python
  client has, such as the embedded Studio panes.

CrowdyPy also wraps the GraphQL roots that CrowdyCPP sends and CrowdyJS does not,
including email confirmation, usage projections, compute budgets and the Studio
agent's policy.

## Server compatibility

- **The input log** (`client.input_log`, 0.7.0) needs Application API v2.39.0 or later:
  every app read selects `replayLoggingEnabled`, which an older Application API refuses. **From
  0.10.0 the sessions read selects `missingRecords`, so it needs the Application API release
  after v2.40.2**, which also brings the retryable `INPUT_LOG_TEMPORARILY_UNAVAILABLE` /
  `INPUT_LOG_RATE_LIMITED` (`extensions["retryable"]`) and the `logging_off`, `shutdown`,
  `paused` and `unrecorded` end reasons. Cancel a read's task to stop it: that closes the
  request and frees its share of the server's reads. A message's `body` is standard
  base64: `decode_base64` gives the bytes. See
  [Input logging](/replication-api/input-logging).
- **Bans** (`client.channels.ban` / `unban`, `client.teams.ban` / `unban`, 0.11.0) need
  Application API v2.44.0 or later, and the final `4403` close needs ck-exec 0.16 hosts; an older
  host never sends it.
- **Org-managed players** (`client.managed_players`, `portal.adopt_app_token`,
  `portal.exchange_managed_player_assertion`, 0.16.0) need Application API v2.53.0 or later on any
  environment (v2.52.x served them on dev only), and the organization's acceptance of the
  Org-Managed Players Addendum. The addendum fields on `managed_players.settings` and
  `org_legal_acceptance_required_of` are 0.17.0. See
  [Org-managed players](/management-api/org-managed-players).
- **Fleet sessions** (`client.fleet_sessions`, `crowdypy.fleet.AsyncFleetSession` and
  `FleetSession`, `exec.connect_as_server`, and `call_as`, 0.40.0) need Application API
  v2.89.1, replication server v0.50.3, and ck-exec 0.25.0, and Crowded Kingdoms switches them
  on for an organization. See
  [Run your own game servers with a fleet session](/management-api/fleet-sessions#crowdypy).
- **CrowdyPy 0.41.0 needs Application API v2.90.0** for every call that answers an app token:
  `portal.mint_app_token`, `exchange_code`, `refresh`, `exchange_managed_player_assertion`, and
  `sign_in_with_minecraft` select `userId` (`AppTokenResponse.user_id`), and an older
  Application API answers them with a GraphQL validation error. What else 0.41.0 wraps, and
  what each call needs:

  | Call | Needs |
  |---|---|
  | `client.managed_players.delete_many(org_id, external_ids)`, 1 to 100 players a call | Application API v2.90.0 |
  | `fleet.refresh_input()` naming an `ip6` | Application API v2.90.0 |
  | `fleetSessionsEnabled`, `maxFleetSessions`, and `maxFleetPlayers` in `client.managed_players.settings(org_id)` | Application API v2.89.0 |
  | `client.exec.org_compute_ceiling(org_id)` | Application API v2.88.0, and `view_compute_diagnostics` on the organization |
  | The `not_present` and `not_present_ended` handlers | Replication server v0.51.0. An older server never refuses a heartbeat, so no report is made |

  Application API v2.90.0 and replication server v0.51.0 have been on every environment since
  November 27, 2026. CrowdyPy 0.41.0 followed on November 28, 2026, and vendors CrowdyCPP
  0.95.0.

  Moving from 0.40.0, your code needs a change in two cases:

  1. It branches on every `FleetCarryOutcome`. Add `TABLE_FULL`
     ([fleet sessions](/management-api/fleet-sessions#crowdypy)).
  2. It passed a fleet session a `silence_timeout_ms` under 4,500. 0.40.0 raised it to 4,500.
     The floor is now 3,000, so the session orders a move sooner.
- The full list of what each release needs from the server is in the repository's
  [compatibility notes](https://github.com/CrowdedKingdoms/CrowdyPy/blob/test/docs/compatibility.md).

- **CrowdyPy 0.42.1** (on every environment since December 2, 2026) keeps a client on an
  address that answers. It vendors CrowdyCPP 0.96.1. 0.42.0 carried the same changes and stayed
  on the dev environment. What each part needs:

  | What | Needs |
  |---|---|
  | `client.fleet_sessions.list(org_id, app_id=None)`, an organization admin's `fleet_sessions.close`, `client.voxels.count`, `voxels.delete`, `voxels.delete_until_complete` | Application API v2.95.0 |
  | `client.managed_players.settings(org_id)`, which now reads `fleetSessionsOpen` | Application API v2.95.0. An earlier one refuses the call |
  | A refresh that is sent again when no answer came | Application API v2.95.0 |
  | Requests that move to the address a refresh answers (`follow_refresh_address`) | Application API v2.95.1. An earlier one names the server with the fewest realtime connections, which can be one server for every request-only client: set the switch to `False` against it |

  Moving from 0.41.0, your code needs a change in three cases:

  1. It builds a client that only makes requests for an app, and that client should find
     another address when its Application API server goes away. Build it with
     `discovery_url`, and give it its token with `client.set_app_token(minted)` or its app
     with `app_id=`.
  2. It counted on a refused realtime server assignment being asked again at once. The
     refusal is raised to you. Wait `failure.retry_after_ms`, then connect again
     ([a refused connection says why](/crowdypy/replication#a-refused-connection-says-why)).
  3. It must not move because requests failed. Build the client with
     `rediscover_after_failures=0`, and with `follow_refresh_address=False` to stay put when
     a refresh answers another address.

  With no change to your code: a refresh that gets no answer is sent again, twice at most; a
  refresh waits 10 seconds for its answer; a request waits 5 seconds for its connection
  (`connect_timeout`); requests that get no answer three times in a row start a
  re-discovery, which never moves onto an address the client just failed to reach; and the
  client follows an address a server names only inside its own estate, over TLS when it is
  on TLS.

- **CrowdyPy 0.43.0** (on the dev environment since December 3, 2026) carries
  [the player's pass](/exec/operations#an-app-can-require-the-players-pass), for an
  organization's game server that makes hub calls for players. It vendors CrowdyCPP 0.97.1.
  Application API v2.96.0 and ck-exec 0.27.0 are on every environment since December 2,
  2026. What each part needs:

  | What | Needs |
  |---|---|
  | Every call that answers an app token: `portal.mint_app_token`, `exchange_code`, `refresh`, `exchange_managed_player_assertion`, and `sign_in_with_minecraft` | Application API v2.96.0. These calls select `playerPass` (`AppTokenResponse.player_pass`), and an earlier Application API answers them with a GraphQL validation error. Through 0.42.1 they needed v2.90.0 |
  | `hubs.vouch(player, pass_)`, and an app that requires a pass | ck-exec 0.27.0. An earlier host closes a connection that sends the vouch frame |
  | `portal.player_pass()`, `exec.call_as_policy(app_id)`, and `exec.set_call_as_policy(app_id, requires_pass)` | Application API v2.96.0 |

  Your code needs no change, and nothing else behaves differently until you call `vouch`.

  - **`hubs.vouch(player, pass_)`** shows a player's pass on a server connection
    (`exec.connect_as_server`), on the async connection and on the blocking one. It returns
    an `ExecVouchReply`: `ok` when the pass was taken, otherwise the refusal, with `status`,
    `message`, `pass_invalid()`, and `error`. The SDK never vouches by itself.
  - **A pass belongs to the connection it was shown on.** Vouch again after a reconnect
    (`on_reconnect`), and after each refresh of the player's token, which answers a new
    pass. A vouch costs 4 calls of the connection's call limit.
  - **`CrowdyExecError.pass_required()` and `pass_invalid()`** read the two refusals.
    `pass_required()` is true for a `call_as` that was refused because the app requires a
    pass and the connection holds no live one for the player: vouch, then call again.
    `pass_invalid()` is true for a pass that was not taken.
  - **`AppTokenResponse.player_pass`** is the pass for the token's player and app. It is
    `None` where hubs are not set up, and for an answer that did not select it.
  - **`portal.player_pass()`** answers a `PlayerPass` (`pass_`, `expires_at`) for the app
    token the client holds. `pass` is a Python keyword, so the attribute is `pass_`. A
    session token is refused with `APP_TOKEN_REQUIRED` (`app_token_required_of`), and an org
    token with `ORG_TOKEN_NOT_ALLOWED`.
  - **`exec.call_as_policy(app_id)` and `exec.set_call_as_policy(app_id, requires_pass)`**
    read and set whether an app requires a pass. Both answer an `ExecCallAsPolicy` (`app_id`,
    `requires_pass`) and need `manage_apps` on the app, with a person's session. Turn the
    requirement on after your servers vouch.
  - **No repr and no message shows a pass,** and from 0.43.0 a pretty printer is shown no
    token either. Until 0.43.0 a pretty printer such as `rich` showed the token of an
    `AppTokenResponse`, an `AuthResponse`, a `FleetSessionAnswer`, and an `ExecEndpoint`. If
    you printed these values with one, or logged tracebacks that show locals, check what
    your earlier logs hold.
  - **Not in this release:** a sign-out does not end a pass before its expiry, 30 minutes at
    most.
## Native core

The replication client and the World Stores' native session are
[CrowdyCPP](/crowdycpp/intro), vendored at a pinned release. Every release
records its CrowdyCPP and CrowdyJS versions in its migration notes.

## Python

CPython 3.12 or later (`cp312-abi3`), and free-threaded CPython 3.14 (`cp314t`).
CrowdyPy is pre-1.0. Patch releases keep source compatibility, and a new minor
version may change the API, as described in each release's
[migration notes](https://github.com/CrowdedKingdoms/CrowdyPy/blob/test/MIGRATION.md).
