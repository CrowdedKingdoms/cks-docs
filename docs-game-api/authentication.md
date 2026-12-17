---
sidebar_position: 10
title: Authentication
---

# Authentication

Sign-in happens on the **[Management API](/management-api/intro)**. A user signs
in with **email + password** (`login` / `register`), a magic link, or a social
provider; that returns an identity **session token**. **No password is ever
handed to a game**: the Application API never sees that flow and only accepts the
**app-scoped token** minted downstream — which is the property that actually
matters. See **[Sign in](/management-api/authentication)** for
`register`/`login`, `requestLoginLink`/`completeLoginLink`,
`socialLoginStart`/`socialLoginComplete`, and `me`.

## Gameplay requires an app-scoped token

The Application API and realtime/UDP surface accept only an **app-scoped token** (a token confined to one app), not the identity session token that sign-in returns. Obtain one by portaling into the app or with `mintAppToken` — see **[Portals & app-scoped tokens](/management-api/portals-and-app-tokens)**. An identity session token is rejected for gameplay (`APP_TOKEN_REQUIRED` on the realtime subscription; `SCOPE_MISSING`/`FORBIDDEN` on HTTP); a token for the wrong app yields `APP_SCOPE_MISMATCH` / `INVALID_APP_ID`; an expired token yields `TOKEN_EXPIRED`.

## Using a token on the Application API

Send the app-scoped token on every GraphQL request (and in the realtime `connection_init` payload).
Getting and refreshing the token are HTTPS requests: `mintAppToken`, `exchangePortalCode`,
and `refreshAppToken` are refused over the WebSocket with `HTTPS_REQUIRED`
([what the WebSocket answers](/application-api/graphql-udp-proxy-api#what-the-websocket-answers-and-what-goes-over-https)).

```http
Authorization: Bearer <64-character-hex-token>
```

CrowdyJS manages this for you: drive the Application API surface from a per-game client whose token store holds that game's app token (obtained via `client.portal`). See **[CrowdyJS](/crowdyjs/intro)** and [Portals & app-scoped tokens](/management-api/portals-and-app-tokens).

## Studio grid mutations

Grid operations (`createGrid`, `grantGridPermissions`, …) also run on the Application API and therefore also require an **app-scoped token** for the target app (studio admins can `mintAppToken` for their own app even without player entitlement). The server verifies `manage_apps` for the target app with the Management API. See **[Grids and permissions](/application-api/grids-and-permissions)**.

## Typical flow

1. **Sign in.** A browser game sends the player to Studio's hosted sign-in (`client.portal.signIn`) and gets an app-scoped token back, so it skips step 2. A native client signs in on the Management API for the identity **session token**: email + password (`login` / `register`), or a magic link. See [Sign in](/management-api/authentication).
2. **Mint an app-scoped token** for the app you are entering with `mintAppToken` (native or first-party). In hosted sign-in an untrusted app asks for the player's consent once; a trusted app skips it, and `mintAppToken` never asks. See [Portals & app-scoped tokens](/management-api/portals-and-app-tokens) (and [Native & non-browser clients](/management-api/native-clients) for Unreal/Unity/desktop/console/mobile).
3. **Use the app token** as the Bearer for all Application API HTTP requests and in the realtime `connection_init` payload. Rotate it with `refreshAppToken` before `expiresAt`.

## Security notes

- Treat bearer tokens as secrets; use HTTPS only in production.
- Never send the identity session token to a game stack — only the app-scoped token belongs on the Application API.
- Restrict CORS on your own frontends to trusted origins.
