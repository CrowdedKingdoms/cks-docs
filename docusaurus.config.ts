import fs from 'node:fs';
import path from 'node:path';
import ckPrismTheme from './src/prismTheme';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {referenceExclude, referenceSidebarItems} from './src/referenceSidebar';

// The reference generators read the PUBLISHED SDL under static/schema/, not the sibling
// API checkouts, so the reference and the schema the site serves are generated from the
// same bytes and cannot drift apart. `npm run sdl:gen` refreshes those files from the
// sibling repos and runs first in `prebuild`.
//
// There is no management schema source: cks-management-api was retired 2026-08-06 and
// its SDL is now derived from the unified cks-game-api schema by sdl:gen, filtered to
// scripts/management-surface.json.
const managementSchema = './static/schema/management-api.graphql';
const gameSchema = './static/schema/application-api.graphql';
const crowdyJsSchema = './static/schema/crowdyjs.graphql';

// Old Unreal SDK URLs and where they moved. The map is a plain JSON file so a page move
// and its redirect land in the same review, and so scripts can read it without loading
// this config.
//
// It is fed to the redirects plugin through `createRedirects` rather than the static
// `redirects` option, because the plugin refuses a `to` path that does not exist and the
// map is filled AHEAD of the pages landing: an entry whose target is not built yet is
// simply not emitted, and starts working on the first build that has the target page.
// A `from` that still exists as a page is dropped by the plugin with a warning, so an
// entry becomes live only once the old page is actually gone.
const unrealSdkRedirects: {from: string; to: string}[] = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'scripts/unreal-sdk-redirects.json'), 'utf8'),
);

// The deleted pages of the legacy engines (game models, automations, compute modules, player
// code), each sent to its section of the ck-exec mapping page. This map goes to the static
// `redirects` option instead: its targets carry an anchor, which `createRedirects` cannot
// express, and they all exist, so the plugin's refusal of a missing target is wanted here. A
// renamed mapping page fails the build rather than silently dropping every entry.
const legacyEngineRedirects: {from: string; to: string}[] = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'scripts/legacy-engine-redirects.json'), 'utf8'),
);

// Pages that moved for another reason. Static like the map above, so a renamed target fails
// the build. `dev-tier` described a public dev sandbox; dev and test have been internal since
// 2026-10-09, and the page became the production client guide.
const movedPageRedirects: {from: string; to: string}[] = [
  {from: '/management-ui/dev-tier', to: '/management-ui/client-integration'},
  {from: '/unreal-sdk/runtime/host-authority', to: '/unreal-sdk/runtime/leader'},
  {from: '/build-a-game/02-auto-guest-auth', to: '/build-a-game/02-sign-in'},
];

// ---------------------------------------------------------------------------------------
// WHICH SITE THIS BUILD IS.
//
// There are three documentation sites, one per branch -- dev, test and prod -- each simply
// "current" for its branch. There is no Docusaurus versioning: the promotion process is
// what absorbs churn, so the public prod site never sees it.
//
// THERE IS NO DEFAULT, and that is the point rather than an omission. A default of `prod`
// would produce a dev build wearing prod's clothes: prod's canonical URL in every
// `<link rel="canonical">`, prod's sitemap, and none of the tier marking -- with nothing
// failing anywhere. The marking on dev and test is only trustworthy if its ABSENCE means
// production, so an unset or unrecognised CKS_DOCS_TIER fails the build.
//
// A default of `dev` would be worse in the other direction, and it is a trap this project
// has already paid for: `afterburn` derived a browser-storage namespace from a regex that
// had stopped matching, so every tier computed the same fallback and three tiers silently
// shared one namespace. A fallback makes a missing prerequisite indistinguishable from a
// satisfied one.
//
// WHY THE ENVIRONMENT AND NOT THE BRANCH NAME. This file is promoted dev -> test -> prod,
// so anything branch-specific written into it is resolved by git on every promotion --
// silently, taking whichever side changed more recently, and just as quiet when it is
// wrong. Reading the tier from the environment keeps all three branches byte-identical
// here and puts the decision in the thing that starts the build.
//
// The table below is A TABLE AND NOT A RULE, for the same reason the hostnames it mirrors
// are one in infra-control-plane's `cp-lib/dns-tier.ts`: prod is UNLABELLED where the
// other two carry `.<tier>`. It is served at `docs.crowdedkingdoms.com`, and
// `docs.prod.crowdedkingdoms.com` does not resolve -- checked against DNS on 2026-08-27,
// after this file had been carrying the labelled form and pointing every canonical URL,
// sitemap entry and cross-tier banner link at a host that does not exist. A derivation
// would have produced exactly that string, which is the argument for the table.
// ---------------------------------------------------------------------------------------
const DOCS_TIERS = {
  dev: {
    url: 'https://docs.dev.crowdedkingdoms.com',
    label: 'dev',
    banner:
      'You are reading the <strong>dev</strong> documentation site. It tracks the <code>dev</code> branch and describes software that is not released. The public site is <a href="https://docs.crowdedkingdoms.com">docs.crowdedkingdoms.com</a>.',
    bannerBackground: '#7f1d1d',
    noindex: true,
  },
  test: {
    url: 'https://docs.test.crowdedkingdoms.com',
    label: 'test',
    banner:
      'You are reading the <strong>test</strong> documentation site. It tracks the <code>test</code> branch and describes a release candidate. The public site is <a href="https://docs.crowdedkingdoms.com">docs.crowdedkingdoms.com</a>.',
    bannerBackground: '#78350f',
    noindex: true,
  },
  prod: {
    url: 'https://docs.crowdedkingdoms.com',
    label: null,
    banner: null,
    bannerBackground: null,
    noindex: false,
  },
} as const;

