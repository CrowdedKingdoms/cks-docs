---
slug: connection-and-reconnect
sidebar_position: 1
title: Connection and Reconnect
description: How the realtime connection comes up, what it reports while it is up, how it reconnects on its own when it drops, why a connection was refused, when the server does not place the player where they stand, what happens when the app token expires or a player goes idle, the events a game reacts to, bundled sends, and the per-frame receive budget.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Connection and Reconnect

The realtime connection opens after sign-in, re-assigns itself a server when it loses one, and tells the game only when that fails. This page is what a game can read about the connection, what it should react to, and the two knobs that shape the traffic.

## When you need this

A connection indicator in the HUD, a "reconnecting" overlay, a decision about what to show while the world is not being updated. Everything else on the view plane depends on the connection and needs nothing from this page.

## The states

`UCrowdySDKSubsystem::GetUDPConnectionState()` (Blueprint: **Get UDP Connection State**) returns an `EUDPConnectionState`:

| State | Meaning |
|---|---|
| `Disconnected` | Not connected, and no reconnect in progress. |
| `Connecting` | The connection is being opened. |
| `Connected` | Up and carrying traffic. |
| `Reconnecting` | The connection lost its server and is assigning another. Reported, not acted on: it recovers on its own. |
| `GateKeep` (shown as Gate Kept) | The server is gatekeeping this client because the app is full. Nothing retries; the player has already been told. |
| `Inactive` | The server released the session because the player sent no gameplay input for the app's idle timeout. Nothing reconnects until the game calls **Request UDP Access**; see [When the player goes idle](#when-the-player-goes-idle). |

:::note[Poll it. No delegate is needed for a status indicator.]
`GetUDPConnectionState` is a pure node, safe to read every frame. Reserve the events below for the moments you must react to.
:::

The events on `UCrowdySDKSubsystem`, all Blueprint-assignable: **On UDP Connection Success** (`OnUDPConnectionSuccess`, an `FOnUDPConnectionSuccess`) whenever the connection comes up, including after a re-assignment, since that is a new session; **On UDP Timed Out** (`OnUDPTimedOut`, an `FOnUDPTimedOut`) when the transport gave up on a re-assignment, with the state at `Reconnecting`; **On UDP Session Inactive** (`OnUDPSessionInactive`, an `FOnUDPSessionInactive`) when the server released an idle player's session, with the state at `Inactive`; **On UDP Address Notify** (`OnUDPAddressNotify`, an `FOnUDPAddressNotify` with `bSuccess` and `GateKeep`) when the server answers the access request. `RequestUDPAccess()` asks for the connection; the [Quickstart](../quickstart.md) never calls it because the sign-in does. In C++, `UCrowdyUDPSubsystem` also carries `OnUDPInactive` (an `FUDPInactive`, not assignable from Blueprint) for the same release. Underneath sits `UCrowdyUDPSubsystem`, whose `GetConnectionState()` is the C++ read that needs no game thread and whose `GetUDPNetworkStats()` returns an `FUDPNetworkStatistics` (bytes and datagrams each way, messages per second, `Ping`, the client-notify counters and loss percentage); `ResetUDPNetworkStats()` zeroes it.

Coming up does more than flip the state: the same handler that broadcasts **On UDP Connection Success** joins the reliable-RPC channels, which is what makes the [session channel](./channels.md) "always joined".

