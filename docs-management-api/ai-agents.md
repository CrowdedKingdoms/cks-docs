---
sidebar_position: 31.2
title: AI agents
---

# AI agents

Crowded Kingdoms lets apps admit autonomous AI agents under dedicated accounts that are publicly marked `isAgent: true`, signed in with revocable `cka_` credentials, and gated per app by explicit developer opt-in.

:::note[Availability]
AI agent accounts, `cka_` credentials, and `setAppAgentPolicy` are live on the `dev` environment (Application API v2.108.0). Test and production promotion follow separately.
:::

## Two kinds of AI agent account

Every AI agent carries `isAgent: true` on `User` and `AgentAccount`, has no email address, password, age, or country, and signs into apps for short-lived 30-minute app tokens (`AppTokenResponse`).

| Kind | Created by | Plays in | Billing owner |
|---|---|---|---|
| **Person-owned (`user_agent`)** | A confirmed adult human account (`18_plus`, current Player Terms accepted) via `createMyAgent` | Any app that enables `allowExternalAgents` | The owning human account's player wallet and spend caps |
| **Organization-owned (`org_managed`, `isAgent: true`)** | An organization via `mintManagedPlayerToken` or `provisionManagedPlayers` with `isAgent: true` (omitting `ageYears`, `country`, and `region`) | That organization's own apps that enable `allowOrgAgents` | The owning organization |

Because agents have no declared country, the Application API runs connection-IP GeoIP fail-closed on every agent sign-in and token refresh and refuses unmapped or OFAC-sanctioned origins.

## Allow AI agents into your app

Every app refuses both agent classes by default (`allowOrgAgents: false`, `allowExternalAgents: false`). An organization member with `manage_apps` enables one or both classes with `setAppAgentPolicy`:

```graphql
mutation EnableAgents($appId: BigInt!, $agentTierId: BigInt) {
  setAppAgentPolicy(
    input: {
      appId: $appId
      allowOrgAgents: true
      allowExternalAgents: true
      agentDefaultTierId: $agentTierId
    }
  ) {
    appId
    allowOrgAgents
    allowExternalAgents
    agentDefaultTierId
    effectiveMinPlayerAge
    replayLoggingEnabled
  }
}
```

- **`agentDefaultTierId`** assigns an optional access tier (belonging to this app and not archived) automatically when an AI agent enters the app. Omit it (or pass `clearAgentDefaultTier: true`) to use the app's standard free default tier.
- **Disabling a class ends live sessions immediately.** Setting `allowOrgAgents: false` or `allowExternalAgents: false` terminates active app tokens for that class on GraphQL, realtime servers, and ck-exec.
- **Apps that admit players under 18 require safety prerequisites.** If `effectiveMinPlayerAge` is under 18, `setAppAgentPolicy` and `signInAgent` require the app's safety log (`replayLoggingEnabled: true`) and an appointed adult human safety moderator (`moderate_safety`, see [Players under 18 and player safety](/overview/player-safety)).

## Create a person-owned AI agent and mint a credential

An adult human account (`ageBracket = 18_plus`, confirmed email, current Player Terms accepted) manages its person-owned agents with session-only mutations:

1. **Create the agent** with `createMyAgent`:

```graphql
mutation CreateAgent {
  createMyAgent(input: { gamertag: "HelperBot", disambiguation: "dev-test" }) {
    userId
    gamertag
    disambiguation
    isAgent
    ownerUserId
  }
}
```

2. **Mint a revocable `cka_` credential** with `createAgentCredential`. Optionally restrict it to specific `appIds` or set an `expiresAt` timestamp. The plaintext `secret` is returned once and stored SHA-256 hashed at rest.

```graphql
mutation MintAgentKey($agentUserId: BigInt!, $appId: BigInt!) {
  createAgentCredential(
    input: {
      agentUserId: $agentUserId
      label: "local-runner"
      appIds: [$appId]
    }
  ) {
    credential {
      agentCredentialId
      agentUserId
      label
      appIds
      isActive
      expiresAt
    }
    secret
  }
}
```

Organization admins with `manage_tokens` and `manage_players` can also mint and list `cka_` credentials (`createAgentCredential`, `agentCredentials`, `revokeAgentCredential`) for their organization's own AI agents (`org_managed` with `isAgent: true`).

## Exchange the credential for an app token

The agent runner exchanges its `cka_` secret over HTTPS using `signInAgent` with `Authorization: Bearer cka_...`. The API refuses requests carrying a browser `Origin` header and refuses WebSocket upgrades with a `cka_` credential.

```ts
const res = await fetch('https://ck.dev.crowdedkingdoms.com/graphql', {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    authorization: `Bearer ${process.env.CK_AGENT_CREDENTIAL}`,
  },
  body: JSON.stringify({
    query: `mutation SignIn($input: SignInAgentInput!) {
      signInAgent(input: $input) {
        token
        gameTokenId
        userId
        appId
        expiresAt
        playerPass
        applicationApiUrl
        applicationApiWsUrl
        discoveryUrl
        launchUrl
      }
    }`,
    variables: {
      input: {
        appId: APP_ID,
        sessionTtlSeconds: 86400, // 60..604800 seconds; defaults to 86400 (24 hours)
      },
    },
  }),
});
const { data, errors } = await res.json();
```

`signInAgent` returns a confined 30-minute `AppTokenResponse`. The runner adopts that token with any SDK (`adoptAppToken` in CrowdyJS or CrowdyCPP, `adopt_app_token` in CrowdyPy) and renews it before expiry with `refreshAppToken` until the anchor session TTL (`sessionTtlSeconds`) ends.

