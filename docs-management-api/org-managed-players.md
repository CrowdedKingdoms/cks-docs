---
sidebar_position: 31
title: Org-managed players
---

# Org-managed players

If your studio already runs its own player accounts, your players should not have to type a
Crowded Kingdoms password inside your game. With **org-managed players**, your organization
vouches for its own players and Crowded Kingdoms gives each one its own app token. Your players
never see a Crowded Kingdoms sign-in, and Crowded Kingdoms holds no email address or password
for them.

There are two ways to vouch for a player, and both end in the same place:

| | Your server calls Crowded Kingdoms? | You hold |
|---|---|---|
| **Org token** | Yes: it calls `mintManagedPlayerToken` for each sign-in | an org token with the `players:mint` scope, on your server only |
| **Signed assertion** | No: your sign-in service only signs; the player's device calls `exchangeManagedPlayerAssertion` | a signing key whose public half you registered |

Either way, the result is an ordinary app-scoped gameplay token for one of your apps (see
[Portals & app-scoped tokens](/management-api/portals-and-app-tokens)). The player's device
plays with it exactly as with any other: the Application API, realtime and replication do not treat it
differently.

## What a managed player is

- **One of your organization's players.** It is identified by the id your system knows it by
  (`externalId`, unique within your organization). The first sign-in creates it, and the same
  `externalId` is always the same player.
- **Plays only your organization's apps.** A token for another organization's app is refused.
- **Has no email, password, session or wallet.** It cannot sign in to Studio or call the
  session-only Management API fields, and the wallet fields answer `MANAGED_PLAYER_NOT_ALLOWED`.
