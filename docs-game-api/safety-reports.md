---
sidebar_position: 14.6
title: Safety reports and moderation
---

# Safety reports and moderation

A player reports another player of the same app from your game, or your app's code files the
report for them. Moderators in your organization review it with what the app's
[safety log](/replication-api/input-logging#the-safety-log) recorded of both players around the
moment, and resolve it, or record that it was reported to NCMEC's CyberTipline. Each report's
evidence is preserved, so it outlasts the log's 7 days and the reported player deleting their
account.

:::info[What is switched on]

- **Live** (Application API v2.60.0): filing (`fileSafetyReport`, and the hub node call `safety.report`),
  moderators (`moderate_safety`), reviewing, resolving, and escalating, the preserved evidence, and
  the legal hold on a reported account that is deleted.
- **Live** (Application API v2.61.0): an app that admits players under 18 needs an appointed moderator,
  or its players under 18 are refused `SAFETY_MODERATOR_REQUIRED` and Studio warns its
  developers. Crowded Kingdoms receives every report with the reason `CHILD_SAFETY`, across all
  games; reports with other reasons stay with each game's moderators.
- **Moderator roles and fast banning**: separate player-banning permission (`moderate_players`),
  single-app moderator role assignments (`setAppMemberRoles` and `appMemberRoles`, which also count
  toward `App.hasSafetyModerator`), `unrevokeAppAccess`, optional `reason` and `reportId` on ban
  mutations, public player lookup (`appPlayerModerationLookup`), and the per-app moderation audit
  trail (`appModerationActions`), paired with inline quick-ban controls in Studio.

:::

## Filing a report

With the reporting player's app-scoped token, sent to the app's datacenter:

```graphql
mutation Report($input: FileSafetyReportInput!) {
  fileSafetyReport(input: $input) { reportId filedAt }
}
# variables: { "input": { "appId": "42", "reportedUserId": "778",
#   "reportedActorUuid": "0123456789abcdef0123456789abcdef", "reason": "HARASSMENT",
#   "details": "Kept following me and spamming chat.", "occurredAt": "2026-10-30T18:04:00Z" } }
```

| Field | What |
|---|---|
| `reportedUserId` | the player reported, one of the app's players |
| `reportedActorUuid` | optional: their actor, the 32-character id in hex as the SDKs make it (a dashed uuid is accepted too) |
| `reason` | `CHILD_SAFETY`, `HARASSMENT`, `SEXUAL_CONTENT`, `HATE`, `SELF_HARM`, `CHEATING` or `OTHER` |
| `details` | optional: the reporter's words, at most 1,000 characters |
| `occurredAt` | when it happened, within the past year |

- The reported player is not told.
- Refusals: `NOT_FOUND` for a player the app does not know; `BAD_USER_INPUT` for a report about
  oneself, an unknown reason, details over 1,000 characters, an `occurredAt` outside the past year
  or an actor id that is not hex; `RATE_LIMITED` after 20 reports in an hour by one player in one
  app.
- Your app's code on ck-exec files one with the node call
  [`safety.report`](/exec/players-and-safety#reports), for example from an in-game report command.

## What a report preserves

Filing a report links both players' recorded sessions from 15 minutes before `occurredAt` to the
filing (at most 100), and copies into a secure store:

- the recorded inputs of those sessions, from the app's safety log;
- both players' account records;
- the reported player's last known network address (a Crowded Kingdoms account's; a managed
  player has none);
- what your app's hubs hold about each player ([their export](/exec/players-and-safety#export)).

The copy is kept while the report is open, deleted when it is resolved, and kept for a year from the
CyberTipline submission when it is escalated. An app whose safety log is off records no inputs, so
its reports preserve everything above but them.

## Moderators

Two organization permissions divide moderation work so moderators receive only the access
they need:

| Permission | What it allows |
|---|---|
| `moderate_safety` | List, resolve, and escalate safety reports, read only the recorded sessions a report covers (every read is audited), and inspect player moderation lookup and history read-only. |
| `moderate_players` | Suspend, unsuspend, revoke, and restore (`unrevokeAppAccess`) a player's access to an app, search players on the app (`appPlayerModerationLookup`), and read moderation history (`appModerationActions`), without managing access-tier pricing (`manage_access_tiers`) or organization-wide player accounts (`manage_players`). |

Organization admins hold both permissions. To grant them to other members, create a custom role
with `createOrgRole` (or click **Moderator preset** in Studio under **Team & Access**):

```graphql
mutation CreateModeratorRole($orgId: BigInt!) {
  createOrgRole(input: {
    orgId: $orgId
    roleName: "Moderator"
    permissions: ["moderate_safety", "moderate_players"]
  }) {
    orgRoleId
  }
}
```

You can assign a custom moderator role at either of two scopes (both require `manage_members`):

- **Organization-wide:** call `updateOrgMemberRoles(orgId, userId, roleIds)` so the role applies to
  every app in the organization.
- **Single app:** call `setAppMemberRoles(appId, userId, roleIds)` to scope the role to one app
  alone, and list current assignments with `appMemberRoles(appId)`. Every role passed to
  `setAppMemberRoles` must belong to the app's organization, be non-system (`isSystem: false`), and
  grant only `moderate_safety` and `moderate_players`. The API refuses any other role with
  `BAD_USER_INPUT`, and refuses editing a role that already holds app-scoped assignments to add
  another permission. Passing an empty `roleIds` array clears the
  member's app-scoped roles on that app. Removing a member from the organization or deleting a role
  automatically removes its app-scoped assignments.

```graphql
mutation AssignAppModerator($appId: BigInt!, $userId: BigInt!, $roleId: BigInt!) {
  setAppMemberRoles(appId: $appId, userId: $userId, roleIds: [$roleId]) {
    appId
    userId
    roles { orgRoleId roleName permissions }
  }
}

query ListAppModerators($appId: BigInt!) {
  appMemberRoles(appId: $appId) {
    userId
    gamertag
    disambiguation
    roles { orgRoleId roleName permissions }
  }
}
```

`myOrganizations` returns each membership's `appPermissions` (`{ appId, permissions, roles }`)
alongside organization-wide `permissions`, so clients and Studio know which apps a member moderates
on load.

**An app that admits players under 18 needs an appointed moderator** (Application API v2.61.0): an
active member of its organization holding a custom role that grants `moderate_safety` itself,
assigned either organization-wide or specifically on that app via `setAppMemberRoles`. The admin
role alone does not count, although admins can still review and decide reports; an admin who should
serve as the appointed moderator takes such a role too. The member's account must not be deleted,
blocked, banned from the organization, or a minor's. Without one, a player under 18 is refused a
token in the app with `SAFETY_MODERATOR_REQUIRED`, which names no age; adults are not affected.
`App.hasSafetyModerator` answers the same check for the organization's members, and Studio warns
when it is false.

In Studio, create custom roles under **Team & Access** (the **Moderator preset** button fills
`moderate_safety` and `moderate_players` in one click). Assign roles organization-wide under **Team
& Access**, or for a single app under **App > Settings > App moderators**. Members holding
`moderate_safety`, `moderate_players`, or `manage_access_tiers` on an app see its **Safety &
Moderation** tab (labeled **Safety reports** for safety-only holders and **Moderation** for
player-moderation-only holders).

## Reviewing

With the moderator's identity session token, sent to the app's datacenter:

```graphql
query Open($appId: BigInt!) {
  safetyReports(appId: $appId, status: OPEN, first: 50) {
    reportId reason details occurredAt filedAt
    reporterUserId reportedUserId reportedActorUuid
    sessions
    capture { status objects expected retainUntil }
  }
}
```

- Newest first, with open `CHILD_SAFETY` reports ahead of the rest. `status` is optional; `first`
  is at most 200.
- `sessions` are the recorded sessions the report covers. Read one with
  [`inputLogMessages`](/replication-api/input-logging#read-it)`(appId, gameTokenId)` and an
  app-scoped token for the app (a moderator may mint one for the app, as an app admin may), while
  the report is open or escalated. On an app that admits players under 18 those are the only other
  players' sessions anyone reads, and `inputLogSessions` lists them for a moderator
  ([who reads the safety log](/replication-api/input-logging#the-safety-log)).
- `capture.status` says where the preserved copy stands: `PENDING` (nothing copied yet; it is
  retried every minute), `PARTIAL`, `COMPLETE`, or `DISCARDED` (resolved, and deleted).

## Deciding

```graphql
mutation Resolve($appId: BigInt!, $reportId: BigInt!) {
  resolveSafetyReport(appId: $appId, reportId: $reportId,
    outcome: "Warned the player; muted for 24 hours.") { status resolvedAt }
}

mutation Escalate($appId: BigInt!, $reportId: BigInt!) {
  escalateSafetyReport(appId: $appId, reportId: $reportId, ncmecReportId: "123456789") {
    status ncmecSubmittedAt capture { retainUntil }
  }
}
```

- **Resolve** closes an open report with what was decided and done (at most 1,000 characters). Its
  preserved copy is deleted, and a legal hold the reported account got when it was deleted is
  released, so that deletion goes ahead. Resolving it again changes nothing; an escalated report
  cannot be resolved (`BAD_REQUEST`).
- **Escalate** records that the report was submitted to NCMEC's CyberTipline, under the id NCMEC
  gave the submission. The preserved copy is kept for a year from now, and nobody can delete it
  sooner; so is the reported account's legal hold. Escalating again under the same id changes
  nothing, under another id is `CONFLICT`, and a resolved report cannot be escalated
  (`BAD_REQUEST`).
- **Act on the player** with the app's own tools: [suspend, revoke, or restore](/management-api/game-setup#revoking-suspending-and-banning)
  their access, or take away a permission key.

### Fast banning, player lookup, and moderation history

Moderators holding `moderate_players` (or `manage_access_tiers`) can suspend, unsuspend, revoke, or
restore a player's access to an app with an optional `reason` (up to 500 characters) and an optional
`idempotencyKey` for safe retries (replaying with identical arguments returns the first result;
reusing a key with different arguments returns `IDEMPOTENCY_CONFLICT`; keys expire after 24 hours).
`suspendAppAccess` and `revokeAppAccess` also accept an optional `reportId` linking the action to a
safety report on the same app that involves the moderated player (as either the reported player or
the reporter). Every action that changes access state records an entry in the app's moderation
history. Suspending or revoking access deletes the player's gameplay tokens for the app and closes
their active realtime and ck-exec sessions immediately:

```graphql
mutation SuspendReportedPlayer($appId: BigInt!, $userId: BigInt!, $until: DateTime!, $reportId: BigInt!) {
  suspendAppAccess(
    appId: $appId
    userId: $userId
    until: $until
    reason: "Repeated harassment in voice chat"
    reportId: $reportId
  ) {
    status
    suspendedUntil
  }
}

mutation RestoreRevokedPlayer($appId: BigInt!, $userId: BigInt!) {
  unrevokeAppAccess(appId: $appId, userId: $userId, reason: "Appeal approved") {
    status
    updatedAt
  }
}
```

`unrevokeAppAccess` sets a revoked player's `status` back to `active` without altering their
`tierId`, `expiresAt`, `subscriptionId`, or `suspendedUntil`, so moderators can undo a ban without
holding `manage_access_tiers` or granting paid tiers. `unrevokeAppAccess` returns the existing
record unchanged (without updating `updatedAt` or writing an audit entry) if the player's access is
not `revoked`, and `unsuspendAppAccess` does the same if the player is not currently suspended or
the suspension has already lapsed.

Two read queries (available to holders of `moderate_players`, `moderate_safety`, or
`manage_access_tiers`) support lookup and auditing without exposing private player fields such as
email addresses:

```graphql
query LookupPlayers($appId: BigInt!, $query: String, $status: String) {
  appPlayerModerationLookup(appId: $appId, query: $query, status: $status, first: 50) {
    edges {
      node {
        userId gamertag disambiguation status suspendedUntil tierName updatedAt
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}

query ModerationHistory($appId: BigInt!, $userId: BigInt) {
  appModerationActions(appId: $appId, userId: $userId, first: 50) {
    edges {
      node {
        actionId userId action actorUserId actorKind reason untilAt reportId createdAt
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}
```

- `appPlayerModerationLookup` searches players who hold an access record on the app by exact
  numeric `userId` (ordered first when `query` is numeric) or case-insensitive `gamertag` prefix,
  with an optional `status` filter (`active`, `suspended`, or `revoked`).
- `appModerationActions` lists `suspend`, `unsuspend`, `revoke`, and `unrevoke` entries newest
  first (including actions triggered by `exec_hub` or `system`), optionally filtered to one
  `userId`.
- **Guardrails:** on all four mutations (`suspendAppAccess`, `unsuspendAppAccess`,
  `revokeAppAccess`, and `unrevokeAppAccess`), modifying your own access fails with
  `BAD_USER_INPUT`, and modifying access for an organization admin fails with `FORBIDDEN` unless
  the caller is a platform super admin. A target with no access record on the app returns
  `NOT_FOUND`.
- **In Studio:** opening a report in **Safety reports** shows inline **Quick ban or suspend
  player** controls (1 hour, 24 hours, 7 days, 30 days, a custom end date up to 365 days, permanent
  revoke, lift suspension, and restore access) that automatically attach `reportId`. Below it in
  the same tab, **Player moderation** provides instant `userId` and gamertag search, inline ban and
  restore controls, and the app's recent moderation history.

**Child safety.** Crowded Kingdoms receives every report filed with the reason `CHILD_SAFETY`, in
any game, as soon as it is filed (Application API v2.61.0); your moderators still review and decide it.
Crowded Kingdoms reports apparent child sexual exploitation to NCMEC and keeps what the law
requires for that report; its [Safety](https://crowdedkingdoms.com/safety.html) page tells players
and parents where to go, `abuse@crowdedkingdoms.com` included.

## When a reported player deletes their account

Deleting an account that an open or escalated report is about first puts it under a legal hold,
one per report. A player's own deletion still closes the account, but its content and identity are
kept until the report is resolved, or for a year from the submission when it is escalated. An
organization's `deleteManagedPlayer` is refused `LEGAL_HOLD`: disable the player instead. A report
filed about an account already deleted holds it at once.

## What your game shows

- **A report option** wherever players meet, beside [block](communication#blocks), that asks the
  reason and, optionally, what happened. Fill in `occurredAt` and the actor yourself where you
  know them.
- **A confirmation** that the report was received (`filedAt`), and no outcome: the reporter is not
  told what a moderator decides.
- **The [Safety](https://crowdedkingdoms.com/safety.html) page**, for what a game cannot handle: a
  child in danger, or an intimate image shared without consent.

## In the SDKs

- **Filing**, with the player's app token: CrowdyJS 18.25.0
  `client.safety.fileReport({ appId, reportedUserId, reason, details, occurredAt })`, CrowdyCPP
  0.76.0 `client.safety().fileReport(…)`, CrowdyPy 0.24.0 `client.safety.file_report(…)`.
- **Moderating**, with the moderator's identity session: CrowdyJS `client.moderation.reports(appId,
  { status })`, `resolveReport(appId, reportId, outcome)` and `escalateReport(appId, reportId,
  ncmecReportId)`; CrowdyCPP `client.moderation()` (also `admin().moderation()`), the same names;
  CrowdyPy `client.moderation.reports`, `resolve_report` and `escalate_report`.
- **The moderator requirement:** `App.hasSafetyModerator` is on the SDKs' app reads (CrowdyJS
  `apps.app(appId)`, CrowdyCPP `admin().apps().get()`, CrowdyPy `apps.app()`), and the refusal
  reads with `safetyModeratorRequiredOf` (`safety_moderator_required_of`).

## Errors

| Code | When |
|---|---|
| `NOT_FOUND` | The reported player is not one of the app's players, or a target player has no access record on the app. |
| `BAD_USER_INPUT` | A report about oneself, an unknown reason, details over 1,000 characters, `occurredAt` outside the past year, an actor id that is not hex, modifying your own app access, a `reportId` that does not belong to the same app or does not involve the moderated player, or assigning a non-app-scopable role via `setAppMemberRoles`. |
| `RATE_LIMITED` | More than 20 reports in an hour from one player in one app. |
| `FORBIDDEN` | Calling safety-report operations without `moderate_safety`, calling ban or restore mutations without `moderate_players` or `manage_access_tiers`, or trying to modify access for an organization admin unless the caller is a platform super admin. |
| `BAD_REQUEST` | Resolving an escalated report, or escalating a resolved one. |
| `CONFLICT` | Escalating a report again under a different CyberTipline id. |
| `IDEMPOTENCY_CONFLICT` | Reusing an `idempotencyKey` with different arguments on a moderation mutation within 24 hours. |
| `LEGAL_HOLD` | `deleteManagedPlayer` for a player an open or escalated report is about. |
| `SAFETY_MODERATOR_REQUIRED` | A player under 18 asked for a token in an app whose organization has no appointed moderator. |

All codes are on [Error codes](/overview/error-codes).
