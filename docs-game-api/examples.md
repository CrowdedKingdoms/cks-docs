---
sidebar_position: 6
title: Example operations
---

# Example operations

Copy-paste examples for the most common Application API flows, each with variables and a
representative response. Field shapes are authoritative in the
[GraphQL reference](/application-api/reference/graphql-overview) and the
[Application API SDL](pathname:///schema/application-api.graphql). For the higher-level browser path see
[GraphQL UDP-proxy API](/application-api/graphql-udp-proxy-api); for the agent overview see
[For AI agents](/overview/for-ai-agents).

The Studio agent is not a GraphQL operation at all: it runs in the player's
browser and spends tokens through the REST `POST /v1/model/chat/completions`
endpoint with the player's app token. Browser games mount it with CrowdyJS's
`dsh` option rather than exposing GraphQL to a model. See
[Agentic Crowdy Studio and the model endpoint](agentic-crowdy-studio).

> Responses below are representative. The Application API accepts an **app-scoped token**
> (mint one for the app with `mintAppToken` from your identity session token — see
> **[Authentication](/application-api/authentication)**), not the session token `login`
> returns. Send it as `Authorization: Bearer <token>` on HTTP requests, and in the
> `graphql-transport-ws` `connection_init` payload for the subscription.

## 1. Per-app bootstrap

```graphql
query Bootstrap($appId: BigInt!) {
  gameClientBootstrap(appId: $appId) {
    appId
    realtimeProtocol
    subscriptionName
    maxReplicationDistance
    maxDecayRate
    sequenceNumberModulo
    udpProxyConnectionStatus { connected }
    versionInfo { minimumClientVersion }
  }
}
```

```json
{ "appId": "1" }
```

```json
{
  "data": {
    "gameClientBootstrap": {
      "appId": "1",
      "realtimeProtocol": "graphql-transport-ws",
      "subscriptionName": "udpNotifications",
      "maxReplicationDistance": 8,
      "maxDecayRate": 5,
      "sequenceNumberModulo": 256,
      "udpProxyConnectionStatus": { "connected": false },
      "versionInfo": { "minimumClientVersion": "1.0.0" }
    }
  }
}
```

## 2. Open the proxy and subscribe

`connectUdpProxy` is idempotent and takes no arguments. Subscribe with the same `appId`
you bootstrapped.

```graphql
mutation Connect { connectUdpProxy }

subscription Realtime {
  udpNotifications {
    __typename
    ... on ActorUpdateNotification {
      appId chunkX chunkY chunkZ uuid state distance decayRate sequenceNumber epochMillis
    }
    ... on GenericErrorResponse { sequenceNumber errorCode }
    ... on RealtimeConnectionEvent { status code message retryable }
  }
}
```

A nearby actor update arrives as:

```json
{
  "data": {
    "udpNotifications": {
      "__typename": "ActorUpdateNotification",
      "appId": "1",
      "chunkX": "0", "chunkY": "0", "chunkZ": "0",
      "uuid": "0123456789abcdef0123456789abcdef",
      "state": "AQID",
      "distance": 8, "decayRate": 1,
      "sequenceNumber": 7,
      "epochMillis": "1765600000000"
    }
  }
}
```

## 3. Send a spatial update

```graphql
mutation SendActorUpdate($input: ActorUpdateRequestInput!) {
  sendActorUpdate(input: $input)
}
```

```json
{
  "input": {
    "appId": "1",
    "chunk": { "x": "0", "y": "0", "z": "0" },
    "uuid": "0123456789abcdef0123456789abcdef",
    "state": "AQID",
    "distance": 8,
    "decayRate": 1,
    "sequenceNumber": 7
  }
}
```

```json
{ "data": { "sendActorUpdate": true } }
```

`true` means the datagram was accepted for sending — **not** that the world applied it.
The applied result fans out to nearby clients on `udpNotifications`; a failure arrives as
a `GenericErrorResponse` with the same `sequenceNumber` (here `7`). See
[Error codes](/overview/error-codes). `state` is base64-encoded app-defined bytes.

## 4. Read world data

`getChunksByDistance` loads chunks around a center within a chunk radius (`maxDistance`
1–8, Chebyshev), or in a box between two corner chunks (`lowChunk`, `highChunk`, inclusive,
at most 4,913 chunks; Application API v2.67.0):

```graphql
query Chunks($input: GetChunksByDistanceInput!) {
  getChunksByDistance(input: $input) {
    chunks {
      coordinates { x y z }
      updatedAt
      voxelsUpdatedAt
      voxels
      voxelStates { voxelCoord { x y z } voxelType state updatedAt }
    }
    limit
    skip
  }
}
```

```json
{
  "input": {
    "appId": "1",
    "centerCoordinate": { "x": "0", "y": "0", "z": "0" },
    "maxDistance": 2,
    "limit": 100,
    "skip": 0
  }
}
```

Pages are stable: a cube's chunks come back nearest the center first and a box's in coordinate
order, ties broken by coordinates, and the response echoes the `limit` and
`skip` it applied (`limit` defaults to 1,000), so read the next page with `skip + limit` until a
page comes back shorter than `limit`. When a player steps one chunk along an axis, read only
the slab the step uncovers as a box: at range 8 that is 289 chunks, not 4,913. Add `since` to
read only chunks written since then (their grid, state or LODs; a single voxel edit does not move
a chunk's `updatedAt`), and read the voxel edits since then with `listVoxelUpdatesByDistance`,
which takes the same cube or box and `since`. It also returns the edits recorded for a chunk the
server never stored as a grid, which neither chunk read returns: a player's edit in a fresh chunk
is recorded, and needs no whole-chunk write to survive a reload. `listVoxels` pages one chunk's
edits by position (`limit` up to 65,536, `skip`). The edit log keeps one row per voxel position,
its latest write, so a chunk's answer is bounded by the positions ever edited in it, not by its
history.

**A whole-chunk write wins** (Application API v2.70.0). `updateChunk`, and a mod's `world.set_chunk`,
replace the chunk as a whole: every voxel edit recorded for it at or before the write is
superseded and removed, so the chunk reads back exactly as written. `voxelsUpdatedAt` says when
that was. A chunk-state or LOD write moves only `updatedAt` (which `since` reads), not
`voxelsUpdatedAt`. A chunk not written whole since v2.70.0 has a null `voxelsUpdatedAt`, and an
edit recorded at any time still shows over its grid there, as before. Because a whole-chunk
write overwrites, a client that saves a grid it read earlier erases the edits other players made
since that read: read the chunk again, or merge, before writing it back.

**Keep a region current by passing `completeThrough` as the next `since`** (Application
API v2.97.0, on every environment since December 6, 2026). Read the region once without
`since`. Each answer of `listVoxelUpdatesByDistance`
carries `completeThrough`, the time up to which the read is complete. Pass it as `since` on
the next read, and add no margin of your own.

```graphql
query Edits($input: ListVoxelUpdatesByDistanceInput!) {
  listVoxelUpdatesByDistance(input: $input) {
    completeThrough
    limit
    skip
    chunks {
      coordinates { x y z }
      voxels { location { x y z } voxelType state createdAt }
    }
  }
}
```

- **What `completeThrough` promises.** Every edit of the region whose `createdAt` is earlier
  was readable when the read began. It is in the answer or in the read's other pages,
  unless a whole-chunk write superseded it or `deleteVoxelUpdates` removed it.
- **Do not ask from the newest `createdAt` you have seen.** An edit's `createdAt` is taken before
  the edit becomes readable, so a read from that time can miss an edit dated a moment
  before it and stored a moment after.
- **The next read repeats a few edits.** It returns again the edits dated at or after
  `completeThrough`, which you already hold. It moves on while nobody edits, so a read of an
  unchanged region returns nothing.
- **Pages share the first page's value.** Send every page of one read with the same `since`,
  and keep the first page's `completeThrough`.
- **How far behind it is.** `completeThrough` is the platform's clock when the read began,
  less the time an edit may take to become readable after its `createdAt`. That is 6 seconds
  on every environment since December 6, 2026, where every realtime server runs v0.52.0. It
  was 30 seconds before, and it can change: use the value the answer carries and build no
  number into your reader. Until v2.97.0 a reader had to choose that margin itself.

**A write of a recorded edit commits within 5 seconds of its `createdAt`, or it is refused**
(Application API v2.97.0). The rule covers every write the Application API makes:
`updateVoxel`, `updateChunk`, a hub's `world.set_voxels` and `world.set_chunk`, and
`rollbackVoxelUpdates`. A write that cannot be recorded in time is answered `PLATFORM_BUSY`
and writes nothing: send it again. A hub's write fails `Unavailable`, because the hub's node
API answers HTTP 503
([world and platform data](/exec/world-and-platform-data#errors-and-limits)). A rollback
that runs for longer than a few seconds gives its rows the time it finishes. One too large
for that is refused `PLATFORM_BUSY` and changes nothing: roll back a shorter window.

**An edit a player makes over a realtime connection is held to the same 5 seconds** (realtime
servers v0.52.0, on every environment since December 6, 2026). The realtime servers date an
edit when they accept it and store it afterwards. A stored edit is committed within 5 seconds
of the `createdAt` it carries. An edit whose write is delayed is stored under a later
`createdAt`, so a reader that keeps `completeThrough` reads it once. Its `createdAt` is then
later than the time its notification carried, by 30 seconds at most. Only an edit that could
not be written for 30 seconds is not stored, and the players in range still saw it.

**What a read with `since` shows, and what it cannot.** It shows a new edit, a position
edited again, and an edit reverted by `rollbackVoxelUpdates`, which carries the rollback's
time. It cannot show an edit that is no longer there: one a whole-chunk write replaced (the
chunk's `voxelsUpdatedAt` moves instead) or one `deleteVoxelUpdates` removed. A removal is
still not reported to a reader, so read the region again after a delete. Pages are cut over
the chunks that hold edits, so a chunk that loses its last edit while the pages are read
can move a later chunk past a page.

**Count and remove an app's recorded edits** (Application API v2.95.0). Both take an app
token of an account that holds `manage_apps` on the app.

- `voxelUpdateCount(input: { appId })` answers `edits` and `chunks` for the whole app. Add
  `lowChunk` and `highChunk` for a box of chunks, `from` and `to` for a time window, or
  both. From Application API v2.97.0 it also answers `newestCreatedAt`, the newest
  `createdAt` among the edits it counted, or null when none match.
- `deleteVoxelUpdates(input: { appId, ... })` removes the edits the same selection names,
  whoever made them. It is a dry run unless you pass `dryRun: false`, and with no box and
  no window it removes nothing unless you pass `everything: true`.
- One call removes edits for up to 15 seconds. When `complete` is false, send the same
  input again until it is true.
- A removed edit cannot be brought back. Where it was, the chunk reads as it did before
  the edit: its stored grid if it has one, otherwise whatever your game generates there.
  Stored chunk grids are not touched, and `voxelUpdateHistory` keeps every edit and
  records each removal.
- A read with `since` does not report a removal, so a game server reads its ground again
  after a delete.

Each voxel state's `updatedAt` (Application API v2.69.0) is when the server recorded that value: the
edit's time for a recorded edit, and for a state stored with the chunk, its `voxelsUpdatedAt`
(the chunk's last write when that is null). An edit's `createdAt` in
`listVoxelUpdatesByDistance` is the same time. A client that keeps a cache can merge by it: apply
a change only when it is at least as new as the value held, and treat a voxel with no entry as
written at `voxelsUpdatedAt`. Since replication server v0.46.0 a realtime edit is recorded with
the moment the replication server accepted it, so a voxel notification's `epochMillis` and the
recorded time of the same edit come from one clock (the notification's is a moment later). The
SDKs' chunk stores merge this way (CrowdyJS 18.31.0, CrowdyCPP 0.84.0, CrowdyPy 0.32.0; dated by
`voxelsUpdatedAt` since CrowdyJS 18.32.0, CrowdyCPP 0.85.0 and CrowdyPy 0.33.0).

End the session with `mutation { disconnectUdpProxy }` when leaving the world.
Unsubscribing alone stops delivery but does not close the server-side session.