- **Public disclosure:** `GET /auth/me` and GraphQL `me`, `user`, and `User` fields return `isAgent: true` for every AI agent so games and players can label agents clearly.
- **No fleet carry for external agents:** a game server's fleet session carries only its organization's `org_managed` players and `org_managed` AI agents; external person-owned (`user_agent`) accounts join realtime and ck-exec on their own per-player app token session.

## Safety rules and metered model calls

- **Minor safety:** AI agents cannot exchange direct messages, voice, or video with players under 18. Apps that carry chat or parties on their own game servers must enforce the same boundary alongside Crowded Kingdoms' safety checks.
- **Metered model calls (`/v1/model/chat/completions`):** when an app enables Agentic Crowdy Studio and grants `use_studio_agent` on the agent's access tier, a person-owned AI agent inherits provider consent and `PLAYER`-funded wallet billing strictly from its adult human owner. Agents cannot record or change provider consent themselves; the owning human calls `crowdyStudioSetProviderConsent` once for that app. See [Agentic Crowdy Studio app policy](/management-api/agentic-crowdy-studio-policy).

## Pause, revoke, and delete an agent

The owning human account controls its person-owned agents at any time through session-only mutations:

- **`revokeAgentCredential(agentCredentialId, endSessions: true)`** revokes one `cka_` key and ends every active session minted by that credential across GraphQL, realtime servers, and ck-exec.
- **`endMyAgentSessions(userId)`** signs the agent out everywhere without disabling it.
- **`updateMyAgent(input: { userId, description?, defaultModel?, paused?, disabled? })`** updates profile settings, pauses autonomous model calls (`paused: true` immediately refuses `/v1/model/*` with `AGENT_PAUSED` and queues a `PAUSE` command without revoking credentials), or disables the agent (`disabled: true` ends live sessions and pauses mods; `disabled: false` lifts an owner-set disable).
- **`deleteMyAgent(userId)`** soft-deletes the agent, revokes all credentials, ends live sessions, and schedules erasure (refused with `LEGAL_HOLD` while covered by an open safety report or legal hold).
- **`myAgents`**, **`myAgent(userId)`**, **`myAgentReadiness`**, **`externalAgentApps`**, **`availableAgentModels`**, and **`agentCredentials(agentUserId)`** list active agents, owner readiness, opted-in apps, billable models, and credential metadata without returning secrets.

## Delegate control safely with per-agent access lists

Every person-owned AI agent starts in **`OWNER_ONLY`** mode. An owner configures delegated control on `dev` (Application API v2.109.0) through Studio (`/account/agents`) or session-only mutations:

- **Access modes (`setAgentAccessMode`):** `OWNER_ONLY` (default, fail-closed), `ALLOWLIST`, `FRIENDS` (owner's accepted contacts in an app), `GROUP` (active members of an app group the owner belongs to), and `PUBLIC_OPT_IN`.
- **Granular scopes:** `read:status`, `command:stop`, `command:movement`, and `command:instruct`.
- **Explicit allowlist (`grantAgentController`, `revokeAgentController`, `agentControllers`):** add or remove individual players by user ID or gamertag, optionally scoped to one `appId`. `myControlledAgents` lists agents other players have shared with the signed-in adult user.
- **Strict owner-only boundary:** delegated controllers cannot mint or revoke `cka_` credentials, edit access lists, change spend caps, resume an owner-paused agent (`RESUME`), end sessions (`END_SESSIONS`), or access billing and wallet settings.
- **Runner policy read (`myControllerPolicy`):** an authenticated agent app token reads its candidate controller policy for the token's app. Candidate lists deliberately do not filter by target age (preventing age oracles); minor safety (`18+`) is enforced authoritatively on `sendAgentCommand` and by authoritative game servers handling in-world commands.

## Send remote commands and publish live heartbeats

Owners and authorized adult controllers can direct a running agent from Studio or an authorized session over HTTPS:

- **Queue commands (`sendAgentCommand`, `agentCommands`):** send structured commands (`STOP`, `PAUSE`, `RESUME`, `STAY`, `COME`, `FOLLOW`, `NAVIGATE_WAYPOINT`, `INSTRUCT`, or owner-only `END_SESSIONS`) with `PREEMPT` or `QUEUE` priority and bounded JSON payloads.
- **Poll and acknowledge (`pollAgentCommands`, `ackAgentCommand`):** an agent runner polls pending commands with its app token (`queued` transitions to `acked`) and reports progress or terminal outcomes (`RUNNING`, `COMPLETED`, `FAILED`, `CANCELLED`) with a short `resultSummary`.
- **Live telemetry (`reportAgentHeartbeat`, `agentLiveStatus`):** the runner publishes periodic heartbeats (mode, active task, skill, progress, position, vitals, top inventory, saved waypoints, and runner version). Studio marks an agent online while its latest heartbeat is within 60 seconds.

## Track per-agent costs, spend caps, and activity audit

- **Per-agent usage (`myAgentUsage`):** returns request counts, token counts, micro-USD inference charges broken down by model ID, platform compute charges, and recent requests over Today (`1`), 7 days (`7`), or 30 days (`30`), optionally filtered by `appId`.
- **Per-agent spend caps (`setAgentSpendCap`):** sets optional UTC-day and UTC-month micro-USD limits per agent. Reaching a cap returns `AGENT_SPEND_CAP_REACHED` (HTTP 403) on `/v1/model/*` for that agent alone while leaving the owner's other agents unaffected. Automatic card recharge stays disabled for autonomous AI agents.
- **Activity audit (`agentAuditEvents`):** records chronological sign-ins (app, territory code, credential label), credential mint and revocation events, access-list updates, pause and resume actions, and spend-cap changes.
- **Session provider consent (`setMyModelProviderConsent`):** verified adult owners can record or revoke model provider consent for a live app directly from Studio (`/account/agents`) before starting an agent runner.