type DocsTier = keyof typeof DOCS_TIERS;

function resolveDocsTier(): DocsTier {
  const raw = process.env.CKS_DOCS_TIER;
  const names = Object.keys(DOCS_TIERS).join('|');
  if (!raw) {
    throw new Error(
      [
        'CKS_DOCS_TIER is not set, and this build has no default tier.',
        '',
        'There are three documentation sites, one per branch, and which one is being built',
        'decides the canonical URL, the sitemap, whether every page carries a non-production',
        'banner, and whether search engines are asked not to index it. Guessing any of those',
        'produces a site that looks right and is wrong, so the build refuses instead.',
        '',
        `  CKS_DOCS_TIER=<${names}> npm run build`,
        '',
        'Use the tier matching the branch you are on; for a local preview of the site as',
        'readers see it, use prod.',
      ].join('\n'),
    );
  }
  if (!(raw in DOCS_TIERS)) {
    throw new Error(`CKS_DOCS_TIER='${raw}' is not one of ${names}.`);
  }
  return raw as DocsTier;
}

const docsTier = resolveDocsTier();
const site = DOCS_TIERS[docsTier];

const config: Config = {
  title: 'Crowded Kingdoms Docs',
  tagline: 'Massive worlds. No shards. No ceilings.',
  favicon: 'img/favicon.svg',

  future: {
    v4: true,
  },

  url: site.url,
  baseUrl: '/',

  // ONE HEADER PER PAGE, and it does not replace the `X-Robots-Tag` the CloudFront
  // response headers policy sets on the dev and test distributions -- the two cover
  // different files. A meta tag can only appear in HTML, so `/schema/game-api.graphql`
  // (the artifact both SDKs sync from, and the one an integrator is most likely to find
  // through a search engine) can be excluded only by the header. The header can only be
  // set by the distribution, so it is absent from a local `npm run serve`, which is why
  // both exist.
  //
  // NEITHER IS `robots.txt`, deliberately. `Disallow: /` blocks CRAWLING, not INDEXING: a
  // URL a search engine learns from any link can still be indexed with no snippet, and
  // because the crawler is then forbidden from fetching the page it can never see the
  // `noindex` that would have removed it. Disallowing is strictly worse than allowing here.
  ...(site.noindex
    ? {
        headTags: [
          {
            tagName: 'meta',
            attributes: {name: 'robots', content: 'noindex, nofollow'},
          },
        ],
      }
    : {}),

  organizationName: 'crowdedkingdomstudios',
  projectName: 'cks-docs',

  onBrokenLinks: 'throw',

  markdown: {
    // future.v4 disables MDX1 admonition compat by default, which left
    // `:::warning Title` (title on the fence line) as literal text on live
    // pages. Keep the converter, and narrative pages now use :::warning[Title].
    mdx1Compat: {
      admonitions: true,
    },
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        // The "default" docs instance is repurposed as the Overview tab.
        docs: {
          id: 'default',
          path: 'docs',
          routeBasePath: '/overview',
          sidebarPath: './sidebars/overview.ts',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themes: [
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        indexBlog: false,
        docsRouteBasePath: [
          '/overview',
          '/management-api',
          '/application-api',
          '/replication-api',
          '/crowdyjs',
          '/crowdycpp',
          '/crowdypy',
          '/unreal-sdk',
          '/management-ui',
          '/build-a-game',
          '/releases',
          '/exec',
          '/game-kit',
        ],
        docsDir: [
          'docs',
          'docs-management-api',
          'docs-game-api',
          'docs-udp-api',
          'docs-crowdyjs',
          'docs-crowdycpp',
          'docs-crowdypy',
          'docs-unreal-sdk',
          'docs-management-ui',
          'docs-build-a-game',
          'docs-releases',
          'docs-exec',
          'docs-game-kit',
        ],
        searchResultLimits: 10,
        searchResultContextMaxLength: 60,
      },
    ],
  ],

  plugins: [
    // -------- Per-project docs instances (multi-instance plugin-content-docs) --------
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'mgmt-api',
        path: 'docs-management-api',
        routeBasePath: '/management-api',
        sidebarPath: './sidebars/mgmtApi.ts',
        sidebarItemsGenerator: referenceSidebarItems,
        exclude: referenceExclude,
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'game-api',
        path: 'docs-game-api',
        // "Game API" became "Application API" on 2026-11-22 (cks-biz BIZ-039 Q5); the old
        // paths redirect (createRedirects below).
        routeBasePath: '/application-api',
        sidebarPath: './sidebars/gameApi.ts',
        sidebarItemsGenerator: referenceSidebarItems,
        exclude: referenceExclude,
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'replication-api',
        path: 'docs-udp-api',
        routeBasePath: '/replication-api',
        sidebarPath: './sidebars/udpApi.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'exec',
        path: 'docs-exec',
        routeBasePath: '/exec',
        sidebarPath: './sidebars/exec.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'game-kit',
        path: 'docs-game-kit',
        routeBasePath: '/game-kit',
        sidebarPath: './sidebars/gameKit.ts',
      },
    ],
    // The Minecraft server docs instance is off while its only page is a draft (2026-11-04): the
    // page links the private mod repository's releases and describes features that are not
    // publicly released, and an instance with no published page fails the build. Restore this
    // block with the navbar item and footer column when docs-minecraft/intro.md goes public.
    // [
    //   '@docusaurus/plugin-content-docs',
    //   {
    //     id: 'minecraft',
    //     path: 'docs-minecraft',
    //     routeBasePath: '/minecraft',
    //     sidebarPath: './sidebars/minecraft.ts',
    //   },
    // ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'crowdyjs',
        path: 'docs-crowdyjs',
        routeBasePath: '/crowdyjs',
        sidebarPath: './sidebars/crowdyjs.ts',
        sidebarItemsGenerator: referenceSidebarItems,
        exclude: referenceExclude,
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'crowdycpp',
        path: 'docs-crowdycpp',
        routeBasePath: '/crowdycpp',
        sidebarPath: './sidebars/crowdycpp.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'crowdypy',
        path: 'docs-crowdypy',
        routeBasePath: '/crowdypy',
        sidebarPath: './sidebars/crowdypy.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'unreal-sdk',
        path: 'docs-unreal-sdk',
        routeBasePath: '/unreal-sdk',
        sidebarPath: './sidebars/unrealSdk.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'mgmt-ui',
        path: 'docs-management-ui',
        routeBasePath: '/management-ui',
        sidebarPath: './sidebars/mgmtUi.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'build-a-game',
        path: 'docs-build-a-game',
        routeBasePath: '/build-a-game',
        sidebarPath: './sidebars/buildAGame.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'releases',
        path: 'docs-releases',
        routeBasePath: '/releases',
        sidebarPath: './sidebars/releases.ts',
      },
    ],

    // -------- Client-side redirects for moved and deleted pages --------
    // See the notes on `unrealSdkRedirects` and `legacyEngineRedirects` at the top: the
    // Unreal map lists redirects whose targets may not exist yet, so it is applied per
    // existing route instead of as a static list the plugin would validate and refuse.
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: [...legacyEngineRedirects, ...movedPageRedirects],
        createRedirects(existingPath: string) {
          const from = unrealSdkRedirects
            .filter((r) => r.to === existingPath)
            .map((r) => r.from);
          // The second copy of each GraphQL overview isn't published (src/referenceSidebar.ts).
          if (existingPath.endsWith('/reference/graphql-overview')) {
            from.push(existingPath.replace(/graphql-overview$/, 'graphql/graphql-overview'));
          }
          // Every page of the Application API's section answers on its old /game-api path too.
          if (existingPath === '/application-api' || existingPath.startsWith('/application-api/')) {
            from.push(
              ...[existingPath, ...from].map((path) => path.replace(/^\/application-api/, '/game-api')),
            );
          }
          return from.length ? from : undefined;
        },
      },
    ],

    // -------- Vendored Klee (Blueprint renderer) --------
    // Aliases `@vendor/klee` to vendor/klee/src/klee.ts and strips its `/// #if DEBUG_UI`
    // blocks, so the TypeScript source is compiled by this site's bundler and never by
    // `tsc` (it is not strict-clean). See vendor/klee/VENDORED.md.
    './src/plugins/klee-vendor',

    // -------- The served text files link this build's own site --------
    // static/llms.txt and the Unreal SDK helpers are committed with prod's origin; on dev and
    // test the copies in the build link that tier's site instead.
    ['./src/plugins/tier-origin', {prodUrl: DOCS_TIERS.prod.url}],

    // -------- GraphQL schema reference generators (nested into host instance) --------
    // Each call generates Markdown into the host docs instance's `reference/graphql/` folder
    // at build time. We commit the generated output, so it shows up in `git status` after
    // a build; that is intentional and matches the @graphql-markdown/docusaurus default.
    [
      '@graphql-markdown/docusaurus',
      {
        id: 'gql-mgmt',
        schema: managementSchema,
        rootPath: './docs-management-api',
        baseURL: 'reference/graphql',
        homepage: './docs-management-api/reference/graphql-overview.md',
        loaders: {
          GraphQLFileLoader: '@graphql-tools/graphql-file-loader',
        },
      },
    ],
    [
      '@graphql-markdown/docusaurus',
      {
        id: 'gql-game',
        schema: gameSchema,
        rootPath: './docs-game-api',
        baseURL: 'reference/graphql',
        homepage: './docs-game-api/reference/graphql-overview.md',
        loaders: {
          GraphQLFileLoader: '@graphql-tools/graphql-file-loader',
        },
      },
    ],
    [
      '@graphql-markdown/docusaurus',
      {
        id: 'gql-crowdyjs',
        schema: crowdyJsSchema,
        rootPath: './docs-crowdyjs',
        baseURL: 'reference/graphql',
        homepage: './docs-crowdyjs/reference/graphql-overview.md',
        loaders: {
          GraphQLFileLoader: '@graphql-tools/graphql-file-loader',
        },
      },
    ],
  ],

  themeConfig: {
    image: 'img/favicon.svg',
    colorMode: {
      respectPrefersColorScheme: true,
    },
    // THE TIER HAS TO BE VISIBLE, because a dev docs site that looks identical to prod is
    // a support incident waiting to happen: somebody reads a page describing unreleased
    // behaviour, believes it, and files a bug against production. Two markings, chosen so
    // that neither one alone has to carry it.
    //
    // The bar is `isCloseable: false` -- a banner a reader dismisses once and never sees
    // again is a banner that is absent for every page after the first, which is the same
    // failure as not having one. The navbar title carries the tier too, because that is
    // what stays on screen after the bar scrolls away and what appears in a screenshot
    // pasted into a bug report.
    //
    // Prod gets NEITHER, and that absence is load-bearing: it is what makes the marking on
    // the other two mean something. See the tier table at the top of this file.
    ...(site.banner
      ? {
          announcementBar: {
            id: `cks-docs-tier-${docsTier}`,
            content: site.banner,
            backgroundColor: site.bannerBackground!,
            textColor: '#ffffff',
            isCloseable: false,
          },
        }
      : {}),
    navbar: {
      title: site.label ? `Docs · ${site.label}` : 'Docs',
      logo: {
        alt: 'Crowded Kingdoms',
        src: 'img/wordmark.svg',
        srcDark: 'img/wordmark-dark.svg',
        height: 32,
      },
      items: [
        {to: '/overview/intro', label: 'Overview', position: 'left'},
        {
          type: 'dropdown',
          label: 'APIs',
          position: 'left',
          items: [
            {
              type: 'docSidebar',
              docsPluginId: 'mgmt-api',
              sidebarId: 'sidebar',
              label: 'Management API',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'game-api',
              sidebarId: 'sidebar',
              label: 'Application API',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'replication-api',
              sidebarId: 'sidebar',
              label: 'Replication API',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'exec',
              sidebarId: 'sidebar',
              label: 'ck-exec (preview)',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'game-kit',
              sidebarId: 'sidebar',
              label: 'Game Kit (preview)',
            },
          ],
        },
        {
          type: 'docSidebar',
          docsPluginId: 'mgmt-ui',
          sidebarId: 'sidebar',
          position: 'left',
          label: 'Portal',
        },
        // The Minecraft server page is a draft (2026-11-04): it links the private mod repository's
        // releases and describes features that are not publicly released, so it has no navbar
        // item or footer link until it is public. See docs-minecraft/intro.md.
        {
          type: 'dropdown',
          label: 'SDKs',
          position: 'left',
          items: [
            {
              type: 'docSidebar',
              docsPluginId: 'crowdyjs',
              sidebarId: 'sidebar',
              label: 'CrowdyJS',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'crowdycpp',
              sidebarId: 'sidebar',
              label: 'CrowdyCPP',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'crowdypy',
              sidebarId: 'sidebar',
              label: 'CrowdyPy',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'unreal-sdk',
              sidebarId: 'sidebar',
              label: 'Unreal SDK',
            },
            {
              type: 'docSidebar',
              docsPluginId: 'build-a-game',
              sidebarId: 'sidebar',
              label: 'Build a game',
            },
          ],
        },
        {to: '/releases/intro', label: 'Changelog', position: 'right'},
        {
          href: 'https://discord.gg/x7tMKGwHf',
          label: 'Discord',
          position: 'right',
        },
        // Drawn after search and the theme switch by theme/Navbar/Content (matched on the class).
        {
          href: 'https://studio.crowdedkingdoms.com',
          label: 'Get API access',
          position: 'right',
          className: 'navbar__cta',
        },
      ],
    },
    footer: {
      style: 'light',
      links: [
        {
          title: 'APIs',
          items: [
            {label: 'Management API', to: '/management-api/intro'},
            {label: 'Application API', to: '/application-api/intro'},
            {label: 'Replication API', to: '/replication-api/intro'},
            {label: 'ck-exec (preview)', to: '/exec/intro'},
            {label: 'Game Kit (preview)', to: '/game-kit/intro'},
          ],
        },
        {
          title: 'SDKs',
          items: [
            {label: 'CrowdyJS', to: '/crowdyjs/intro'},
            {label: 'CrowdyCPP', to: '/crowdycpp/intro'},
            {label: 'CrowdyPy', to: '/crowdypy/intro'},
            {label: 'Build a game', to: '/build-a-game/intro'},
            {label: 'Unreal SDK', to: '/unreal-sdk/intro'},
          ],
        },
        {
          title: 'Portal',
          items: [
            {label: 'Management UI', to: '/management-ui/intro'},
            {label: 'Connecting game clients', to: '/management-ui/client-integration'},
            {label: 'Create your first app', to: '/management-ui/create-your-first-app'},
            {label: 'Shared platform apps', to: '/management-ui/environments'},
          ],
        },
        {
          title: 'Changelog and support',
          items: [
            {label: 'Changelog', to: '/releases/intro'},
            {
              label: 'Discord',
              href: 'https://discord.gg/x7tMKGwHf',
            },
            {
              label: 'Portal app',
              href: 'https://studio.crowdedkingdoms.com',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Crowded Kingdom Studios, Inc.`,
    },
    prism: {
      theme: ckPrismTheme,
      darkTheme: ckPrismTheme,
      additionalLanguages: ['bash', 'graphql', 'yaml', 'typescript', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
