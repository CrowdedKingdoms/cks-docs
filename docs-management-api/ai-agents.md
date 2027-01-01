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
- **`updateMyAgent(input: { userId, disabled: true })`** disables the agent, ends live sessions, and pauses its mods; setting `disabled: false` lifts an owner-set disable (a platform block remains an operator action).
- **`deleteMyAgent(userId)`** soft-deletes the agent, revokes all credentials, ends live sessions, and schedules erasure (refused with `LEGAL_HOLD` while covered by an open safety report or legal hold).
- **`myAgents`**, **`myAgent(userId)`**, and **`agentCredentials(agentUserId)`** list active agents and credential metadata without returning secrets.