- **Its mods are paid by your organization**, and only in apps where you switch that on (see
  [Mods](#mods-paid-by-your-organization)).
- **Organization-owned AI agents:** pass `isAgent: true` (omitting `ageYears`, `country`, and `region`) when your organization provisions or signs in an AI agent instead of a human player, and enable `allowOrgAgents` on the app with `setAppAgentPolicy`. See [AI agents](/management-api/ai-agents).

A Crowded Kingdoms operator turns org-managed players on for your organization and sets its
limits. Your org admins with the `manage_players` permission (any `admin` holds it) see them on
the **Players** tab of your organization in Studio, or read them with `orgManagedPlayerSettings`.

## Before the first sign-in: accept the addendum

An admin of your organization accepts the
[Org-Managed Players Addendum](https://crowdedkingdoms.com/managed-players-addendum.html) once,
in Studio: your organization's **Players** tab, **Terms**. It supplements the API Terms for the
players you sign in yourself: your organization provides the terms its players play under,
answers for their age and conduct, keeps its org tokens and signing keys secure, and pays for
everything they use.

Until your organization has accepted the current version, every sign-in (both options) and
`provisionManagedPlayers` answer `ORG_LEGAL_ACCEPTANCE_REQUIRED`, and so does the refresh of any
sign-in that began while your organization held no acceptance. Neither the player nor your server can fix that: tell the
player sign-in is unavailable and do not retry. Reading, renaming, disabling, signing out and
deleting your players keep working.

Only an admin of your organization accepts, by your organization's own grant: Crowded Kingdoms
staff cannot accept it for you. Studio offers the acceptance to whoever may make it. In GraphQL,
`orgManagedPlayerSettings` reports `termsVersion`, `termsUrl`, `termsAccepted`, the latest
acceptance and `viewerMayAcceptTerms`, and `acceptManagedPlayerTerms(orgId, version)` records
it with an admin's session; a version that is not the current one answers `CONFLICT`. The SDKs
do not wrap the acceptance. If the addendum is revised in a way you must accept again, its
version changes, `termsAccepted` turns false, and new sign-ins stop until an admin accepts the new
version. Players already signed in keep playing: their tokens refresh until their sign-in's length
runs out (Addendum section 1.5; Application API since 2026-11-10).

## Option 1: an org token from your server

1. **Create an org token** in Studio (your organization's **API Credentials** tab), ticking
   **Sign players in** (`players:mint`), and optionally limiting it to some of your apps. Or
   call `createOrgToken(input: { orgId, scopes: ["players:mint"], appIds: [...] })` with an org
   admin's session. The secret starts with `cko_` and is shown once.
2. **Keep it on your server.** It signs in any of your players. The API refuses an org token
   sent with an `Origin` header, so a browser cannot use it even by accident, and the SDKs'
   `adoptAppToken` refuses one.
3. **After your own sign-in succeeds, mint the player's token** and send the result to the
   player's device:

```ts
// Your server
const res = await fetch('https://ck.prod.crowdedkingdoms.com/graphql', {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    authorization: `Bearer ${process.env.CK_ORG_TOKEN}`,
  },
  body: JSON.stringify({
    query: `mutation ($i: MintManagedPlayerTokenInput!) {
      mintManagedPlayerToken(input: $i) {
        token gameTokenId userId appId expiresAt applicationApiUrl applicationApiWsUrl discoveryUrl launchUrl
      }
    }`,
    variables: {
      i: {
        appId: APP_ID,
        externalId: account.id,
        gamertag: account.displayName,
        ageYears: account.ageYears, // whole years, from your own records
        country: account.country,   // ISO 3166-1 alpha-2, such as "US"
      },
    },
  }),
});
const { data, errors } = await res.json();
// send data.mintManagedPlayerToken to the player's device
```

4. **On the device**, adopt the token and play:

```ts
import { createCrowdyClient } from '@crowdedkingdoms/crowdyjs';

const access = await fetch('/api/crowded-kingdoms/token').then((r) => r.json());
const game = createCrowdyClient({ httpUrl: access.applicationApiUrl, wsUrl: access.applicationApiWsUrl });
game.portal.adoptAppToken(access);
```

CrowdyCPP: `client.portal().adoptAppToken(response)`. CrowdyPy:
`client.set_app_token(client.portal.adopt_app_token(response))`.

The SDKs read `userId` from the answer: `AppTokenResponse.userId` in CrowdyJS 18.41.0,
`AppTokenResponse::userId` with `userIdInt64()` in CrowdyCPP 0.95.0, and
`AppTokenResponse.user_id` in CrowdyPy 0.41.0, which `adopt_app_token` reads from the answer
your server hands the device.

`userId` in the answer is the player's user id, the id `me` returns (Application API v2.90.0).
Every answer that carries an app token has it, so a server that signs a player in reads the
player there and makes no `me` call. Select it only against v2.90.0 or later: an earlier API
refuses the field.

`ageYears` and `country` are the player's age and country as your organization knows them
([below](#age-country-and-minors)), and required; `region` too where the country is checked by
region.

`externalId` should be your own stable account id, not an email address: 1 to 256 characters,
no control characters. `gamertag` (at most 64 characters) is set when the player is created;
rename it later with `updateManagedPlayer`. A gamertag or disambiguation may not contain
control, line-break or bidirectional-formatting characters (such as U+202E, the right-to-left
override), because other players see them; letters in any script and emoji are fine. The same
rule holds for every account's gamertag, not only managed players'.

## Option 2: a signed assertion

Your sign-in service signs a short JSON Web Signature (a JWS) for the player, and the player's
device trades it for its app token. Your server never calls Crowded Kingdoms.

1. **Register the public key**, in Studio (your organization's **Players** tab) or with
   `registerOrgSigningKey` (an org admin's session, `manage_players`):

```graphql
mutation {
  registerOrgSigningKey(input: {
    orgId: "<your org id>"
    kid: "signin-2026-10"
    algorithm: "EdDSA"
    publicJwk: "{\"kty\":\"OKP\",\"crv\":\"Ed25519\",\"x\":\"...\"}"
    issuer: "https://signin.example.com"
  }) { keyId kid }
}
```

   `algorithm` is `EdDSA` (Ed25519), `ES256` (P-256) or `RS256` (RSA, 2048 bits or more).
   Register the **public** key only; a JWK with private members is refused. `appIds` limits the
   key to some of your apps, and `audience` replaces the default audience when your identity
   provider sets its own.

2. **Sign an assertion per sign-in.** The header names the `alg` and the `kid`; the claims are:

| Claim | Value |
|---|---|
| `iss` | the issuer you registered |
| `aud` | `ck:app:<appId>` (or the audience you registered) |
| `sub` | the player's id in your system (becomes its `externalId`) |
| `iat`, `exp` | issued-at and expiry, Unix seconds; `exp` at most 300 seconds after `iat` |
| `jti` | a fresh unique id: each assertion works once |
| `gamertag` | optional; used when the player is created |
| `ageYears` | the player's age in whole years ([below](#age-country-and-minors)); required |
| `country` | where the player lives, ISO 3166-1 alpha-2; required |
| `region` | the player's region, ISO 3166-2, in a country Crowded Kingdoms checks by region; required there (Application API v2.61.0) |

```ts
// Your sign-in service (Node), with an Ed25519 key
import { sign } from 'node:crypto';

const b64url = (v: string | Buffer) => Buffer.from(v).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const header = b64url(JSON.stringify({ alg: 'EdDSA', kid: 'signin-2026-10', typ: 'JWT' }));
const claims = b64url(JSON.stringify({
  iss: 'https://signin.example.com', aud: `ck:app:${APP_ID}`, sub: account.id,
  iat: now, exp: now + 120, jti: crypto.randomUUID(),
}));
const assertion = `${header}.${claims}.${b64url(sign(null, Buffer.from(`${header}.${claims}`), privateKey))}`;
```

   For `ES256`, sign with `sha256` and `dsaEncoding: 'ieee-p1363'` (the JWS form, not DER).

3. **On the device**, trade it:

```ts
const access = await game.portal.exchangeManagedPlayerAssertion({ appId: APP_ID, assertion });
```

   `exchangeManagedPlayerAssertion` needs no token. A refusal is `ASSERTION_REJECTED` with the
   failed check in `extensions.reason` (`assertionRejectedOf(err)?.reason` in CrowdyJS):
   `malformed`, `algorithm`, `unknown_key`, `app_scope`, `signature`, `issuer`, `audience`,
   `subject`, `expired`, `not_yet_valid`, `lifetime` or `replayed`. Resending the same
   assertion never succeeds; sign a new one.

## Sessions, refresh and signing out

Each sign-in lasts `sessionTtlSeconds` (default and maximum: your organization's settings,
24 hours and 7 days unless an operator changed them). Until then the device refreshes its app
token as usual (`refreshGameplayToken` in CrowdyJS, `refreshAppToken` in GraphQL); after it, the
refresh is refused and the device asks you for a new sign-in. A new addendum version does not cut a
sign-in short: a refresh passes on the acceptance your organization held when the player signed in.

To stop a player:

- `endManagedPlayerSessions(orgId, externalId)` signs it out everywhere now; it can sign in
  again.
- `updateManagedPlayer(input: { orgId, externalId, disabled: true })` signs it out and refuses
  its sign-ins until you enable it again.
- `deleteManagedPlayer(orgId, externalId)` deletes it: its sessions end, its `externalId` and
  gamertag are removed from its account, and its content in your apps is then erased:
  its projects, libraries and mods, what your apps' [hubs](/exec/players-and-safety#erasure) hold
  of it, its actors, avatars and saved state, its communication settings, contacts and blocks,
  its access, and its team and channel memberships (a team or channel it created that others are
  in stays, without an owner). Its edits to your worlds stay, under the account's id, and so do its recorded inputs
  until their retention ends and its usage records. The `externalId` is free again, so a later
  sign-in with it creates a new player.
- `deleteManagedPlayers(input: { orgId, externalIds })` deletes up to 100 players in one call,
  each as `deleteManagedPlayer` does (Application API v2.90.0). Use it when you remove many
  players at once, for example after an event or a test: one call takes the place of 100.
  - The answer counts `deleted`, `notFound`, and `held`, and names every `externalId` you sent
    with its outcome: `DELETED`, `NOT_FOUND` when your organization has no such player, or
    `LEGAL_HOLD` when a hold covers the player or your organization.
  - A held player is kept as it was, and the others are still deleted. The call succeeds
    when some players are held, so read the outcomes.
  - More than 100 ids is refused with nobody deleted, and an id sent twice is taken once.
  - A busy moment answers `PLATFORM_BUSY` with `extensions.retryAfterMs` and has deleted
    nothing. Wait that long and send the same call again. Sending a call again is safe: a
    player already deleted answers `NOT_FOUND`.
  - It takes the same org token (`players:manage`) or admin session (`manage_players`) as
    `deleteManagedPlayer`.
  - In the SDKs it is `client.managedPlayers.deleteMany(orgId, externalIds)` (CrowdyJS
    18.41.0), `client.admin().managedPlayers().removeMany(orgId, externalIds)` (CrowdyCPP
    0.95.0), and `client.managed_players.delete_many(org_id, external_ids)` (CrowdyPy 0.41.0).
    Each refuses no ids, or more than 100, before any request.

  Measured on Crowded Kingdoms' internal dev environment, with Application API v2.90.0 and
  ck-exec 0.26.0, in an app with a hub for each player: 60 calls deleted 6,000 players in 33
  seconds, and the erasure of those players in the app's hubs finished 4 minutes later.
- **What your apps' hubs hold is erased hub by hub.** The platform asks every hub of the app
  that holds stored state, and a player's erasure is complete only when each one has been
  asked. Stored state of a node type you no longer deploy, or of a hub your deployed code
  cannot load, keeps the erasure of every deleted player of that app open. Read
  [Erasure](/exec/players-and-safety#erasure) before you drop a node type that held player
  data.
- **To keep a player's data**, for example while a dispute or a legal matter is open, disable
  the player instead of deleting it. Disabling ends its access and keeps everything, its
  `externalId` included. While a legal hold covers your organization or the player,
  `deleteManagedPlayer` is refused with `LEGAL_HOLD`; disabling still works. A Crowded Kingdoms
  operator sets and releases holds.
- Revoking an org token with `revokeOrgToken(orgTokenId, endSessions: true)` also ends every
  session that token signed in.

## Game servers that carry many players

If your organization runs its own game servers, each server can hold one realtime session and
one hub connection for all of the players on it, so a player who moves between your servers
needs no new sign-in. Your server still signs each player in once with
`mintManagedPlayerToken`. See
[Run your own game servers with a fleet session](/management-api/fleet-sessions). It needs an
org token with the scope `fleet:session`, and Crowded Kingdoms switches it on for your
organization.

## Administering your players

With an org admin's session (`manage_players`), or from your server with an org token holding
`players:manage`:

| Field | What it does |
|---|---|
| `managedPlayers(orgId, search, first, after)` | your players in creation order, 50 a page (at most 200); `search` matches the start of an `externalId` or a gamertag |
| `managedPlayer(orgId, externalId)` | one player, or null |
| `provisionManagedPlayers(input: { orgId, players })` | create up to 500 players ahead of their first sign-in; existing ones are left as they are |
| `updateManagedPlayer` | rename, disable or enable |
| `endManagedPlayerSessions`, `deleteManagedPlayer`, `deleteManagedPlayers` | as above |

`orgManagedPlayerSettings`, `orgSigningKeys` and the key fields take an org admin's session.

**Before a launch, provision your players.** Creating a player is a write every Crowded Kingdoms
datacenter takes part in, so first sign-ins one at a time are slow in bulk;
`provisionManagedPlayers` creates up to 500 in one write.

**A player's first sign-in is slower than the ones after it.** It stores the player's age
bracket and country, which is the same kind of write, and the platform does a few of those at
a time for all organizations in turn. A returning player's sign-in stores nothing of the kind
and is not held up by it. When more new players arrive at once than the platform takes, the
sign-ins past that are answered `PLATFORM_BUSY` with `extensions.retryAfterMs` (Application API
2.88). Nothing was stored for them: sign the player in again after that wait. At a launch,
start new players over a few minutes. Keep each player's session for as long as it is valid,
so that a player who comes back needs no new sign-in.

**Sign-ins take turns** (Application API v2.90.0). When your servers sign many players in at
one instant, the platform runs a few sign-ins at a time and holds the rest in a line, and
organizations take turns in it. A wave that the line clears in a second or two is served late,
where v2.89.1 refused part of it.

- **A sign-in the line cannot take is answered `PLATFORM_BUSY` at once**, before anything is
  checked or stored, with `extensions.retryAfterMs`.
- **`retryAfterMs` is from 200 ms to 10 seconds**, worked out from how many sign-ins are
  waiting. Callers refused together are told different waits, so they come back in order.
  Where [the sign-in line](#the-sign-in-line-tells-a-waiting-player-their-place) is on, a
  sign-in's wait can be up to 30 seconds.
- **Wait that long, then send the same call again.** Do not send sooner.
- `provisionManagedPlayers` and `deleteManagedPlayers` take their turn with new players'
  first sign-ins, and are answered the same way.

Crowded Kingdoms measured v2.90.0 beside v2.89.1 on November 27, 2026. Both ran on one shared
internal build machine, each as one Application API process with its own database, and both
were given the same load at the same instants. A *join* here is what a game server asks for
one player: a sign-in, a session, and the game's first reads, then the same again 2.2 seconds
later as the player is handed to another server. Read each row as a comparison of the two
versions on that machine. Production was not measured, and other work ran on the machine, so
the times are that machine's that hour.

| Load | v2.89.1 | v2.90.0 |
|---|---|---|
| 60 joins inside 0.4 seconds, every 5 seconds, 101 times: 12,120 sign-ins | None refused. A sign-in took 255 ms at the median and 571 ms at the 99th percentile | None refused. 253 ms and 690 ms |
| 120 joins inside 0.4 seconds, every 5 seconds, 40 times: 9,600 sign-ins | 2,525 sign-ins refused (26%) | None refused. 775 ms and 1,775 ms |
| 240 new players at one instant, each waiting its `retryAfterMs` and asking again | `PLATFORM_BUSY` answered 353 times. The last player was signed in after 6.3 seconds | 204 times. 5.8 seconds |
| 360 new players at one instant | 704 times. 7.9 seconds | 397 times. 7.5 seconds |

### The sign-in line tells a waiting player their place

From Application API v2.99.0 the platform can keep one line for an environment's sign-ins. A
sign-in that must wait is told its place and its wait, and it is let in when its turn comes.
The line covers `mintManagedPlayerToken` and `exchangeManagedPlayerAssertion`.

:::note[What is switched on]
Crowded Kingdoms switches the line on or off for a whole environment. **In production the
line is switched off as of December 6, 2026**, and sign-ins there behave as the list above
says. The line is on in the internal dev and test environments. This page will say when
production has it on. Write your server for both cases now.
:::

**While the line is off**, a sign-in the platform cannot take is answered `PLATFORM_BUSY` with
a `retryAfterMs` from 200 ms to 10 seconds and nothing else, and a sign-in past your
organization's sign-ins a minute is answered `RATE_LIMITED` (429).

**While the line is on:**

- **A sign-in that must wait is answered `PLATFORM_BUSY` with `extensions.queue`.** `place`
  is how many sign-ins are ahead of this one. `estimatedWaitMs` is the wait until its turn,
  estimated at that moment: it can grow or shrink. `ticket` is an opaque string of at most
  512 characters.
- **`retryAfterMs` says when to try again, from 200 ms to 30 seconds.** It is a little
  before the estimated wait ends, so each try hears how the place has moved.
- **Send the ticket as `queueTicket` with the next try of the same sign-in**: the same
  organization, app, and player. The platform also keeps the place itself, so a try without
  the ticket stands in the same place. A server that never sends a ticket is served in its
  turn.
- **A turn lasts one minute.** A sign-in that comes back more than 60 seconds after its turn
  came takes a new place at the back of the line.
- **A place is used once.** The sign-in it lets in uses it. A sign-in that fails for a reason
  of its own, such as an assertion that does not verify, keeps its place while its turn lasts.
- **A sign-in past your organization's sign-ins a minute waits in your organization's own
  line**, which moves at that rate. It is answered `PLATFORM_BUSY` with `queue` and no longer
  `RATE_LIMITED`. No other organization waits in that line.
- **`RATE_LIMITED` stays where waiting cannot help**: your organization's sign-ins a minute
  are set to 0, your organization's own line is full, or one network address is past its
  limit for `exchangeManagedPlayerAssertion`.
- **A `PLATFORM_BUSY` without `queue` still happens**, when a line is full or the platform
  cannot reach the line. Wait `retryAfterMs`, then try again.

```json
{
  "message": "The service is busy. Please try again in a moment.",
  "extensions": {
    "code": "PLATFORM_BUSY",
    "retryable": true,
    "retryAfterMs": 3600,
    "queue": { "ticket": "ckq1.eyJ3Ijoi...", "place": 37, "estimatedWaitMs": 4000 }
  }
}
```

**`signInQueue` reads places without trying a sign-in.** A game server that holds many
waiting players shows each their place from one call:

```graphql
query($tickets: [String!]!) {
  signInQueue(tickets: $tickets) { place estimatedWaitMs ready expired }
}
```

- It takes up to 1,000 tickets and answers them in the order asked. It needs no credential:
  a ticket says nothing about the player it is for.
- **Try the sign-in with the ticket when `ready` is true**, and without it when `expired` is
  true. A string that is not a ticket answers as an expired one.
- Read once a second at most. An address that reads far more than that is answered
  `RATE_LIMITED` with `extensions.retryAfterMs`.
- While the line is off, every ticket answers `ready`.

The SDK releases this page names do not read `queue` and do not send `queueTicket`. Their
callers are served in their turn. Read `extensions.queue` from the error they report, and
send the two GraphQL fields yourself, until an SDK release does.

## Mods paid by your organization

A managed player has no wallet, so its mods are your organization's to pay for, and only where
you allow it: an org admin with `manage_billing` switches it on per app (Studio: the app's
**Usage & Billing** tab; GraphQL: `setAppManagedPlayerMods(appId, enabled)`, read back as
`App.managedPlayerModsEnabled`).

- **On:** your managed players can make and run mods, save Crowdy Studio projects and use the
  Studio agent in that app. Their mods' compute, their project and library storage and their
  agent use are billed to your organization's wallet.
- **Off** (the default): all of that is refused with `MANAGED_PLAYER_NOT_ALLOWED`, and their
  running mods are switched off. Players with their own Crowded Kingdoms accounts are not
  affected; they pay for their own mods.

The player also needs the keys on its access tier: the code keys for mods and
`use_studio_agent` for the agent (see [Permissions](/application-api/permissions)).

## Recorded inputs

When an app has [input logging](/replication-api/input-logging) on, a managed player's inputs
are recorded like any player's, voice and video included unless the app leaves them out
(`updateApp(appId, input: { replayLoggingRecordsVoice: false, replayLoggingRecordsVideo: false })`),
and kept for the published retention (7 days). An app that admits players under 18 keeps it on:
it is that app's [safety log](/replication-api/input-logging#the-safety-log). The player reads its own with its app token: `game.inputLog.sessions(appId)` lists
its sessions and `game.inputLog.messages(appId, gameTokenId)` pages one (`inputLogSessions` and
`inputLogMessages` in GraphQL). It never sees another player's. An org admin with `manage_apps`
on the app reads every session, and each read of another player's inputs is recorded.

A managed player has no Crowded Kingdoms page to read them on: if your players should see their
recordings, your client shows them. Your privacy notice must tell your players what is
recorded, voice and video included unless you leave them out (API Terms §6.4a).

## Age, country and minors

Crowded Kingdoms admits players from 13 since 2026-11-04, managed players included. Your
organization's part is in the current
[Org-Managed Players Addendum](https://crowdedkingdoms.com/managed-players-addendum.html)
(section 2.3, "Age and Country"). An admin of your organization accepts each new version once
more; until then new sign-ins answer `ORG_LEGAL_ACCEPTANCE_REQUIRED`
([above](#before-the-first-sign-in-accept-the-addendum)).

At every sign-in, send the player's age and country: `ageYears` and `country` on
`mintManagedPlayerToken`, or as claims of the assertion (Application API v2.60.0). In a country Crowded
Kingdoms checks by region (`territoryPolicies` lists its regions), send `region` too, ISO 3166-2
(Application API v2.61.0); it is checked at each sign-in and not stored.

- Crowded Kingdoms keeps the age as a bracket (`under_13`, `13_15`, `16_17` or `18_plus`), never
  the age itself, and the country on the player, and checks them against its own rules. A place
  it does not serve, or a missing `region` where one is needed, is refused
  `TERRITORY_NOT_SUPPORTED`; a player under 13, or under the app's or the country's minimum age,
  `AGE_REQUIREMENT_NOT_MET`, which names no age; both before
  the player is created or signed in. A refresh is refused once the stored bracket is wholly below
  the app's minimum.
- After an age refusal, the same player (your organization and its `externalId`) is refused
  again for 24 hours, in any of your organization's apps, whatever age you send. A player that
  already exists and is now said to be under 13 is deleted, as `deleteManagedPlayer` does (a legal
  hold refuses that).
- The country checked is the one you send, not your server's address.
- Both are required: no age is `AGE_REQUIRED`, no country `BAD_REQUEST`. (Until 2026-11-04 both
  were optional, and a player signed in without an age counted as 18 or older.)
- If your server asks players their age, [the age screen](/management-api/age-and-territory#the-age-screen)
  applies to it.

For a player under 18, Crowded Kingdoms applies the minors' defaults itself, whatever your tier
grants:

- voice and video off in both directions until a parent consents through Kids Web Services, then
  contacts only ([Voice, video, contacts and blocks](/application-api/communication));
- no direct messages;
- the app keeps its [safety log](/replication-api/input-logging#the-safety-log) on, or the player
  is refused `SAFETY_LOG_REQUIRED`;
- your organization has appointed a [moderator](/application-api/safety-reports#moderators), or the
  player is refused `SAFETY_MODERATOR_REQUIRED`.

To limit what any player may do, give it an access tier (`grantAppAccess` with a tier) that leaves
out what it may not use. The realtime servers check `use_voice_chat` (voice), `use_video_chat`
(webcam video), `use_text_chat` (nearby text and channel messages) and `use_direct_messages`
(messages to one player) on every send, and from replication server v0.43.0
on every receiving player too. A tier that grants `access` has the last two unless you leave them
out: pass `applyCommunicationDefaults: false` with the tier's `permissionKeys`. See
[Permissions](/application-api/permissions).

## The Construct

[The Construct](https://github.com/CrowdedKingdoms/the-construct) signs players in with hosted
sign-in, which a managed player cannot use. To sign your own players in, keep your own sign-in
page, then hand the result to the starter where it finishes a hosted sign-in. In
`packages/construct/src/platform/network/NetworkManager.ts`, beside
`completeHostedSignInIfPresent`:

```ts
/** An org-managed player: adopt the token your backend minted for it. */
async adoptManagedSignIn(access: AppTokenResponse): Promise<AppRoute> {
  // With a signed assertion instead:
  // const access = await this.platform.portal.exchangeManagedPlayerAssertion({ appId, assertion });
  this.platform.portal.adoptAppToken(access);
  const route = this.routeFrom(access, String(access.appId));
  writeScoped(savedRouteBase(), JSON.stringify(route));
  await this.hydrateUser();
  return route;
}
```

Call it with what your backend returns (`mintManagedPlayerToken`, [Option 1](#option-1-an-org-token-from-your-server))
instead of sending the player to hosted sign-in, and enter the app with the route as before. The
org token stays on your server; the page only ever holds the player's app token. The starter's
token refresh keeps working until the sign-in's length runs out; after that, ask your backend
for a new sign-in. The in-game Crowdy Studio dock needs the app's managed-player mods switched
on and the tier keys above.

## Limits

| Limit | Default |
|---|---|
| Players per organization | 100,000 |
| Sign-ins per minute per organization (both options) | 600 |
| Sign-in length | 24 hours, at most 7 days |
| Assertion lifetime | at most 300 seconds |
| Assertion exchanges per client IP | 120 a minute |
| Players per `provisionManagedPlayers` call | 500 |

A Crowded Kingdoms operator can change your organization's first three:
[What your organization can change](/overview/organization-limits#crowded-kingdoms-switches-org-managed-players-on-and-sets-their-limits)
says how to read your values and what to send when you ask. Over the player cap,
sign-ins of new players answer `MANAGED_PLAYER_LIMIT`. A sign-in past the rate answers
`RATE_LIMITED` (429) while
[the sign-in line](#the-sign-in-line-tells-a-waiting-player-their-place) is off, as it is in
production, and waits in your organization's own line while it is on. A game server's fleet
session has
[limits of its own](/management-api/fleet-sessions#each-session-has-a-known-limit-and-you-grow-by-adding-servers).

## Errors

| `extensions.code` | When |
|---|---|
| `FEATURE_DISABLED` | Org-managed players are not available here. |
| `ORG_LEGAL_ACCEPTANCE_REQUIRED` | Your organization has not accepted the current Org-Managed Players Addendum; an admin of it does, in Studio. Sign-ins, refreshes and provisioning answer it. |
| `ORG_TOKEN_REQUIRED` | `mintManagedPlayerToken`, or one of the [game-server fields](/management-api/fleet-sessions#six-application-api-calls-take-the-org-token), was called without an org token. |
| `ORG_TOKEN_NOT_ALLOWED` | An org token was sent to a field it cannot call, from a browser (an `Origin` header), or over the GraphQL WebSocket. Send it in an HTTPS request. |
| `FLEET_SESSION_LIMIT` | `openFleetSession`: your organization holds as many [fleet sessions](/management-api/fleet-sessions) as it may. |
| `FORBIDDEN` | Org-managed players are not switched on for your organization (an operator does that), the org token lacks the scope, or the app is another organization's. |
| `SCOPE_MISSING` | The app is outside the org token's app list. |
| `ASSERTION_REJECTED` | The assertion failed the check named in `extensions.reason`. 401. |
| `MANAGED_PLAYER_LIMIT` | Your organization is at its player cap. |
| `MANAGED_PLAYER_NOT_ALLOWED` | A managed player asked for a wallet, or for mods where your organization has not switched them on. |
| `ACCOUNT_BLOCKED` | The player is disabled. |
| `PLATFORM_BUSY` | The platform could not start the sign-in, the provisioning or the deletion in time, most often because many players arrived at once. Nothing was stored or deleted. Wait `extensions.retryAfterMs` (200 ms to 10 seconds from Application API v2.90.0; up to 30 seconds for a sign-in where [the sign-in line](#the-sign-in-line-tells-a-waiting-player-their-place) is on, with `extensions.queue`), then send it again. 503. |
| `LEGAL_HOLD` | A legal hold covers your organization or the player, so `deleteManagedPlayer` is refused (409). Disable the player instead. An open or escalated [safety report](/application-api/safety-reports) about the player sets one. |
| `TERRITORY_NOT_SUPPORTED` | The country or region you sent (`extensions.country`, `extensions.region`) is one Crowded Kingdoms does not serve, or the country is checked by region and you sent no `region`. |
| `AGE_REQUIREMENT_NOT_MET` | The player is under 13, or under the app's or the country's minimum age, or was refused so in the last 24 hours. Tell the player, without a reason or an age; do not retry with another age. |
| `AGE_REQUIRED` | The sign-in carried no `ageYears`. |
| `SAFETY_LOG_REQUIRED` | A player under 18, in an app whose safety log is off. |
| `SAFETY_MODERATOR_REQUIRED` | A player under 18, in an app whose organization has no appointed moderator. |
| `BAD_REQUEST` | `ageYears` outside 0 to 130, a `country` that is not a two-letter code, or no `country`. |
| `TIER_ACCESS_REQUIRED` | Only on `dev` and `test`, Crowded Kingdoms' internal environments: none of your organization's members may use that environment. A managed player's own requests there also answer it while your organization's managed players are switched off. Production never returns it. |

See [Error codes](/overview/error-codes) for every code.
