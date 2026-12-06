# AGENTS

Public Docusaurus site at [docs.crowdedkingdoms.com](https://docs.crowdedkingdoms.com).
Read [README.md](README.md) for preview, SDL regen, and screenshot/e2e helpers.

## THREE SITES, one per branch — and a build with no tier is refused

Since **2026-08-23** there are three documentation sites, each simply *current* for
its branch. **There is no Docusaurus versioning** and none is planned: the promotion
process is what absorbs churn, so the public site never sees it.

| Branch | Site | Marked? | Indexed? |
|---|---|---|---|
| `dev` | `docs.dev.crowdedkingdoms.com` | red banner, `Docs · dev` | no — `X-Robots-Tag: noindex` |
| `test` | `docs.test.crowdedkingdoms.com` | amber banner, `Docs · test` | no — `X-Robots-Tag: noindex` |
| `prod` | `docs.crowdedkingdoms.com` | **nothing** | yes |

**`CKS_DOCS_TIER` is required and has no default.** A build without it fails with a
message telling you what to set. That is not friction for its own sake: the tier
decides the canonical URL, the sitemap, the banner and the `noindex` tag, so a
default of `prod` would produce a dev site wearing prod's clothes with nothing
failing anywhere — and **prod's lack of a marking is only trustworthy while the
marking on the other two cannot be missing by accident.**

```bash
CKS_DOCS_TIER=prod npm run build   # the site as readers see it
CKS_DOCS_TIER=dev npm run start    # local preview of the dev site
```

The hostnames are owned by `CK_DOCS_HOST_BY_TIER` in infra-control-plane's
`cp-lib/dns-tier.ts`; the table in `docusaurus.config.ts` mirrors them for the build.
**Prod is deliberately unlabelled where the other two carry `.<tier>`.** The 2026-08-27
brand migration labelled `ck.`, `studio.` and `app.` per tier, and this page and the
build config were both edited then to say prod's docs host had been labelled too. It had
not: `docs.prod.crowdedkingdoms.com` is NXDOMAIN, and prod docs are served at
`docs.crowdedkingdoms.com`. All three stay a table rather than a rule for exactly that
reason — prod is the entry that is the exception, so it is the one a derivation, or a
migration applied by analogy, gets wrong.

`robots.txt` is deliberately NOT used for this. `Disallow` blocks *crawling*, not
*indexing*: a URL a search engine learns from a link can still be indexed with no
snippet, and the crawler is then forbidden from fetching the `noindex` that would
have removed it. The header comes from a CloudFront response headers policy and
covers `/schema/game-api.graphql` too, which cannot carry a meta tag.

## Editing a page here does not change the site

**A push publishes nothing on any branch.** All three sites are written only by a
`<tier>/vX.Y.Z` tag — `deploy-docs.yml` triggers on `dev/v*`, `test/v*` and
`prod/v*`, and `resolve-release-tier.sh` refuses a tag whose commit is not contained
in that tier's branch. A push gets the lint and build in `docs-ci.yml` and no deploy.
So a correct, reviewed, merged, CI-green fix on `dev` reaches **no reader at all**
until somebody cuts a tag — *including* on dev, which has a site of its own now.

(This section used to say a `dev/v*` tag deliberately did nothing, because there was
one origin. That was true until 2026-08-23 and is the reason the tag grammar already
accepted all three prefixes.)

So a docs fix is three acts, and only the third is visible to anybody:

```bash
# 1. land it on prod (PR required. A code-owner review is required only for the paths
#    this repo's .github/CODEOWNERS actually owns -- all of /.github/ and /scripts/ --
#    and a docs page is not one of them; scripts/management-surface.json is.
#    Wrapper docs/HANDOFF-OPEN-ITEMS.md 3.1a)
# 2. tag the commit on prod; the tag must be REACHABLE from origin/prod or the
#    guard job refuses it
git tag -a prod/v0.1.2 <sha-on-prod> -m "docs: <what changed>"
git push origin refs/tags/prod/v0.1.2
# 3. verify by FETCHING THE LIVE URL, not by watching the deploy go green
curl -s -o /dev/null -w '%{http_code}\n' https://docs.crowdedkingdoms.com/<page>
```

If what you fixed is a *link*, fetch the link too. The 2026-08-21 incident this
section exists for was seven `blob/main` links that had been repaired on `dev`
before the branches they pointed at were deleted, exactly as instructed, and were
404 on the live site for hours afterwards because `dev` publishes nothing. Version
history starts at `prod/v0.1.1`: that was the **first tag this repository ever
carried**, so the tag-gated deploy had never run once before it.

The same three acts publish `dev` and `test`, to their own sites — tag
`dev/v0.1.3` on `dev`, then fetch `docs.dev.crowdedkingdoms.com`. The deploy fetches
three URLs itself before reporting success, including a deep link, because an S3 REST
origin has no index-document behaviour and `/overview/intro` answers 403 if the
viewer function is ever detached.

## Currently true (2026-08-13)

- **One GraphQL origin.** Management and game are surfaces of `cks-game-api`,
  not two servers. Do not tell readers to set `managementUrl`. The
  `cks-management-api` **GitHub repo still exists and is archived**
  (default branch `dev`); it is **not a running service** and is not a schema
  source. Local checkout is gone. Surface lives in `cks-game-api`.
- **Gameplay is PostgreSQL + Citus** (`crowded_kingdoms`, role `ck_app`),
  not galaxy. An app lives in one datacenter.
- **Management SDL is derived.** `npm run sdl:gen` filters the unified
  `cks-game-api` schema through [`scripts/management-surface.json`](scripts/management-surface.json).
  Adding a management root field to ck-api without listing it there hides it
  from the management tab; removing one fails `sdl:gen` until it is moved to
  `retired` with a reason.
- **That derivation is an ORDERING CONSTRAINT between two repos, and this is
  the only page on the docs side that says so.** `sdl:gen` reads the sibling
  **working checkout** `../cks-game-api/schema.gql` — whatever branch it
  happens to be on — and `die()`s rather than warning when an allowlisted root
  field is not in it (`N allowlisted management root field(s) are no longer in
  the unified schema`). So **`cks-docs` must never reach a branch ahead of
  `cks-game-api` on that same branch.** Promote `cks-game-api` first, every
  time. `infra-control-plane/scripts/ops/promote.mjs --repo cks-docs --from <tier> --to <tier>` regenerates the SDL and
  reference from `cks-game-api` and `CrowdyJS` at `origin/<to>` in temporary
  worktrees and runs `lint:schema` / `check:generated` before opening the PR. The failure reads like a broken allowlist and is really a promotion
  order. **CI cannot catch this**: `sdl:gen` runs from `prebuild` and both
  workflows build with `npx docusaurus build`, which skips it — so a docs branch
  ahead of ck-api deploys green and publishes an SDL naming a field the tier does
  not serve. Nothing reports that. The rule is the only enforcement.
- **TIER ALIGNMENT (hard rule).** When docs CI or a maintainer checks out
  sibling repos (`cks-game-api`, CrowdyJS) for `check:generated:siblings` or
  SDL regen, use the **same** tier branch as the docs branch under test
  (`dev`↔`dev`, `test`↔`test`, `prod`↔`prod`). Do not validate docs-`dev`
  against a `prod` sibling checkout, and do not cite CrowdyJS `latest` as the
  pin for a non-prod docs tier. On a `dev` docs branch that means CrowdyJS at
  `origin/dev` too, before `sdl:gen`: until 2026-11-21 docs `dev` still carried
  the `crowdyjs.graphql` of Game API v2.73.0, while `promote.mjs` had brought
  `test` and `prod` up to date at each promotion.
- **The committed generated files are checked now — but only two of the three
  hops, and the third is the one that matters.** `npm run check:generated`
  re-runs the generators and refuses on a difference; Docs CI runs it on every
  push. What it verifies there is `management-api.graphql` being a correct
  derivation of the committed game SDL, and the 2361 reference pages being a
  correct render of `static/schema/`. Both are **self-consistency**, and both
  stayed green through the drift that caused the gate to be written: on
  2026-08-21 `static/schema/game-api.graphql` published `Throws CONFLICT` for a
  refusal that no longer carried that code, and the reference pages matched it
  exactly, because both had been generated together the previous time.
  **`npm run check:generated:siblings` is the one that catches that**, because it
  compares the published SDL to the sibling repos it is copied from — and it
  cannot run in Docs CI, because that needs a checkout of the private
  `cks-game-api` from this public repo. Run it before you publish. Every mode
  prints what it did not check.
- **`docs-crowdyjs/` is deliberately ONE HOP BEHIND the other two, and that is
  not drift to fix.** Its pages render `static/schema/crowdyjs.graphql`, which is
  a copy of `CrowdyJS/schema.gql` — and *that* file is the SDK's mirror, synced
  **from this site** by CrowdyJS's `npm run schema:sync:prod`. So a schema change
  reaches `docs-game-api/` on the first publish and `docs-crowdyjs/` only after
  somebody syncs the mirror and this site is published again. Two publishes, by
  design. If you find the CrowdyJS reference naming an older error code than the
  game-api reference beside it, the chain is working; do not "fix" it by editing
  either generated tree, and do not add a check that demands they agree.
- **SDK versions differ by tier and change often, so this page names none.**
  Read them where they are published: `npm view @crowdedkingdoms/crowdyjs
  dist-tags` (`latest` is prod, `test`, `dev`) and `git -C ../CrowdyCPP tag
  --list 'dev/v*' --sort=-v:refname | head -1` (likewise `test/v*`, `prod/v*`).
  A page describes the SDK released on the tier its branch publishes to. The
  SDK is NOT passwordless; any page here still saying so is stale.
- GitHub default is **`prod`**. Trunks: `dev` / `test` / `prod` — and only those
  three. **`main` was deleted across the project on 2026-08-21**, so a
  `github.com/CrowdedKingdoms/<repo>/blob/main/...` link in any page here is a
  404 and must name `prod` or a tag. What deploys the site is a `prod/vX.Y.Z`
  tag; see the section at the top of this page, because knowing that fact and
  acting on it turned out to be different things.
- **The legacy engines' pages are gone on `dev`** (game models, automations,
  compute modules, player code with its legacy client modules, the Game Kit,
  and the Unreal SDK's game-model section), removed on 2026-09-28 (#269) with
  the engines themselves (cks-game-api #417, `dev/v2.27.0`). `test` and `prod`
  still serve the engines and keep the pages until their migration (P4), so
  **a `dev` → `test` promotion of this repo waits for P4** (HS-42: promotions
  of the affected repos wait for the migration; cherry-pick anything that
  cannot). `/exec/from-the-legacy-engines` maps every old API to its
  replacement, a mod's CLIENT half (`/exec/client-halves`) included, and
  `scripts/legacy-engine-redirects.json` sends each deleted route to its section
  there. That map feeds the plugin's static `redirects` option, not
  `createRedirects`, because its targets carry an anchor; a renamed mapping page
  therefore fails the build instead of dropping the redirects. The five
  management root fields the engines took with them are under `retired` in
  `scripts/management-surface.json` (`legacy-compute-engines`).
- **Some links name the tier's branch, so a promotion re-points them.** Pages on
  `dev` link The Construct's `blob/dev/...` and tell readers to
  `git clone -b dev`, because what they describe exists only there. When this
  repo is promoted, change those to the target branch (`grep -rn "blob/dev\|-b dev"`).
  Site-internal links and `llms.txt` need nothing: the `tier-origin` plugin
  rewrites the prod origin in built text files to the tier's own.
  **Nothing does this re-pointing but a person, and `test` was missed** (found
  2026-11-27, OI-2026-11-26-010 item 7). On `dev` it is eight lines in six pages:
  `docs-build-a-game/10-bwf-mod-development.md` and `intro.md` (`git clone -b dev`),
  `docs-crowdyjs/agentic-crowdy-studio.md`, `docs-crowdypy/compatibility.md` (three),
  `docs-exec/client-halves.md` and `docs-releases/intro.md`. `prod` reads `prod` on all
  of them, by hand; `test` still reads `dev`, because a merge keeps the destination's
  line only where somebody changed it there, and `promote.mjs` resolves the schemas and
  the reference and nothing else. The fix at the source is a build step, as
  `tier-origin` is one: a remark plugin, given `CKS_DOCS_TIER`, that rewrites
  `github.com/CrowdedKingdoms/<repo>/blob|tree/dev/` in links and `git clone -b dev` in
  code blocks to the tier's branch, so that all three branches carry the same bytes
  (`dev`) and no promotion edits them. It is not built: it is a plugin and a line in
  each docs instance of `docusaurus.config.ts`, which is a change for whoever owns the
  build. Until it is, re-point by hand on `test` as well as on `prod`.
- **The players-under-18 pages** (2026-10-30; production opened to players 13 and over on
  2026-11-04, Game API v2.61.1). `docs/player-safety.md` is the map, and each page in the set has
  a "What is switched on" box. One fact is production's own and goes stale on purpose: Kids Web
  Services is connected there (2026-11-06) but stays in Epic's test mode until its review, so
  `requestParentalConsent` answers `PARENTAL_CONSENT_UNAVAILABLE` with reason `provider_refused`
  (`not_configured` before 2026-11-06; `grep -rn "Not yet in production" docs*`); remove it on
  every tier once Kids Web Services is live in production. Do not list the blocked countries or
  regions: point at `territoryPolicies` and the Player Terms (sections 1.7 and 1.8).
- **The fleet session pages** (2026-11-26; Application API v2.89.1, realtime servers v0.50.3,
  ck-exec 0.25.0, `ckx-sdk` 0.15.0). `docs-management-api/fleet-sessions.md` is the guide; the
  bytes are in `docs-udp-api/wire-formats.md` ("Fleet sessions (messages 49 to 53)"), the hub
  side in `docs-exec/operations.md` ("Your organization's game servers"), and the band rule in
  `docs-management-api/shared-environment.md` ("Data out for a fleet session"). Production serves
  it since 21:08 UTC on 2026-11-26, and the guide and the changelog entry say so. **No page prints an upper
  limit Crowded Kingdoms can set, or a measured crowd** (Craig, cks-biz BIZ-056, 2026-11-30): the
  guide, the limits page, the rate-limits page and the release notes give the defaults and say
  Crowded Kingdoms can set other numbers, and tell developers to test their own game. Load-test
  results go on video, not on these pages. The SDKs that
  carry it are named in the guide's "What is switched on" box, under "An SDK does the same
  steps for you" (`### CrowdyCPP`, `### CrowdyJS`, `### CrowdyPy`), in the changelog entry, in
  `docs-crowdycpp/compatibility.md` and in `docs-crowdyjs/best-practices.md`. The ck-exec page states
  the `ckx-sdk` version once; `docs-exec/develop-locally.md` ("Versions") names the kit release
  when there is one.
- **The pages for Application API v2.90.0, realtime servers v0.51.0 and ck-exec 0.26.0**
  (2026-11-27, with CrowdyJS 18.41.0). The heartbeat rule is in
  `docs-udp-api/wire-formats.md` ("A heartbeat is accepted only where the actor's update
  would be"), and every page that says what keeps an actor present points at it. The
  join path and `deleteManagedPlayers` are in `docs-management-api/org-managed-players.md`;
  the erasure rule is in `docs-exec/players-and-safety.md` ("An erasure is complete only
  when every hub with stored state has been asked"). The changelog entry's first line
  names the tiers and the versions ("On dev, test, and production since November 27,
  2026: ..."), and it reads the same on every branch since 2026-11-27.
  **CrowdyCPP 0.95.0 is on the pages** (2026-11-27): `docs-crowdycpp/` (the replication
  client's receive path, lifecycle and "A refused heartbeat is reported once", the world
  session, the quick start, and the compatibility page's table and six cases), the fleet
  guide's `### CrowdyCPP`, and one line each on the org-managed players page, the error
  codes, the wire formats' SDK table, and ck-exec's operations and connect pages.
  **CrowdyPy 0.41.0 is on the pages too** (2026-11-28, the day it released): the
  changelog entry's first line and a bullet after CrowdyCPP's; a row in the SDK table
  under the heartbeat rule in `docs-udp-api/wire-formats.md`; the two sentences of the
  fleet guide that name the SDK versions, and its `### CrowdyPy` notes; the "In the SDKs"
  lines for `userId` and the bulk delete on the org-managed players page (CrowdyPy's is
  `delete_many`, CrowdyCPP's `removeMany`, CrowdyJS's `deleteMany`); the `retryAfterMs`
  sentence in `docs/error-codes.md`; ck-exec's operations and connect pages; and
  `docs-crowdypy/` (replication, world stores, compatibility). An SDK release that
  follows a platform release goes in the same places.
- **Application API v2.95.1 and the SDKs of December 1 and 2, 2026 are on the pages**
  (the Minecraft mesh's round 10). Where: `docs-management-api/portals-and-app-tokens.md`
  (an address is good for its token's life; a refresh answers the address of the server
  that answered it; a lost refresh answer is sent again), the fleet guide (which carry
  wins, "End a session a stopped server left open", the org-token table's `fleetSessions`
  row under the heading **"Six Application API calls take the org token"** (five until
  `playerChanges` joined it on 2026-12-03), which `org-managed-players.md` links by anchor), `docs-game-api/examples.md` (reading with
  `since`, counting and removing recorded edits), `docs/organization-limits.md`
  (`fleetSessionsOpen`), `docs-crowdyjs/overview.md` (18.42.0), and both SDK compatibility
  pages (CrowdyCPP 0.96.1, CrowdyPy 0.42.1; 0.96.0 and 0.42.0 stayed on dev). The changelog
  entry's first line names the tiers and versions and reads the same on every branch.
  Two things to keep true: **these pages' claims about addresses and refresh are false on
  a tier without control plane v1.229.0 and Application API v2.95.1**, so promote those
  first; and **against an Application API before v2.95.1 an SDK that follows a refresh
  answer can send every request-only client to one server**, which the compatibility
  pages say with the switch to set.
- **The player's pass is on every tier's pages, and `dev` names the two SDKs that are on dev
  only** (2026-12-03; Application API v2.96.0, ck-exec 0.27.0 and CrowdyJS 18.43.0 on dev,
  test and prod since December 2, 2026; CrowdyCPP 0.97.1 on dev since December 2, 2026, whose
  token answers carry the pass, which 0.97.0 before it did not; CrowdyPy 0.43.0 on dev since
  December 3, 2026). `docs-exec/operations.md` ("An app can require the player's pass")
  is the one full treatment: the pass, the vouch frame (`0x06`), the two refusals
  (`PASS_REQUIRED`, `PASS_INVALID`), the app's setting, and what is not in the release. The
  pages that point at it: `docs-exec/intro.md` (the frame table and the `Denied` row), the
  fleet guide ("One hub connection serves the whole server", the SDK intro, and the notes
  under `### CrowdyCPP`, `### CrowdyJS` and `### CrowdyPy`),
  `docs-management-api/portals-and-app-tokens.md` (`playerPass` on every app-token answer),
  `docs/error-codes.md` (`APP_TOKEN_REQUIRED`, `FEATURE_DISABLED`, "Code on ck-exec"),
  `docs/organization-limits.md` (a row and a section: the setting is the organization's
  alone), `docs-crowdyjs/overview.md`, CrowdyCPP's and CrowdyPy's compatibility pages, the
  SDK tables under "From an SDK" in `docs-exec/operations.md` (three columns: CrowdyJS,
  CrowdyCPP, CrowdyPy), and the changelog entry. **These pages name the environments in two
  ways. "On every environment since December 2, 2026" is for the Application API, ck-exec
  and CrowdyJS, and reads the same on `prod`. "CrowdyCPP 0.97.1 is on the dev environment
  since December 2, 2026" and "CrowdyPy 0.43.0 since December 3, 2026" are in five pages
  (`docs-exec/operations.md`, the fleet guide, both compatibility pages and the changelog
  entry): change every one when either SDK is promoted.** The
  phrase wraps across lines, so find the pages by version
  (`grep -rln "0\.97\.1\|0\.43\.0" docs* --include=*.md --exclude-dir=reference`)
  and read each for "environment". `test` and `prod` still say "CrowdyCPP 0.97.0 on dev"
  and "CrowdyPy does not have these calls": they take these sentences when they are next
  cut. A pass is opaque on these pages: none prints its claims
  or how it is signed. They say "host" for a ck-exec server, as the rest of `docs-exec/`
  does. CrowdyPy's spellings are `hubs.vouch(player, pass_)` returning an `ExecVouchReply`,
  `CrowdyExecError.pass_required()` / `pass_invalid()`, `portal.player_pass()` returning a
  `PlayerPass` (`pass_`, `expires_at`), `exec.call_as_policy(app_id)`,
  `exec.set_call_as_policy(app_id, requires_pass)` and `AppTokenResponse.player_pass`.
- **Application API v2.97.0 and ck-exec 0.28.0 are on the pages** (written on `dev` on
  2026-12-03; on dev since December 2, 2026, the Minecraft mesh's round 11, on test since
  December 4, and on production since December 6). Where:
  `docs-exec/operations.md` has the one full treatment of a hub that cannot start ("A hub
  that cannot start is held back, and the platform tells you": the wait, what ends it,
  `START_FAILED: `, `execAppStatus.heldBack`, `execInstances`' three arguments and new
  fields), the table of what each kind of run has ("Each kind of run has a fuel budget and
  a deadline"), the platform's own log lines, and under "Usage and budgets" the rule that
  starts, snapshots and stops are metered. `docs-management-api/shared-environment.md`
  says the same about metering, and has the two reads of calls by operation ("Two reads
  count your calls by operation": `orgTokenOperations`, `appGraphqlOperations`). The fleet
  guide has `playerChanges` ("One query says which of your players changed") and a sixth
  row in the org-token table. `docs-game-api/examples.md` has `completeThrough`,
  `newestCreatedAt` and the 5-second rule for a write of a recorded edit, which
  `docs-exec/world-and-platform-data.md` and `docs/error-codes.md` (`PLATFORM_BUSY`) state
  for a hub and for a GraphQL caller. `docs-exec/intro.md`, `docs-exec/players-and-safety.md`
  and `docs-exec/mods.md` point at these. **Each of these pages says "on every environment
  since December 6, 2026"** since the round of 2026-12-06 (the next bullet); they said "on
  the dev environment, and not on test or production yet" until then. **Three things to keep
  true.** A code (`START_FAILED: `, `PASS_REQUIRED: `, `PASS_INVALID: `) is read only at
  the start of a message, and every page that names one says so. The metering sentence
  is a billing fact: the site's Free Tier and Billing Basis must agree with it before
  ck-exec 0.28.0 reaches production. The notice that tells a fleet session a player
  changed has its wire format in `docs-udp-api/wire-formats.md` since the round of
  2026-12-06. `playerChanges` and `orgTokenOperations` are in `scripts/management-surface.json`
  beside `fleetSessions` and `appGraphqlOperations`.
- **The round of 2026-12-06: Application API v2.100.0, realtime servers v0.52.0 and ck-exec
  0.28.0 are on every environment, and four facts on these pages differ by environment.**
  The handwritten pages are the same bytes on every branch, so each such fact is written as
  a dated sentence that is true on all three sites. Change every one when its fact changes:
  - **The sign-in line is switched off in production** (Application API v2.99.0; on in dev
    and test). `docs-management-api/org-managed-players.md` has the one full treatment
    ("The sign-in line tells a waiting player their place", with a "What is switched on"
    box), and says both cases. The pages that carry the two sentences it changes
    (`retryAfterMs` from 200 ms to 10 seconds; `RATE_LIMITED` past an organization's
    sign-ins a minute): that page (three places), `docs/error-codes.md` (two),
    `docs/organization-limits.md` (two), `docs-crowdyjs/overview.md`,
    `docs-crowdypy/replication.md`, and the changelog entry of December 6. Find them with
    `grep -rn "sign-in line" docs* --include=*.md --exclude-dir=reference`. **When
    production switches the line on, rewrite every one the same day**, and remove the
    "write your server for both cases" advice once it is on everywhere.
  - **The SDKs that carry the round are on dev only**: CrowdyJS 18.44.0, CrowdyCPP 0.98.0,
    CrowdyPy 0.44.0, named in `docs-management-api/fleet-sessions.md` (two places) and the
    changelog entry. CrowdyCPP 0.98.0 and CrowdyPy 0.44.0 never leave dev: the releases
    that are promoted are 0.98.1 and 0.44.1. Write the SDK pages (`docs-crowdyjs/overview.md`,
    both compatibility pages, the notes under `### CrowdyCPP`, `### CrowdyJS` and
    `### CrowdyPy`) when each SDK is released on a tier, with that release's numbers.
  - **`completeThrough` is 6 seconds behind** (`docs-game-api/examples.md`), which is the
    setting of every environment while every realtime server runs v0.52.0. The page tells
    readers to build no number in.
  - **App-state notices are off for each app** until its admin turns `appStateNotices` on.
  Also from this round: a direct message reaches its target anywhere in the app when it
  names the exact chunk, and a miss is silent (`docs-udp-api/wire-formats.md`, "Single Actor
  Message", is the one full treatment; the UDP proxy page, both SDK pages, the fleet guide
  and the input log page point at it); an app starts with the channel and team policy
  `admin` and `invite`, and an org token is refused by every team and channel call;
  `applicationApiUrl` is an origin. The wire formats page prints the client messages of
  realtime servers v0.52.0 only (capability bits 4 and 5, the 11-byte refusal, message 61):
  the message the Application API sends the realtime servers is not a client's and stays
  off these pages. **Not written, on purpose:** seat plans (Application API v2.98.0), what
  a game carries of its players' text itself, and the
  billing of org-token calls. They wait for decisions.
- **`lint:schema` refuses the SDL of Application API v2.98.0 and later** (found 2026-12-06):
  twelve arguments of six root fields that v2.98.0 added (the seat plan calls) have no
  description. Until an Application API release describes
  them, no branch here can regenerate its SDL from v2.98.0 or later, so the `dev` site's
  reference stays at v2.97.0 and `test` and `prod` cannot take the pages that link to
  reference pages their SDL lacks. Do not add a waiver to the lint: the fix is in the API.
- **`test` and `prod` are cut from themselves when `dev` holds pages that are not posted.**
  On 2026-12-02 `test` took this work as a branch off `test`: the handwritten pages copied
  from `dev` (after checking they were identical on both branches before the change), the
  changelog entry inserted, and the SDL and reference regenerated with
  `CKS_DOCS_GAME_SCHEMA` and `CKS_DOCS_CROWDYJS_SCHEMA` set to `git show origin/test:schema.gql`
  of each sibling. A `node_modules` symlink in a worktree is enough for `sdl:gen` and
  `graphql:gen`; remove it before `git add -A` (the ignore rule matches a directory only).
  **What `dev` holds that is not posted (read 2026-12-06):** the Unreal SDK pages of six
  pull requests by the Unreal SDK's author, #540 (2.28.2), #543 (2.29.0), #544 (sign out
  before switching accounts), #554 (2.30.0), #564 (2.31.0) and #565 (2.32.0): everything
  under `docs-unreal-sdk/`, `src/generated/unreal-sdk/`, `static/bp/unreal-sdk/`,
  `static/helpers/unreal-sdk/`, `static/snippets/unreal-sdk/` and
  `vendor/klee/plugins/crowdy-names.generated.ts` differs between `dev` and the other two,
  and those trees are identical on `test` and `prod` (Unreal SDK 2.28.1). Each of those pull
  requests also added a changelog entry, so `docs-releases/intro.md` is never copied whole:
  insert the round's own entries. **`test`'s changelog carries the entries of Unreal SDK
  2.28.2, 2.29.0 and 2.30.0 without their pages** (an earlier cut took them with the
  changelog), and `prod`'s does not.
- **One word: heartbeat** (Craig, cks-biz BIZ-052 A4, 2026-11-30). The message a client sends to
  keep an actor present is a heartbeat in prose, never a keepalive or keep-alive. A name that is
  literally `keepalive` in code (`keepalivesRefused`, `GenericError::keepalive`, `bKeepalive`)
  stays in code formatting. The generated reference still says "keep-alives" in two schema
  descriptions until an Application API release rewords them (the SDL is generated: do not
  hand-edit it).
- **`docs/organization-limits.md` publishes numbers that live in the Application API.**
  The page (`/overview/organization-limits`) states the defaults and limits an
  organization can ask Crowded Kingdoms to change, as numbers read from `cks-game-api`. A
  change to one of those defaults, or a new setting Crowded Kingdoms holds for an
  organization, is a change to that page on the same tier. No gate reads it.
- **The Minecraft server page is a draft** (`docs-minecraft/intro.md`, `draft: true`, 2026-11-04):
  it links the private mod repository's releases and describes features not publicly released.
  Its navbar item, footer column and `llms.txt` entry were removed with it; restore all three
  when it goes public.
- **The Unreal SDK still ships its Game Model API, and no page documents it.**
  Its symbols are in `docs-unreal-sdk/reference/surface-allowlist.json` with reason
  `deprecated` and the note "Legacy game-model engine removed; the Unreal SDK
  moves to ck-exec later", which also hides them from the generated reference
  tables. Remove those entries when the SDK drops or ports that API.
- **No page names a trusted app, and no social provider is offered** (operator, 2026-11-16). Trust is
  the operator's to revisit, so pages say what `isTrusted` does and that Crowded Kingdoms sets it,
  never which app has it; "the identity hub (app 1) is trusted" was wrong when it was written.
  Social sign-in is built (Google) but switched off on every tier, and the pages say so: when a
  provider is turned on, change them (`grep -rn "offers no social provider" docs*`). An app's
  status and visibility only decide whether it is listed; its access tiers decide who plays.

## Customer-facing content (hard rule)

This repository is the **public** docs site. Narrative pages (everything
except generated GraphQL reference and committed SDL) must stay useful to
external studios and must not teach Crowded Kingdoms operations.

Do **not** publish:

- Control-plane / super-admin bootstrap, operator runbooks, incident kill
  ladders written for platform staff
- Server-status table jobs, heartbeat/cleanup internals, infra dashboards
- Builder, CI, ECR, Secrets Manager, Tailscale, Fargate, Citus cluster
  internals, or local replica topology
- References to our `dev` / `test` / `prod` cloud ladder except the
  **production hostnames** customers use (`ck.prod…`, `studio.crowdedkingdoms.com`,
  the docs hosts). **Dev and test are internal since 2026-10-09** (staff, approved
  partners and our harnesses; anyone else gets `TIER_ACCESS_REQUIRED`), so no page
  sends a reader there and every example uses production hosts. A page may say
  they exist and are internal; `/management-ui/client-integration` is the client
  guide (the old `/management-ui/dev-tier` redirects to it)
- Load-test instructions aimed at *our* environments; customer load-test
  pages describe how *they* test *their* integration
- Author asides, screenshot TODOs that read as staff notes, links to
  internal-server-docs or `infra-control-plane`

Keep: public API contracts, auth sequences, wire formats, limits, errors,
SDK guides, and `gameClientBootstrap` / `serverWithLeastClients` as
**client** APIs. Do not hand-edit generated `reference/graphql/` — SDL
descriptions may still mention operator fields.

## Do not

- Treat paid player-code commerce or grid sales as a public surface. Those
  GraphQL fields are off the schema; `docs-game-api/grid-commerce.md` is
  `draft: true`. The dedicated-environments page was deleted — do not add
  links to `/management-api/dedicated-environments`.
- Re-add a page for a legacy engine, or link one of their deleted routes. Point
  at the ck-exec page, or at `/exec/from-the-legacy-engines#<section>`.
- Hand-edit generated Markdown under `reference/graphql/` or committed SDL
  under `static/schema/` except via `sdl:gen` / `graphql:gen`. `check:generated`
  refuses this now, and it refuses in Docs CI rather than only on your box.
- Treat `cks-management-api` as a schema source or a live origin, describe
  galaxy as the game database, treat `pgc-prod` / `gxca-prod` as live, or
  claim CrowdyJS 14.0.0 is unpublished.
- Report a docs fix as done because it merged to `dev` and CI was green. It is
  done when the live URL returns what you put there.
- Write `blob/main` or `tree/main` into a page. That branch does not exist in any
  repository in this project.
- Put live GraphQL credentials (or any "sandbox" smoke secrets) into cks-docs
  GitHub Actions. `docs-ci.yml` has no live-endpoint gate. Optional
  `npm run test:examples` is builder/local only (`CKS_DOCS_GRAPHQL_URL` /
  `CKS_DOCS_TOKEN`, etc.). `CKS_REPO_READ_TOKEN` is only for
  `docs-siblings.yml` sibling checkouts — leave it alone.
