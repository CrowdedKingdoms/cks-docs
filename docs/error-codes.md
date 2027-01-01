---
sidebar_position: 20
title: Error codes
---

# Error codes

A single reference for every error an integrator can receive, with remediation. There
are two channels: **GraphQL errors** (Management API and Application API) and **realtime/UDP
errors** (the Application API UDP-proxy and the native Replication API).

## GraphQL errors

GraphQL responses carry errors in the top-level `errors` array. Each entry has a
`message`, a `path`, and an `extensions` object you can branch on programmatically. Beyond
`code`, errors carry an `extensions.remediation` hint and — for permission failures — an
`extensions.requiredPermission`:

```json
{
  "errors": [
    {
      "message": "Missing org permission 'manage_billing'",
      "path": ["setAppBudget"],
      "extensions": {
        "code": "FORBIDDEN",
        "httpStatus": 403,
        "requiredPermission": "manage_billing",
        "remediation": "Your token lacks the permission this operation requires. The field description (and its @requiresPermission directive) names the required permission; use a token/role that holds it."
      }
    }
  ],
  "data": null
}
```

| `extensions.code` | Meaning | Remediation |
|---|---|---|
| `UNAUTHENTICATED` | No bearer token, or it is invalid/expired. | For Management API calls, sign in again (password, magic link, or social) for the **session token** — see [Sign in](/management-api/authentication). For the **Application API + realtime subscriptions**, send an **app-scoped token** (`mintAppToken` / portal flow) as the Bearer (and in the ws `connection_init` payload) — the session token is rejected there. |
| `FORBIDDEN` | Authenticated, but the token lacks the required permission for this field. | Each operation's description and its `@requiresPermission` directive name the permission; `extensions.requiredPermission` carries the key. Use a token/role that holds it. |
| `SCOPE_MISSING` | The token is scoped to a different org/app than the request targets. | Use a token minted for the requested org/app, or a full-scope org token. |
| `BAD_USER_INPUT` | An argument failed validation (wrong type, out of range, missing required field), or a request exceeded a structural ceiling (Application API v2.103.0). For structural ceilings, `extensions.limit` names `requestValues`, `requestDepth`, or `requestKeyLength`, and `extensions.max` gives the bound. | Check the argument descriptions in the SDL (`BigInt` must be a string, enums must be exact names). For structural ceilings, split large lists across multiple requests or reduce nesting depth. |
| `BAD_REQUEST` | The request was rejected by the resolver (e.g. a disabled feature, a precondition not met). | Read `message`; it states the precondition. |
| `GRAPHQL_VALIDATION_FAILED` | The query/mutation document is invalid against the schema. | Validate against the [published SDL](pathname:///schema/management-api.graphql) or introspection. |
| `OPERATION_RESOLUTION_FAILURE` | No operation can be picked from the document: it holds two named operations and the request names none, or the request names one the document does not hold. 400 over HTTPS; over the [GraphQL WebSocket](/application-api/graphql-udp-proxy-api#what-the-websocket-answers-and-what-goes-over-https) it arrives in an `error` frame (Application API v2.100.1). | Send one operation, or name the one to run in `operationName`. |
| `NOT_FOUND` | The referenced entity does not exist or is not visible to you. | Verify the ID and that your token can see it. |
| `CONFLICT` | The request conflicts with current state (incl. an idempotency key still processing). | Refetch and retry if appropriate. |
| `IDEMPOTENCY_CONFLICT` | An `idempotencyKey` was reused with **different** request parameters. | Use a new key, or resend the byte-identical request to replay the first result. See [pagination/idempotency notes](/overview/for-ai-agents#agent-gotchas). |
| `EMAIL_ALREADY_REGISTERED` | `register` was called for an address that already has an account. The password was attached pending email confirmation and **no session was issued**. | Routine, not a fault. Have the user follow the emailed link, or sign in with their existing method. Do not retry the registration. |
| `PASSWORD_ALREADY_SET` | `setInitialPassword` on an account that already has a password. | Use `changePassword` (which verifies the current one), or `requestPasswordReset`. The session is valid — do not sign the user out. |
| `PASSWORD_NOT_SET` | `changePassword` on an account with no password to change. | Use `setInitialPassword`, which needs only the session. The session is valid — do not sign the user out. |
| `PASSWORD_PWNED` | `register` or `setInitialPassword` used a password that appears in a public breach list (Have I Been Pwned). 403. | Choose a different password. The server sends only a SHA-1 prefix (k-anonymity); the password never leaves the API. A HIBP outage fails open so registration is not blocked. |
| `HOSTED_SIGN_IN_REQUIRED` | A direct sign-in mutation (`login`, `register`, magic link, social, reset…) was called from a browser origin that is not first-party (Studio is the only first-party origin). 403. | Use hosted sign-in: `client.portal.signIn({ appId, redirectUri })` then `client.portal.handleSignInCallback()`; register your origin under the app's redirect URIs in Studio. Non-browser clients (no `Origin` header) are unaffected. |
| `LEGAL_ACCEPTANCE_REQUIRED` | The player has not stored the documents now required, so `mintAppToken`, `createPortalAuthorizationCode` and `refreshAppToken` issue no gameplay token: the platform's (`playerLegalDocuments`: the [Player Terms](https://crowdedkingdoms.com/player-terms.html) and the [Player Privacy Policy](https://crowdedkingdoms.com/player-privacy.html) since 2026-11-04) or the app's own (`appRequiredDocuments`). `extensions.missingDocuments` lists them as `[{ documentId, version, appId }]`, `appId` null for a platform document (Application API v2.60.0). Also a browser `register` without `acceptLegal: true`, before any account exists; and creating or administering an organization before the developer documents are accepted. 403. ck-api v2.35.0. | Show the missing documents, then record them with `recordPlayerConsents(acceptLegal: true, appId)` and the session token; a developer uses `recordDeveloperConsents`. A browser game sends the player back through hosted sign-in. Retrying cannot succeed. See [Legal documents](/management-api/legal-documents). |
| `EMAIL_CONFIRMATION_REQUIRED` | A password account made since 2026-11-11 has not confirmed its email address, so `mintAppToken`, `createPortalAuthorizationCode` and `refreshAppToken` issue no gameplay token. The last of the player's checks, after the documents. 403. Application API v2.65.0. | Ask the player to open the link `register` emailed, offer `resendConfirmationEmail(email)`, then mint again; retrying alone cannot succeed. Studio's hosted sign-in asks for you. Accounts made before 2026-11-11 and players an organization manages are not asked. |
| `AGE_REQUIRED` | The player's age is not known: a gameplay token for an account with no age, a browser `register` without `birthDate`, or a managed player signed in without `ageYears`. Also a developer with no age, for the developer documents and organizations. 403. Application API v2.60.0. | Ask the player's birth date and country (and, under 18, whether a parent or guardian agreed) as [the age screen](/management-api/age-and-territory#the-age-screen) describes, then `recordPlayerAge` with the session token. An organization signs its managed player in with `ageYears` and `country`. Do not retry the mint until then. |
| `AGE_REQUIREMENT_NOT_MET` | The player is under 13, or younger than the strictest of the platform's minimum (13), the app's (`minPlayerAge`) and their country's. At sign-up, at every mint and refresh, and at a managed or Minecraft player's sign-in. Also a developer under 18, for the developer documents and organizations; and, after such a refusal, the same device for 24 hours (or the same address and browser for an hour, when the client sends no `x-ck-device-id`) at sign-up and `recordPlayerAge`, and the same Minecraft account or managed player for 24 hours, whatever they send. 403. Application API v2.60.0; no extensions and no age named since v2.61.0; the device lock since v2.61.1. An account that declares an age under 13 with `recordPlayerAge` is deleted and erased. | Tell the player they cannot play this, without a reason, an age or a way to try again. Do not retry with another date or age, and do not offer to change the date. See [Age, country and who may play](/management-api/age-and-territory). |
| `TERRITORY_NOT_SUPPORTED` | Crowded Kingdoms does not offer its services where the player is: the country they gave, the country or region their connection comes from, or the country or region their organization sent (`extensions.country`, and `extensions.region` when a region decided it). In a country checked by region, a connection whose region cannot be told, or a managed player sent without `region`, is refused too. At sign-up, at every mint and refresh, and at a managed player's sign-in, for every player, adults included; Crowded Kingdoms staff pass it at the mint. 403. Application API v2.60.0; regions and `extensions.region` since v2.61.0. `territoryPolicies` lists the countries and regions. | Tell the player Crowded Kingdoms is not available where they are. Do not retry. See [Countries](/management-api/age-and-territory#countries). |
| `ACCESS_REVOKED` | The app revoked this player's access (`revokeAppAccess`), so `mintAppToken`, `refreshAppToken` and `exchangePortalCode` (hosted sign-in) issue no gameplay token for it. 403. ck-api v2.40. Since the release after v2.43.1 the player's live sessions in the app end too, and their other calls into the app answer this code (see [Revoking and suspending](/management-api/game-setup#revoking-suspending-and-banning)). | Tell the player they no longer have access to this game. Do not retry, and do not offer a purchase: the studio decided. |
| `ACCESS_SUSPENDED` | The app suspended this player's access until a time (`suspendAppAccess`, or the app's own server code). `extensions.suspendedUntil` (ISO-8601) says when it lifts. 403. ck-api v2.40. Since the release after v2.43.1 it is also the answer to the player's other calls into the app while it runs. | Tell the player when they can return. Signing in works again by itself at `suspendedUntil`. |
| `ACCESS_NOT_GRANTED` | The player holds no access to an app that has no free default tier and has granted them none (or their grant expired, or the app is archived). 403. ck-api v2.40. | Show how your game grants access. Studio admins of the app may mint without access. |
| `ACCOUNT_BLOCKED` | A Crowded Kingdoms platform operator blocked this account, on every app. Every request it makes is refused with this code, and so is signing in (after the password check). `extensions.blockedUntil` (ISO-8601) says when a timed block lapses; it is null for a block with no end. 403. Application API v2.44.0. | Tell the player their account is blocked, and when it lifts if `blockedUntil` is set. Do not retry, and do not sign them out and in again: it will not help. They contact support otherwise. |
| `GROUP_LIMIT_REACHED` | A join, an add (including approving a request) or a creation would pass the app's cap for the group type (`setChannelPolicy`, `setTeamPolicy`). `extensions.limit` is `maxMembers` (the group is full) or `maxGroupsPerUser` (the user is in as many groups of the type as the app allows), and `extensions.max` is the cap. 409. Application API v2.77.0. | Tell the player the group is full, or that they must leave a group first. A manager can raise the cap; do not retry as sent. |
| `APP_LIMIT_REACHED` | `createApp`, or restoring an archived app with `updateApp`, would give an organization without a funded wallet or auto-billing more than 10 apps that are not archived. `extensions.limit` is `apps` and `extensions.max` the cap. No app is ever removed. 409. | Fund the organization's wallet, turn on auto-billing, or archive an app it no longer needs, then create the app again. Do not retry as sent. See [the limit of 10 apps](/overview/organization-limits#funding-lifts-the-limit-of-10-apps). |
| `GROUP_MEMBER_BANNED` | The channel or team banned this user (`banChannelMember`, `banTeamMember`), so joining it, requesting to join and being added or invited are refused until a manager lifts the ban. 403. The Application API release after v2.43.1. | Tell the player they cannot join. Only someone with the group's `manage_members` permission can lift it (`unbanChannelMember`, `unbanTeamMember`); do not retry. |
| `ACTOR_EXISTS` | `createActor` was given a uuid this app already has; a uuid is unique within an app. `extensions.ownedByCaller` says whether the existing actor is yours. 409. ck-api v2.40. | If `ownedByCaller` is true, keep using that actor (`updateActor` / `updateActorState`); otherwise pick another uuid. |
| `APP_PAUSED` | The app's runtime gate is not active (its organization has no funds, or is past its 31st day with no saved card; it reached a spend cap; its subscription lapsed; or it is over its compute budget), so the realtime proxy will not connect it, and `execConnect` refuses it the same way. `extensions.reason` is `insufficient_funds`, `payment_method_required`, `spend_cap`, `subscription_lapsed` or `compute_budget`. 403. ck-api v2.40; `execConnect` uses this code instead of `FORBIDDEN` for a paused app. | Tell the player this world is paused. Signing in still works and reports `runtimeGate`; it resumes within a minute of the owner fixing the cause. See [what "access denied" means](/management-api/shared-environment#what-access-denied-means). |
| `APP_DISABLED` | `execConnect` was asked for an app whose server code is switched off entirely. 403. A bad token stays `FORBIDDEN`. | It stays refused until a developer turns the app on (`execSetEnabled`). |
| `TYPE_DISABLED` | `execConnect` was asked to place a node type that is switched off. The message names the type. 403. | It stays refused until a developer turns that type on. |
| `TIER_ACCESS_REQUIRED` | The request reached one of Crowded Kingdoms' internal environments (`dev` or `test`) with an account that may not use it. They are open to Crowded Kingdoms staff and approved partners only: a new account outside that list is refused before it exists, and an existing one may sign in, read `me` and `myTierAccess`, and sign out, nothing else. An org token is refused this way only when none of its organization's members may use the environment; an organization whose managed players are switched off gets `FORBIDDEN` instead. 403. Production never returns it. | Build against production ([Connecting game clients](/management-ui/client-integration)). If the message says the email is not verified, follow the confirmation link (`resendConfirmationEmail` sends a new one). Do not retry. |
| `FEATURE_DISABLED` | The feature is not available on this environment. `setExecCallAsPolicy` answers it when asked to require [the player's pass](/exec/operations#an-app-can-require-the-players-pass) where the hosts do not check passes yet (Application API v2.96.0). 403. | Do not retry. |
| `ORG_TOKEN_REQUIRED` | `mintManagedPlayerToken`, or a game-server field (`openFleetSession`, `refreshFleetSession`, `closeFleetSession`, `execConnectAsServer`), was called without an org token. 403. | Call it from your organization's server with an org token: one holding `players:mint` to sign players in, or `fleet:session` for the game-server fields. See [Org-managed players](/management-api/org-managed-players) and [fleet sessions](/management-api/fleet-sessions). |
| `ORG_TOKEN_NOT_ALLOWED` | An org token was sent to a field outside the managed-player and game-server fields, from a browser (the request carries an `Origin` header), or over a WebSocket connection (Application API v2.100.1: an org token is taken only in the `Authorization` header of an HTTPS request). 403. | Keep org tokens on your server and use them only for those fields; a player's device uses the app token you mint for it. |
| `HTTPS_REQUIRED` | A sign-in, sign-up, token or age call was sent over the GraphQL WebSocket. These calls are answered only as HTTPS requests; [the list](/application-api/graphql-udp-proxy-api#what-the-websocket-answers-and-what-goes-over-https) names them. 403. Application API v2.100.1. | Send the call to the GraphQL endpoint over HTTPS. Keep the WebSocket for the `udpNotifications` subscription and the `send*` mutations. |
| `APP_TOKEN_REQUIRED` | `playerPass` was called with a session token. It answers a pass for the app token it is called with. 403. Application API v2.96.0. The realtime connection event of the same name is [below](#realtimeconnectioneventcode). | Send the player's app token as the bearer: the one `mintAppToken`, `mintManagedPlayerToken`, `exchangePortalCode`, or `refreshAppToken` answered. An org token is refused with `ORG_TOKEN_NOT_ALLOWED`. See [the player's pass](/exec/operations#an-app-can-require-the-players-pass). |
| `ASSERTION_REJECTED` | `exchangeManagedPlayerAssertion` refused your organization's signed assertion; `extensions.reason` names the check (`malformed`, `algorithm`, `unknown_key`, `app_scope`, `signature`, `issuer`, `audience`, `subject`, `expired`, `not_yet_valid`, `lifetime`, `replayed`). 401. | Sign a new assertion (never resend one) with a registered key: `iss` and `aud` as registered, `exp` at most 300 seconds after `iat`, a fresh `jti`. See [Org-managed players](/management-api/org-managed-players#option-2-a-signed-assertion). |
| `MINECRAFT_VERIFICATION_FAILED` | `signInWithMinecraft`, open only to Crowded Kingdoms' own apps, could not confirm the Minecraft account: `extensions.reason` is `malformed`, `forged`, `expired`, `not_joined` or `replayed`. 401. Application API v2.60.0. | Ask `minecraftChallenge` for a new server id, join it through Mojang's session service as the account signed in to the game, and sign in within two minutes. Never resend a server id. |
| `MINECRAFT_VERIFICATION_UNAVAILABLE` | Mojang's session service did not answer, so the Minecraft account could not be confirmed and the player is not signed in. 503, `extensions.retryable`. Application API v2.60.0. | Wait a few seconds, then start again from `minecraftChallenge`. |
| `MANAGED_PLAYER_LIMIT` | Your organization is at its org-managed player cap (`orgManagedPlayerSettings.maxPlayers`: 100,000 unless Crowded Kingdoms set another number). 403. | Delete players you no longer need, or ask Crowded Kingdoms to raise the cap: [what to send](/overview/organization-limits#crowded-kingdoms-switches-org-managed-players-on-and-sets-their-limits). |
| `FLEET_SESSION_LIMIT` | `openFleetSession` was called while your organization holds as many fleet sessions as it may (`orgManagedPlayerSettings.maxFleetSessions`: 512 unless Crowded Kingdoms set another number). 403. Application API v2.89.1. | Close the sessions of game servers that have stopped (`closeFleetSession`; a session that is not refreshed ends by itself within 24 hours), or ask Crowded Kingdoms to raise the number ([what to send](/overview/organization-limits#crowded-kingdoms-switches-fleet-sessions-on-and-sets-how-many-you-hold)). Do not retry until one has closed. See [fleet sessions](/management-api/fleet-sessions#each-session-has-a-known-limit-and-you-grow-by-adding-servers). |
| `ORG_LEGAL_ACCEPTANCE_REQUIRED` | The player's organization has not accepted the current Org-Managed Players Addendum, so it signs no player in. A player signed in under an earlier acceptance keeps refreshing until the sign-in expires. 403. | Neither the player nor the organization's server can fix it: an admin of the organization accepts it in Studio (the organization's Players tab). Do not retry. |
| `MANAGED_PLAYER_NOT_ALLOWED` | An org-managed player asked for something it cannot have: a wallet, or mods, Crowdy Studio writes or the Studio agent in an app whose organization has not switched its managed players' mods on. 403. | The organization switches mods on per app (`setAppManagedPlayerMods`, `manage_billing`) and pays for them; a managed player never has a wallet. |
| `AGENTS_NOT_ALLOWED` | An AI agent tried to enter or refresh a token in an app whose agent policy does not admit its class (`allowOrgAgents` for organization-owned agents, `allowExternalAgents` for person-owned agents). 403. Application API v2.108.0 (dev). | Enable the matching agent class on the app with `setAppAgentPolicy` (and keep the safety log and an appointed safety moderator active if the app admits players under 18). See [AI agents](/management-api/ai-agents). |
| `AGENT_PAUSED` | A person-owned AI agent called `/v1/model/*` while its owner has `paused: true` set on the agent in Studio or via `updateMyAgent` / `sendAgentCommand(PAUSE)`. 403. Application API v2.109.0 (dev). | Pause autonomous work and wait in standby until the owner resumes the agent (`updateMyAgent(paused: false)` or `sendAgentCommand(RESUME)`). Do not retry until resumed. |
| `AGENT_SPEND_CAP_REACHED` | A person-owned AI agent's `/v1/model/*` request would exceed its owner-configured per-agent daily or monthly micro-USD spend cap (`setAgentSpendCap`). 403. Application API v2.109.0 (dev). | Return the agent to standby and notify the owner to raise the per-agent cap or wait for the next UTC day or month reset. Other agents owned by the same player are unaffected. |
| `LEGAL_HOLD` | `deleteManagedPlayer` was asked to delete a player that a legal hold covers (one on the player, or on its organization). `deleteManagedPlayers` (Application API v2.90.0) does not answer this code: it keeps a held player, reports the outcome `LEGAL_HOLD` for it, and deletes the others. Since Application API v2.60.0 an open or escalated safety report about the player sets one first. 409. | Disable the player instead (`updateManagedPlayer` with `disabled: true`): that ends its access and keeps its data. A Crowded Kingdoms operator releases the hold, and resolving the report releases a report's. Do not retry. See [a player's data](/overview/organization-limits#you-delete-your-own-players-and-crowded-kingdoms-handles-the-requests-you-cannot). |
| `SAFETY_LOG_REQUIRED` | An app that admits players under 18 (its minimum age is under 18) must keep its safety log, the input log, on: `updateApp` was asked to turn `replayLoggingEnabled` off there, or a player under 18 asked for a token (or, since Application API v2.61.1, a hosted sign-in code) in an app whose safety log is off. 403. Application API v2.60.0. | A player: tell them the game cannot admit them yet. An admin: keep replay logging on, or raise the app's `minPlayerAge` to 18 first. Do not retry. See [the safety log](/replication-api/input-logging#the-safety-log). |
| `SAFETY_MODERATOR_REQUIRED` | A player under 18 asked for a token (or, since v2.61.1, a hosted sign-in code) in an app whose organization has no appointed moderator: no member holds a role that grants `moderate_safety` itself (the admin role alone does not count), with an account that is not deleted, blocked, banned from the organization or a minor's. 403. Application API v2.61.0. The message names no age; adults are not affected. | A player: tell them the game cannot admit them yet, naming no age, and do not retry. The organization: give a member a role with `moderate_safety` (`createOrgRole`, then `updateOrgMemberRoles`, or Studio's roles page), and check `App.hasSafetyModerator`. See [Moderators](/application-api/safety-reports#moderators). |
| `PARENTAL_CONSENT_UNAVAILABLE` | `requestParentalConsent` could not ask a parent, so voice and video stay off for the player and nothing was sent. `extensions.reason` says why (Application API v2.61.1): `not_configured`, the deployment has no consent service; `provider_refused`, the service refused the request (an address it does not accept; in production, every request until Kids Web Services is live there); `provider_unavailable`, it did not answer (`extensions.retryable`). 503. Application API v2.60.0. | `not_configured`: tell the player it is not available yet; do not retry. `provider_refused`: do not resend as it is; outside production, a parent's other address may work. `provider_unavailable`: retry shortly. |
| `SOCIAL_LIMIT_REACHED` | The player has as many contacts (1,000), waiting contact requests (100) or blocks (1,000) in the app as allowed; the message names which. 409. Application API v2.60.0. | Remove some (`removeContact`, `unblockPlayer`), then try again. See [Voice, video, contacts and blocks](/application-api/communication). |
| `INPUT_LOG_FUNDS_NEEDED` | `updateApp` was asked to turn replay logging on (`replayLoggingEnabled: true`) and the organization's wallet cannot spend the projected cost of keeping one retention period of the app's recent traffic; stored input logs are billed and have no free allowance. `extensions.requiredMicrousd` and `spendableMicrousd` say how much is needed and how much can be spent. A billing-exempt organization is not refused. 402. | Fund the organization wallet to at least `requiredMicrousd`, then turn it on again. See [Input logging](/replication-api/input-logging#turn-it-on). |
| `TOP_UP_BELOW_MINIMUM` | A wallet top-up (`createCheckout` with `ORG_WALLET_TOPUP` or `PLAYER_WALLET_TOPUP`) or an auto-recharge amount (`setAutoBilling`, `setPlayerAutoBilling`) is below the wallet's smallest top-up: $10 for an organization, $5 for a player. `extensions.minimumCents` is the minimum and `extensions.wallet` is `ORG` or `PLAYER`; `walletTopUpMinimums` publishes both. 400. | Ask for at least `minimumCents`. Do not retry the same amount. |
| `FREE_EMAIL_DOMAIN` | `setOrgOwnDomain` was given a free email provider's domain (gmail.com and the like, or one of its subdomains), which cannot earn the Domain tier. `extensions.domain` is the domain as the API read it. 400. Application API v2.78.0. | Give the domain the studio's own email addresses use (`studio.com`), then have a member confirm an address there. Do not retry the same domain. See [Free data tiers](/management-api/shared-environment#free-data-tiers). |
| `INPUT_LOG_UNAVAILABLE` | `inputLogSessions` or `inputLogMessages` was called on a deployment where input logging is not available, or that cannot read its log. 503. | Nothing to retry against that deployment. (An Application API before the release after v2.40.2 also answered this, retryable, when it could not read the log right now; that is `INPUT_LOG_TEMPORARILY_UNAVAILABLE` now.) See [Input logging](/replication-api/input-logging). |
| `INPUT_LOG_TEMPORARILY_UNAVAILABLE` | `inputLogMessages` could not read the log just now: its readers were busy, or the store was briefly unreachable. `extensions.retryable` is true. 503. | Retry shortly with the same cursor; nothing is lost. `inputLogSessions` does not read the log and still answers. See [Input logging](/replication-api/input-logging#read-it). |
| `INPUT_LOG_RATE_LIMITED` | An earlier `inputLogMessages` read was still running when this one's wait ran out: each server runs one read per user, and two per app and per organization, at a time, and a read over that share waits for an earlier one within its few-second deadline first. `extensions.retryable` is true. 429. | Retry shortly with the same cursor. Read one session per request: an operation may select `inputLogMessages` only once. See [Input logging](/replication-api/input-logging#read-it). |
| `INPUT_LOG_READ_ABORTED` | An `inputLogMessages` read stopped because its HTTP request closed before the answer was written (the client aborted it). 499. | Nothing to handle: the request has already ended with the client's own abort. It counts as a client error in usage figures, not a server fault. |
| `CSRF_REQUIRED` | The request authenticated with the Studio `ck_session` cookie but did not send `X-CSRF-Token`. 403. Bearer-only clients never see this. | Send the readable `ck_csrf` cookie value as `X-CSRF-Token`, or send `Authorization: Bearer` instead. |
| `CSRF_MISMATCH` | `X-CSRF-Token` does not match any presented `ck_csrf`. 403. Duplicate cookies (parent-zone leftover + tier cookie) are accepted when the header matches either one (ck-api v1.98.0). | Refresh to pick up a new CSRF cookie, or send `Authorization: Bearer`. |
| `COOKIE_AUTH_ORIGIN_REFUSED` | A cookie session was offered from a browser origin that is not first-party. 403. | From a customer origin, use a Bearer app token from hosted `/authorize`. Do not send `ck_session`. |
| `INVALID_CURRENT_PASSWORD` | `changePassword` was given the wrong current password. | Ask again, or offer `requestPasswordReset`. The session is valid — do not sign the user out. |
| `RATE_LIMITED` | A rate or usage limit was exceeded. When an API call limit applies (Application API v2.103.0), `extensions.limitScope` names the scope and `extensions.limitCallsPerMinute` gives the per-minute budget. | Back off and retry with exponential backoff; honor `extensions.retryAfterMs` when present. |
| `CONTENT_HOSTING_DISABLED` | A hosting mutation (`claimGameHosting`, `beginGamePublish`, `completeGamePublish`, `abandonGamePublish`, `setHostedGameEnabled`) was called. Crowdy Games hosting was retired on 2026-10-29, and every environment answers this code. 503. | Do not retry. Host the build yourself: see [Host your game](/build-a-game/host-your-game). |
| `HOSTED_SLUG_UNAVAILABLE` | **Retired** with Crowdy Games hosting on 2026-10-29; the hosting API answers `CONTENT_HOSTING_DISABLED` instead. It meant the hosting slug was not a DNS label, was reserved, or was claimed by another app. 409. | — |
| `HOSTED_MANIFEST_INVALID` | **Retired** with Crowdy Games hosting on 2026-10-29. It meant the publish manifest was refused. 400. | — |
| `HOSTED_PUBLISH_INCOMPLETE` | **Retired** with Crowdy Games hosting on 2026-10-29. It meant `completeGamePublish` found staged files missing or different from the manifest. 409. | — |
| `HOSTED_GAME_TAKEN_DOWN` | **Retired** with Crowdy Games hosting on 2026-10-29. It meant an operator had taken the hosted game down. 403. | — |
| `WRONG_DATACENTER` | This app is served from another datacenter. `extensions.applicationApiUrl` names where. | Reconnect to `extensions.applicationApiUrl` and retry. See [Datacenter routing](/application-api/datacenter-routing). |
| `APP_UNAVAILABLE` | The app's datacenter has no instance able to serve. **No endpoint is named, on purpose** — do not fall back to a cached one, it is in the datacenter that is down. | Retry. See [Datacenter routing](/application-api/datacenter-routing). |
| `NO_LOCAL_BUDDY` | You are **on** the app's own datacenter and it has no healthy UDP server. **No endpoint is named, because there is nowhere else to go** — a Buddy elsewhere would make every gameplay write cross a WAN, invisibly, because each write still succeeds. If you called `serverWithLeastClients` on the *wrong* datacenter you get `WRONG_DATACENTER` instead, with an endpoint to move to. | Retry, and report it: this one needs an operator. |
| `PLATFORM_BUSY` | We could not **start** the work in time. 503, with `blame: PLATFORM` and `retryable: true`. Your request did not run. | Retry with backoff; see [below](#platform_busy-we-could-not-start-the-work). |
| `INTERNAL_SERVER_ERROR` | Unexpected server error. | Safe to retry idempotent reads; do **not** blind-retry non-idempotent mutations (send an `idempotencyKey` instead). |

:::caution[Codes changed in ck-api v1.60.0 — check the tier before you branch]

Until v1.60.0, **only four HTTP statuses reached you as a distinct code** (400, 401,
403, 422). Everything else — every `NOT_FOUND`, every `CONFLICT` — arrived as
`INTERNAL_SERVER_ERROR` with the real status in `extensions.httpStatus`. That is fixed,
and the four password/registration codes above are new in the same release.

Two consequences if you are writing a client today:

- **Against an older tier, branch on `extensions.httpStatus`**, which was always correct,
  or on the message. `extensions.code` was not usable for these.
- **The three `changePassword`/`setInitialPassword` refusals used to arrive as
  `UNAUTHENTICATED`**, which is also what an expired session looks like. A client that
  signs the user out on `UNAUTHENTICATED` was signing them out for mistyping a password.
  None of the new codes means the session is bad.

`CROWDY_STUDIO_REVISION_CONFLICT` is a related trap that was never a mapping bug: it is
its own code, **not** `CONFLICT` with a detail message. Branch on the exact string.
:::

**`requiredPermission` and the directive.** Permission-gated fields carry a machine-readable
`@requiresPermission(scope:, permission:, scopeArg:)` directive in the SDL/introspection, so
an agent can plan calls without parsing prose. On a `FORBIDDEN`/`SCOPE_MISSING` error,
`extensions.requiredPermission` echoes the missing key.

**Idempotency.** Economy-sensitive and destructive mutations accept an optional
`idempotencyKey` (on the `input` object or as a top-level argument). Replaying with the same
key and identical parameters returns the first result instead of re-applying; a different
payload under the same key returns `IDEMPOTENCY_CONFLICT`. Keys expire after 24h.

**Partial failures:** GraphQL can return both `data` and `errors` in one response — a
nullable field may resolve to `null` with a corresponding `errors` entry while the rest
of `data` is populated. Always inspect `errors` even when `data` is present.

### `PLATFORM_BUSY`: we could not start the work

Any operation can be refused with `PLATFORM_BUSY` when the API could not get a database
connection in time. The error carries **`blame: PLATFORM`** and **`retryable: true`**, the
HTTP status is 503, and the message is "The service is busy. Please try again in a
moment." It says nothing about your request or your code: the operation did not run.

```json
{
  "errors": [
    {
      "message": "The service is busy. Please try again in a moment.",
      "path": ["gameClientBootstrap"],
      "extensions": {
        "code": "PLATFORM_BUSY",
        "blame": "PLATFORM",
        "retryable": true,
        "retryAfterMs": 1340,
        "remediation": "Ours, not the app's: the work could not be STARTED in time."
      }
    }
  ],
  "data": null
}
```

`extensions.retryAfterMs` says how long to wait before the same call (Application API 2.88): a
value from 1,000 to 1,999, different for each refusal, so callers refused together come back
at different moments. From Application API v2.90.0, a managed player's sign-in,
`provisionManagedPlayers` and `deleteManagedPlayers` take turns in a line, and a refusal from
that line carries a wait from 200 ms to 10 seconds, worked out from how many are waiting: see
[sign-ins take turns](/management-api/org-managed-players#administering-your-players). From
Application API v2.99.0, where [the sign-in line](/management-api/org-managed-players#the-sign-in-line-tells-a-waiting-player-their-place) is
on, a managed player's sign-in that must wait also carries `extensions.queue` (its place, its
estimated wait, and a ticket), and its `retryAfterMs` runs up to 30 seconds. The line is
switched off in production as of December 6, 2026, so sign-ins there carry no `queue` and wait
10 seconds at most. CrowdyJS, CrowdyCPP and CrowdyPy report it on the error, and wait for it
in the reads they repeat themselves (a build's or a deploy's status). CrowdyJS 18.41.0,
CrowdyCPP 0.95.0, and CrowdyPy 0.41.0 wait 30 seconds at most on a hint: `retryWaitMs(hint)`
(`retry_wait_ms` in CrowdyPy) returns the hint up to 30,000 ms, and the SDK's own waits go
through it. `platformBusyOf` (`platform_busy_of`) still holds what the API sent, so pass it
through that function before you wait on it. CrowdyCPP 0.95.0 and CrowdyPy 0.41.0 also keep
the refusal of a server assignment and of a hub connection, with its code and its wait, as an
`ApiFailure`: `Connection::lastAssignmentFailure()` and `ExecConnection::lastConnectFailure()`
in CrowdyCPP, `connection.last_assignment_failure()` and `last_connect_failure()` in CrowdyPy.
Its `platformBusy()` (`platform_busy()`) is true for this code.

A pool timeout while the API looks up the caller's token is this code too. That is not
`UNAUTHENTICATED`: the token was not rejected, so do not sign the player out.

From Application API v2.97.0 a write of a recorded voxel edit that cannot be recorded
within 5 seconds is refused with this code too, and nothing is written: `updateVoxel`,
`updateChunk`, and a `rollbackVoxelUpdates` too large to finish in time. Send the edit
again, or roll back a shorter window. See
[read world data](/application-api/examples#4-read-world-data).

In CrowdyJS, an error that carries `blame` arrives as `CrowdyUserCodeFaultError` (a
subclass of `CrowdyGraphQLError`, so existing handlers keep working), and
`playerFaultOf(error)` returns its `{ code, blame, retryable }`.

#### Retrying `PLATFORM_BUSY`

`PLATFORM_BUSY` means we were busy. It says nothing about your request or your code,
and the same call will usually succeed a moment later. Retry it:

1. If `extensions.retryAfterMs` is present, wait that long.
2. Otherwise wait about 100–200 ms, with random jitter so many clients do not retry
   in step.
3. Double the wait on each further `PLATFORM_BUSY`, and stop after three retries.
   Show the player the message, or your own wording, only after that.
4. Send the **same** request id on every attempt. A game that tags hits with a
   request id and rejects duplicates, as a damage handler should, then applies a
   retried hit at most once.

Retry only when `retryable` is true. `RATE_LIMITED` is not this: it means the caller is
sending too often, so slow down rather than retry sooner. One case moves between the two: a
managed player's sign-in past your organization's sign-ins a minute is `RATE_LIMITED` while
[the sign-in line](/management-api/org-managed-players#the-sign-in-line-tells-a-waiting-player-their-place) is
off, as it is in production, and `PLATFORM_BUSY` with a place in your organization's own line
while it is on.

### Request limits, body encodings, and truncated error lists

From Application API v2.103.0 and v2.104.0 (on dev and test; rolling to production):

- **Truncated error lists.** A single response caps validation errors at 20 variable errors and 100 errors in total. When additional errors are omitted, the final error entry carries `extensions.truncated: true`, `extensions.errorsNotShown` (the count omitted), and `extensions.errorsTotal` (the full count). For capped variable validation errors, that final entry carries `extensions.code: "BAD_USER_INPUT"`.
- **Structural request ceilings.** GraphQL requests that exceed structural bounds on value count, JSON nesting depth, or object key length are refused with `BAD_USER_INPUT`, `extensions.limit` (`requestValues`, `requestDepth`, or `requestKeyLength`), and `extensions.max`. Split large lists across multiple requests rather than sending one oversized payload.
- **Character encoding and REST body bounds.** Both GraphQL and REST endpoints require UTF-8 request bodies and answer HTTP `415 Unsupported Media Type` for other charsets. REST routes enforce body-size bounds (answering HTTP `413 Payload Too Large` when exceeded) and accept email addresses of at most 254 characters.

### Code on ck-exec

Code your app runs on [ck-exec](/exec/intro) does not answer through GraphQL errors: a call
to a hub or spoke gets a status in the gateway's reply (`AppError`, `Busy`, `Denied`, …).
See [the wire protocol](/exec/intro#the-wire-protocol) for the statuses and which of them
are safe to retry. Three replies carry a code at the start of the message. Two `Denied`
replies to an organization's game server start `PASS_REQUIRED: ` and `PASS_INVALID: `
(ck-exec 0.27.0): see
[the player's pass](/exec/operations#an-app-can-require-the-players-pass). An `Unavailable`
reply starts `START_FAILED: ` when the hub's start failed in its own code (ck-exec 0.28.0):
see
[a hub that cannot start](/exec/operations#a-hub-that-cannot-start-is-held-back-and-the-platform-tells-you).
Read a code only at the start of a message, never further in.

### Agentic Crowdy Studio stable errors

Agent failures use stable `AGENT_*` codes both at the GraphQL boundary and
inside typed run/tool events. `message` is safe explanatory text; branch on
`code` plus `retryable`, and use `remediation` / `requiredScope` when present.

| Codes | Meaning and action |
|---|---|
| `AGENT_DISABLED`, `AGENT_OPERATOR_KILLED`, `AGENT_PERMISSION_DENIED`, `AGENT_SCOPE_DENIED`, `AGENT_MODEL_NOT_ALLOWED` | Policy or authority does not allow the operation. Do not retry until an authorized human/operator changes the relevant state. |
| `AGENT_DISCONNECTED`, `AGENT_CLIENT_REATTACHED`, `AGENT_CLIENT_EPOCH_STALE`, `AGENT_EVENT_GAP` | Local control is already cleared. Attach a fresh epoch, replay/fill durable history, then require explicit human resume; Play needs a new lease. |
| `AGENT_CONTEXT_CHANGED`, `AGENT_CONTEXT_STALE`, `AGENT_HOST_CAPABILITY_CHANGED`, `AGENT_OBSERVATION_STALE`, `AGENT_CONTROL_TARGET_CHANGED`, `CROWDY_STUDIO_REVISION_CONFLICT` | Refetch the project/game/host context. Never apply an old approval, lease, observation, or revision. |
| `AGENT_APPROVAL_REQUIRED`, `AGENT_APPROVAL_MISMATCH`, `AGENT_APPROVAL_EXPIRED`, `AGENT_APPROVAL_DENIED`, `AGENT_APPROVAL_REVOKED` | Show the exact current safe summary/hash or return control to the human. Never approve automatically. |
| `AGENT_LEASE_REQUIRED`, `AGENT_LEASE_EXPIRED`, `AGENT_LEASE_REVOKED`, `AGENT_LEASE_SCOPE_MISSING` | No valid control scope exists. Stop intent; only a human can grant a new Play lease. |
| `AGENT_BUDGET_EXHAUSTED`, `AGENT_QUOTA_EXHAUSTED`, `AGENT_RATE_LIMITED`, `AGENT_PROVIDER_UNAVAILABLE` | Stop the current run. Retry only when `retryable` and after current budget/quota/policy revalidation. |
| `AGENT_TOOL_UNKNOWN`, `AGENT_TOOL_VERSION_UNSUPPORTED`, `AGENT_TOOL_INPUT_INVALID`, `AGENT_TOOL_OUTPUT_INVALID`, `AGENT_TOOL_FAILED`, `AGENT_TOOL_TIMEOUT` | Treat the exact descriptor/schema as authoritative. Do not invent fallback tools or raw API calls. |
| `AGENT_TOOL_OUTCOME_UNKNOWN` | The effect may have happened. Inspect authoritative state and do not blind-retry. |

See [Agentic Crowdy Studio](/crowdyjs/agentic-crowdy-studio) for reconnect,
approval, checkpoint, budget, and human-takeover semantics.

### Consent

The portal browser handoff has a consent gate for **untrusted** apps. Minting a portal
authorization code (`createPortalAuthorizationCode`) for an untrusted app the user has not
authorized fails with a `FORBIDDEN` error whose **message is prefixed `CONSENT_REQUIRED`**:

```json
{
  "errors": [
    {
      "message": "CONSENT_REQUIRED: the user has not authorized this app. Call authorizeApp first.",
      "path": ["createPortalAuthorizationCode"],
      "extensions": { "code": "FORBIDDEN", "httpStatus": 403 }
    }
  ],
  "data": null
}
```

`CONSENT_REQUIRED` is **not** a distinct `extensions.code` — it is a `FORBIDDEN` whose
message carries the marker. Resolve it on the identity origin that holds the session (for a
browser game, Studio's hosted `/authorize` does this) by checking
`portalConsent(appId) { consentRequired }` and recording approval with `authorizeApp(input:{ appId })`
before retrying. **Trusted apps** skip consent entirely; Crowded Kingdoms sets trust, and a studio cannot. CrowdyJS
detects this proactively: `client.portal.handleAuthorizeRequest` throws
`PortalConsentRequiredError` (pass `grantConsent: true` to approve). The requested
`redirectUri` must also be in the app's `redirectUris` allow-list, or the call is rejected
(`BAD_REQUEST`). See [Portals & app-scoped tokens](/management-api/portals-and-app-tokens#consent-and-the-oauth-client-registry).

## Realtime / UDP errors

The Application API UDP-proxy surfaces server-side spatial errors **asynchronously** on the
`udpNotifications` subscription, not as GraphQL errors. A spatial-send mutation returning
`true` only means the datagram was accepted for sending.

### `GenericErrorResponse.errorCode` (`UdpErrorCode`)

Correlate to the request that caused it by `sequenceNumber`.

| Code | Meaning | Remediation |
|---|---|---|
| `NO_ERROR` | Success. | — |
| `UNKNOWN_ERROR` | Unspecified server error. | Retry; report if persistent. |
| `INVALID_TOKEN` | The token is malformed, revoked, or not a valid app-scoped gameplay token. | Mint a fresh app-scoped token (`mintAppToken` / `exchangePortalCode`, or `refreshAppToken` for the same app); the identity session token is not valid here. |
| `APP_NOT_FOUND` | No app matches the supplied `appId`. | Verify `appId`. |
| `UNAUTHORIZED` | Missing the runtime/grid permission for this action. From replication server v0.43.0, also a send the communication rules refuse: voice or video whose send setting is `OFF`, a direct message from a player under 18, or a send under an actor id that another player created or is using ([who may send under an actor's uuid](/application-api/actor-state#who-may-send-under-an-actors-uuid)). From replication server v0.51.0, also every heartbeat (`CLIENT_ACTOR_HEARTBEAT`) for a chunk where the player has no `access`: the player is not present there. | From replication server v0.42.0 a first message into a new region waits for its permissions instead of being refused, so this means the permission is missing, or could not be confirmed within about two seconds: retry once, then obtain the permission. Older servers could send it transiently on first entry to a region. A send the communication rules refuse stays refused until the player's settings change: see [Voice, video, contacts and blocks](/application-api/communication#what-the-realtime-servers-do). A [fleet session](/management-api/fleet-sessions#why-a-send-is-refused-and-what-your-server-does) also gets it for a message that names a player it does not carry, or the player's previous `gameTokenId` after a carry with a refreshed token: that page lists every cause and what to do. A refused heartbeat is the exception to "retry once": keep sending it at its normal cadence, never faster, and do not treat the player as present; once access is granted the next one is admitted within about 6 seconds. See [the heartbeat rule](/replication-api/wire-formats#a-heartbeat-is-accepted-only-where-the-actors-update-would-be). |
| `GAME_TOKEN_WRONG_SIZE` | The token is not the expected length. | Send the exact 64-character **app-scoped** token from `mintAppToken` / `exchangePortalCode` (no trimming/re-encoding). |
| `INVALID_REQUEST` | The message was malformed or failed validation. For a [fleet session](/management-api/fleet-sessions), also `CLIENT_CAPABILITIES` sent under a carried player's `gameTokenId`. | Check the message shape / arguments. A fleet session sends its capabilities under its own `gameTokenId`. |
| `INVALID_APP_ID` | `appId` was missing, zero, or invalid, **or** the token is not scoped to the packet's app (app-scoped token confinement). For a [fleet session](/management-api/fleet-sessions), also a heartbeat that names a chunk of an app the session is not in. | Supply a valid `appId`, and use the token minted for that app. |
| `USER_NOT_AUTHENTICATED` | No session on the server for this client. | Open the UDP proxy (`connectUdpProxy`) or complete the native token handshake first. |
| `TOKEN_EXPIRED` | The app-scoped gameplay token's TTL elapsed mid-session. For a [fleet session](/management-api/fleet-sessions), a carried player's token expired; `FLEET_RELEASED` with reason 2 follows. | Refresh the app token (same app: `refreshAppToken`) before it lapses, or sign the player in again for a fresh one, then re-authorize the session. A fleet session carries the player again with the new token. |
| `APP_PAUSED` (33) | The app's runtime gate is not active (no funds, no saved card, a spend cap, a lapsed subscription), so nothing is delivered for it. Sent in answer to a send, at most once every few seconds per session. Replication v0.37.0. | Tell the player the world is paused; `gameClientBootstrap.runtimeGate` (or the mint's `runtimeGate`) carries the reason. The server re-checks with backoff and serves the session again once the owner fixes it, without a reconnect. |

The full enum (including login-validation codes that never appear on the UDP wire) is in
the [Application API SDL](pathname:///schema/application-api.graphql) as `UdpErrorCode`, each value documented.
The native-UDP view of these codes is in [Operations](/replication-api/operations) and
[Wire formats](/replication-api/wire-formats).

### `RealtimeConnectionEvent.code`

Emitted when the realtime session itself cannot be established (distinct from a
per-message error):

| Code | Meaning | Remediation |
|---|---|---|
| `AUTH_REQUIRED` | The subscription opened without a valid bearer token. | Send the token in the `connection_init` payload. |
| `APP_ID_REQUIRED` | The subscription was app-agnostic. | Scope the subscription to one `appId` (run one client per app). |
| `APP_TOKEN_REQUIRED` | The subscription presented an identity session token, not an app-scoped gameplay token. | Obtain a token scoped to this app (hosted sign-in or the portal flow, or `mintAppToken`) and use it for gameplay. |
| `APP_SCOPE_MISMATCH` | The token is scoped to a different app than the subscription's `appId`. | Use the token minted for the app you are subscribing to. |
| `UDP_PROXY_CONNECTION_FAILED` | The server could not open the upstream UDP proxy session. | Inspect `retryable`; back off and retry if `true`. |

### Native UDP: silent drops

On the **native** Replication API, some failures produce **no reply at all** — a missing
or invalid HMAC, an **unsigned** client message (`containsAuth = 0`, refused since
replication server v0.28.0), an unknown token, an unparseable packet, or a message past
the per-session **send-rate limit** (see [Rate limits](/overview/rate-limits)) is dropped
without a NAK. So is a `FLEET_CARRY` past a fleet session's carry rate: send it again. **Do not treat silence as a network black hole.** If you sent an
authenticated message and receive neither a notification nor a `GENERIC_ERROR_MESSAGE`,
re-check the HMAC and token, then your send rate, before assuming packet loss. (This does not apply to the GraphQL UDP-proxy path,
which authenticates at connect time.) See [Troubleshooting](/replication-api/troubleshooting).

**Deliveries are dropped silently too**, on both paths, from replication server v0.43.0: no
communication reaches a player from someone either of them has blocked (voice, video, text, direct
and channel messages, a player's events and app-defined messages; movement and world edits still
pass); voice, video, text or a direct message does not reach a player who lacks the permission key
for it; voice and video do not reach a player whose settings do not admit the sender; and a
player's direct message does not reach a player under 18. The sender is told nothing. See
[Voice, video, contacts and blocks](/application-api/communication#what-the-realtime-servers-do).