:::note[Connected means the server is ready for your traffic, not only that the socket is open.]
After the server assigns this client, it needs a moment to install the session before it accepts spatial traffic. The SDK waits that out itself: the state stays `Connecting` until the assignment plus the readiness wait have elapsed, and only then does it turn `Connected` and broadcast **On UDP Connection Success**. You never time anything. What the SDK does not do is hold your sends for that moment: an actor update or a spatial event sent while the state is still `Connecting` goes out, or is dropped, and is never replayed once connected; the next replication interval is the recovery. So gate the thing that starts sending, the pawn's spawn or the entity component's activation, on this event or on `Get UDP Connection State` reading `Connected`, as the [Quickstart](../quickstart.md#1-make-your-player-a-crowdy-entity) does. A `Multicast` event is the one exception, queued until the channel bootstrap finishes (see the Gotchas).
:::

## When it drops

The low-level connection re-assigns a server on its own; the SDK only surfaces it as `Reconnecting`. A failed re-assignment is where the game hears about it: the SDK marks the state `Reconnecting`, broadcasts **On UDP Timed Out**, and asks for the connection again itself, at once, or after the wait the platform named when it refused (at most 30 seconds; see [Why a connection was refused](#why-a-connection-was-refused)). A handler that polls the state inside that event reads `Reconnecting`, never `Disconnected`. `Disconnected` is what you read only after that request fails too. If the failure was the app being full, the state is `GateKeep` instead and nothing retries. The timeout that starts a re-assignment is `UDPTimeoutSeconds` in the project settings, and the address family is `UDPProtocol` (`ECrowdyUDPProtocol`: `Auto` takes the IPv4 address, `IPv4` records that choice deliberately, `IPv6` takes the IPv6 address and does not fall back). Both are managed by Crowdy Studio and shown read-only in Project Settings; see [Config Sync](../studio/config-sync.md).

`StopNetworkOperations()` reports the session as disconnected for the UI to read; it does not close the socket or interrupt a recovery already under way, deliberately. `ToggleNetworkMessageProcessing()` discards received messages for development.

:::caution[StopNetworkOperations changes what the UI reads. It does not stop the connection.]
The connection belongs to the transport and recovers on its own. Asking the UI to show a disconnect must not be able to cancel that.
:::

## Reacting to a drop

There is no reconnect code to write. The SDK asks for the connection again itself, waiting first when the platform named a wait, and the game hears two events: **On UDP Timed Out** when a re-assignment failed and the SDK is opening the connection again, and **On UDP Connection Success** when it is back. Bind both once, in your Game Instance's `Init` after `Super::Init()` in C++ or from your Game Mode's Event BeginPlay in Blueprint, and do the visible thing in each.

:::note[Do not call RequestUDPAccess from the timeout handler.]
The SDK calls it itself once the event has been broadcast, at once or after the wait the platform named. A second request from the game is a second reconnect in flight for the same client.
:::

The lantern village dims every placed lantern while the connection is down and restores them when it is back: `WatchConnection`, called from `Init`, binds the two events to `HandleConnectionLost` and `HandleConnectionRestored`.

<Tabs groupId="lang">
<TabItem value="cpp" label="C++">

<CppSnippet id="conn-events" />

</TabItem>
<TabItem value="bp" label="Blueprint">

In the Game Mode Blueprint, from **Event BeginPlay**, a **Crowdy SDK Subsystem** getter feeds **Bind Event to On UDP Timed Out** and then **Bind Event to On UDP Connection Success**; the custom events `OnConnectionLost` and `OnConnectionRestored` are theirs. Dimming every lantern needs a loop, which is more than a six-node figure shows, so the graph binds the events and stops.

<Blueprint src="conn-events" title="Event BeginPlay, Crowdy SDK Subsystem, Bind Event to On UDP Timed Out, Bind Event to On UDP Connection Success, OnConnectionLost, OnConnectionRestored" />

</TabItem>
</Tabs>

## Why a connection was refused

Each failed connection attempt fires **On Connect Failed** on the Crowdy SDK Subsystem (`OnConnectFailed`, an `FOnConnectFailed`) with an `FCrowdyConnectFailure`, before the **On UDP Timed Out** or failed **On UDP Address Notify** that reports it. For a full app it fires after **On UDP Address Notify** with `GateKeep` true instead, and no **On UDP Timed Out** follows. **Get Last Connect Failure** (`GetLastConnectFailure()`, pure) returns the same struct until a connection succeeds, so a handler of **On UDP Timed Out** can read it too.

| Field | Meaning |
|---|---|
| **Code** | The platform's refusal code, such as `PLATFORM_BUSY`; empty when the failure carried none. |
| **Message** | Why, on one line: the platform's words when it refused the connection, the SDK's own when the attempt failed before reaching it (no game session, settings it could not read). Empty when no attempt has failed since the last success. |
| **Retry After Ms** | How long the platform asked the client to wait before connecting again, at most 30,000; -1 when it named no wait. The SDK's own reconnect waits this long. |
| **Platform Busy** | True when the platform was shedding load. Say the platform is busy, not that the game is down. |

Show **Message** to the player. Do not branch on its text, which the platform may reword; branch on **Code** or **Platform Busy**.

The lantern village tells the player why: `WatchConnectFailures`, called from `Init`, binds **On Connect Failed** to `HandleConnectFailed`.

<Tabs groupId="lang">
<TabItem value="cpp" label="C++">

<CppSnippet id="conn-failed" />

</TabItem>
<TabItem value="bp" label="Blueprint">

In the Game Mode Blueprint, from **Event BeginPlay**, a **Crowdy SDK Subsystem** getter feeds **Bind Event to On Connect Failed**; its custom event `OnConnectFailed` breaks the **Failure** and prints its **Message**.

<Blueprint src="conn-failed" title="Event BeginPlay, Crowdy SDK Subsystem, Bind Event to On Connect Failed, OnConnectFailed, Break Crowdy Connect Failure, Print String" />

</TabItem>
</Tabs>

## When the player is not present here

The server places a player in the chunk they stand in only where they have access. Where they have none, nobody there sees them and nothing of the place reaches them, though the connection stays up. Realtime servers v0.51.0 and later tell the client by refusing its heartbeats there. For the local player's character, the Crowdy Game Session tells you:

| Member | What it gives you |
|---|---|
| **On Presence Changed** (`OnPresenceChanged`, an `FOnCrowdyPresenceChanged`) | An event with **Present**, the chunk's **Chunk X**, **Chunk Y** and **Chunk Z**, and a **Reason**, each time the server stops or starts placing the player. |
| **Is Present Here** (`IsPresentHere()`), pure | False while the server does not place the player where they stand. |
| **Get Not Present Chunk** (`GetNotPresentChunk(X, Y, Z)`), pure | The chunk the player has no access in; returns false, with zeros, while they are present. |

The **Reason** is an `ECrowdyPresenceChange`: **No Access** when the server stops placing the player; **Access Granted** when a heartbeat there goes unrefused for 3 seconds, which happens within seconds of access being granted (a lost refusal can also end it early, and **No Access** follows at the next refusal); **Moved Away** when the player left that chunk, before anything is known about the next one; **Stopped** when no heartbeat was sent in that chunk for 30 seconds, which also happens while a player keeps moving inside it, or when the player signed out, lost access or the connection closed. **Stopped** does not mean access was granted.

:::caution[The refusal behind this event arrives unsigned.]
Show it to the player, for example "You cannot be seen here", and clear the message when **Is Present Here** is true again. Never kick the player to a lobby or end a match on it: anyone who can send the client a datagram could fake it.
:::

The lantern village shows that notice: `WatchPresence`, called from `Init`, binds **On Presence Changed** to `HandlePresenceChanged`.

<Tabs groupId="lang">
<TabItem value="cpp" label="C++">

<CppSnippet id="presence" />

</TabItem>
<TabItem value="bp" label="Blueprint">

In the Game Mode Blueprint, from **Event BeginPlay**, a **Crowdy Game Session** getter feeds **Bind Event to On Presence Changed**; its custom event `OnPresenceChanged` branches on **Present** and prints the notice on **False**.

<Blueprint src="presence" title="Event BeginPlay, Crowdy Game Session, Bind Event to On Presence Changed, OnPresenceChanged, Branch, Print String" />

</TabItem>
</Tabs>

## When the app token expires

The SDK renews the app token before it expires and installs the new one on the live connection; nothing on your side changes. A connection stays on its server only while it is connected to the server the new token is authorized on, and otherwise re-assigns, which reads as `Reconnecting` for a moment. A realtime `TOKEN_EXPIRED` notice arrives unsigned, so the SDK answers it at most once every 30 seconds, with a token refresh first and a newly made token only if the refresh fails.

## When the player goes idle

A player who sends no gameplay input (movement, voxel edits, messages, voice, video) for the app's idle timeout has their session released by the server. The timeout is 15 minutes unless the app sets its own in Crowdy Studio (Idle timeout, 60 seconds to 24 hours, or off). This is not a drop: the SDK sets the state to `Inactive`, broadcasts **On UDP Session Inactive**, leaves the Leader type, and does not reconnect. While inactive the player sends and receives nothing.

So that an idle player can be released at all, the client goes quiet after 30 seconds without keyboard, mouse, touch or gamepad input, counted from the connection coming up at the earliest: it stops the CrowdyState keyframe heartbeat and its 5-second ping, both of which the server counts as input. Values that change still replicate at once, movement still shows, and the heartbeat resumes on its next interval after the first input. A player who joins near an idle one sees that player's CrowdyState values once they change or the idle player acts again, and while the Leader is idle the same holds for replicated subsystems. `crowdy.net.idlequietseconds` sets the 30 seconds, and 0 keeps the heartbeat and the ping going, which means an idle player is never released.

When to bring the player back is your game's decision. Call **Request UDP Access** (`UCrowdySDKSubsystem::RequestUDPAccess()`) when it decides the player is back, for example on their next key press or mouse move, or from a "You were away" screen. Call it only while the player is signed in: signed out it opens nothing and logs a warning. The connection comes back on the same app token, and **On UDP Connection Success** fires as after any reconnect.

<Tabs groupId="lang">
<TabItem value="cpp" label="C++">

```cpp
// In Init, beside the drop events.
Sdk->OnUDPSessionInactive.AddDynamic(this, &ULanternGameInstance::HandleIdle);

void ULanternGameInstance::HandleIdle()
{
	bAwayFromVillage = true; // Show "You were away"; the next input calls Return().
}

void ULanternGameInstance::Return()
{
	if (!bAwayFromVillage)
	{
		return;
	}
	bAwayFromVillage = false;
	GetSubsystem<UCrowdySDKSubsystem>()->RequestUDPAccess();
}
```

</TabItem>
<TabItem value="bp" label="Blueprint">

From **Event BeginPlay**, a **Crowdy SDK Subsystem** getter feeds **Bind Event to On UDP Session Inactive**; its custom event sets an `AwayFromVillage` flag and shows the "You were away" widget. The input event that should bring the player back checks the flag, clears it, and calls **Request UDP Access** on the same subsystem.

</TabItem>
</Tabs>

:::note[Nothing reconnects an idle player for you.]
A game that never calls **Request UDP Access** after **On UDP Session Inactive** leaves the player offline until they restart. Earlier releases reconnected them automatically, every idle timeout.
:::

## When the server refuses a send

A send leaves this client before the server judges it, so a refusal arrives later, on its own. **On Send Refused** on the realtime subsystem (`UCrowdyCppReplicationSubsystem::OnSendRefused`; in Blueprint, **Get Game Instance**, **Get Subsystem (Crowdy Cpp Replication Subsystem)**, **Bind Event to On Send Refused**) fires on the game thread for each one (an `FOnCrowdySendRefused`), with an `FCrowdySendRefusal`: the **Code** and **Code Name**, whether it was a channel message and its **Channel Id**, the **Message Type**, **What** was refused in words and a **Remedy**. The same line goes to the log as a Warning. C++ that reads the bridge's own send errors can turn one into the same struct with `UCrowdyCppReplicationSubsystem::DescribeSendRefusal(Error, OutRefusal)`, which returns false when the server's error names no send this client has on record.

The usual one is **Unauthorized** for a permission the player's access tier does not grant. The permissions belong to each access tier of the app: `use_text_chat` for channel messages (party and guild chat, chat rooms, reliable CrowdyEvents such as Multicast events, and CrowdyState sent on a channel) and proximity text, and `use_direct_messages` for a message to one actor (an Owning Client event that carries text, a Host event, and CrowdyState only its owner reads); without them the server refuses every such send from that tier's players. The tiers an app had when these permissions arrived were given both; check a tier's permissions on the web console when its players' sends are refused. A refused channel message can also mean the player is not a member with the send messages permission, and the remedy says both.

The server names a refused send only by a one-byte sequence number, so on a busy connection a refusal can be put down to the wrong send. Show it to the player or the log; do not undo game state because of it.

A heartbeat refused for lack of access does not fire **On Send Refused**. For the local player's character it means the player is not present where they stand, which [When the player is not present here](#when-the-player-is-not-present-here) covers; for another actor this client sends, it is not reported.

## Bundled sends

Outbound replication messages of one network pass are packed into bundle datagrams. `crowdy.net.send.bundle` (default 1) controls it; 0 sends one datagram per message, a diagnostic switch rather than a setting a shipping build needs. The variable is read when a connection opens, so flipping it takes effect on the next connect, not on the live socket.

## Signed inbound bundles

Once the connection is up, the transport tells the replication server what this client can read (a `CLIENT_CAPABILITIES` message), and repeats it every 15 seconds so a token refresh or a server-side move, both of which reset the server's record without saying so, never leaves it stale. A server at v0.30.0 or later then packs the notifications it sends you into `MESSAGE_BUNDLE_SIGNED` datagrams: the members inside carry no signature of their own, and one HMAC at the end covers the whole datagram. The transport checks that one signature, drops the datagram if it fails, and delivers the members exactly as it delivers any other notification. Your handlers see no difference; a datagram that used to cost one verification per member costs one. An older server ignores the message and keeps signing every member, which is also what the tagged 2.14.0 plugin receives, since it never announces itself.

`crowdy.net.recv.signedbundles` (default 1) is the switch; 0 stops the announcement and keeps the per-member form, for a before-and-after comparison rather than for shipping. Like `crowdy.net.send.bundle` it is read when a connection opens.

## The receive budget

Inbound messages are delivered on the game thread, per frame, under two budgets: `crowdy.net.receive.maxmessages` (default 3072) caps how many messages one frame may deliver, and `crowdy.net.receive.maxdrainms` (default 4.0) caps the milliseconds one frame may spend delivering them. Whichever binds first ends that frame's drain and the rest waits for the next frame. The budget covers every message the connection receives, channel notifications and video fragments included, not only actor updates.

:::note[Raise the message count first.]
If drains keep ending on the time budget instead, delivery is costing more per message than the frame can afford, and the count is not the lever.
:::

`crowdy.net.receive.poolactorupdates` (default 1) reuses actor update message objects instead of allocating one per message; `crowdy.net.routes` prints the network router's subscription table; `crowdy.net.trace 1` logs socket, send, and receive activity, and `crowdy.serialize.trace 1` the encode and decode of each payload. `crowdy.serialize.scopes` adds CPU trace scopes inside decode for profiling.

## Gotchas

- `Reconnecting` needs nothing from you. Only `Disconnected` after a timeout does.
- `Inactive` needs **Request UDP Access** from you, when your game decides the player is back. Do not call it from the **On UDP Session Inactive** handler itself: the player is still away.
- `GateKeep` is an answer, not a failure. Retrying against a full app asks a server with no room whether it has room.
- **On Presence Changed** comes from an unsigned refusal: show it, never act on it as proof.
- Coming up joins the channels. A Multicast event sent before **On UDP Connection Success** is queued and flushed when the bootstrap finishes; see [Channels](./channels.md).
- `crowdy.net.send.bundle` and `crowdy.net.recv.signedbundles` changes take effect on the next connect.

## Related

- [Channels](./channels.md): what connecting joins.
- [Video frames](./video-frames.md): the largest consumer of the receive budget.
- [Authentication](../services/authentication.md): the sign-in that requests the connection.
- [Console variables](../reference/console-cvars.md).
