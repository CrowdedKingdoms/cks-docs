import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import styles from './index.module.css';

/** Line icons (24 x 24, stroked) used on this page. */
const ICONS = {
  "search": "M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0",
  "book": "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  "box": "M12 2 2 7.5v10L12 23l10-5.5v-10L12 2ZM2 7.5l10 5.4 10-5.4M12 13v10",
  "bot": "M12 3v4M10 3h2M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2M8 12v3m8-3v3M1 12v3m22-3v3",
  "key": "M13 12a5.7 5.7 0 1 0-1-2L2 20v2h5v-3h3v-3Z",
  "signal": "M5 9a4 4 0 0 0 0 6M19 9a4 4 0 0 1 0 6M3 5a10 10 0 0 0 0 14M21 5a10 10 0 0 1 0 14M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  "stack": "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  "grid": "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "chat": "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.1A8 8 0 1 1 21 12Z"
} as const;

type IconName = keyof typeof ICONS;

function Icon({name, className}: {name: IconName; className?: string}): ReactNode {
  return (
    <svg className={className ?? styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={ICONS[name]} />
    </svg>
  );
}

type Item = {title: string; description: string; to: string; icon: IconName; external?: boolean};

type Sdk = {
  title: string;
  language: string;
  tone: string;
  description: string;
  intro: string;
  guide: {label: string; to: string};
  logo: ReactNode;
};

const startHere: Item[] = [
  {
    title: 'Platform overview',
    description: 'How the Management, Application, and Replication APIs fit together.',
    to: '/overview/intro',
    icon: 'book',
  },
  {
    title: 'Quickstart',
    description: 'Build a collaborative canvas game step by step.',
    to: '/build-a-game/intro',
    icon: 'box',
  },
  {
    title: 'For AI agents',
    description:
      'The fastest path for an AI agent or backend integrator: the schema, conventions, and common workflows.',
    to: '/overview/for-ai-agents',
    icon: 'bot',
  },
  {
    title: 'Authentication',
    description: 'Email and password or magic link sign-in, session tokens, and app-scoped access.',
    to: '/management-api/authentication',
    icon: 'key',
  },
];

const sdks: Sdk[] = [
  {
    title: 'CrowdyJS SDK',
    language: 'TypeScript',
    tone: styles.ts,
    description: 'A typed TypeScript SDK for building browser-based Crowded Kingdoms experiences.',
    intro: '/crowdyjs/intro',
    guide: {label: 'SDK guide', to: '/crowdyjs/readme'},
    logo: (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"> <rect x="2" y="2" width="36" height="36" rx="3" fill="currentColor" /> <text fill="white" stroke="none" fontFamily="Arial" fontWeight="bold" x="9" y="33" fontSize="20"> TS </text></svg>
    ),
  },
  {
    title: 'CrowdyPy SDK',
    language: 'Python',
    tone: styles.py,
    description: 'A Python SDK with async and blocking clients and native UDP replication.',
    intro: '/crowdypy/intro',
    guide: {label: 'Quick start', to: '/crowdypy/quick-start'},
    logo: (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"> <path fill="#3677a9" stroke="none" d="M20 2C9 2 10 6 10 11h11v2H6c-6 0-7 17 0 17h3v-6q0-5 6-5h10q5 0 5-5V7q0-5-10-5M16 6a2 2 0 1 1 0 4 2 2 0 1 1 0-4" fillRule="evenodd" /> <path transform="rotate(180 20 20)" fill="#ffcc40" stroke="none" d="M20 2C9 2 10 6 10 11h11v2H6c-6 0-7 17 0 17h3v-6q0-5 6-5h10q5 0 5-5V7q0-5-10-5M16 6a2 2 0 1 1 0 4 2 2 0 1 1 0-4" fillRule="evenodd" /></svg>
    ),
  },
  {
    title: 'CrowdyCPP SDK',
    language: 'C++',
    tone: styles.cpp,
    description:
      'A portable C++ SDK for native games on Linux, Windows, and macOS, with direct UDP replication.',
    intro: '/crowdycpp/intro',
    guide: {label: 'Quick start', to: '/crowdycpp/quick-start'},
    logo: (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"> <path d="M20 2 36 11v18l-16 9-16-9V11Z" fill="currentColor" /> <text fill="white" stroke="none" fontSize="15" x="6" y="25" fontWeight="bold"> C++ </text></svg>
    ),
  },
  {
    title: 'Unreal SDK',
    language: 'Unreal Engine',
    tone: styles.ue,
    description: 'Native Unreal Engine integration for the Management, Application, and Replication APIs.',
    intro: '/unreal-sdk/intro',
    guide: {label: 'Quickstart', to: '/unreal-sdk/quickstart'},
    logo: (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"> <circle cx="20" cy="20" r="18" /> <path fill="currentColor" stroke="none" d="M6 20Q10 10 18 8Q14 13 15 16v10q3 4 7 0V13l7-4q-2 4-2 8l5-3q-4 4-4 8v5l3-1-6 6-3-3-5 3-8-4q2-1 1-9-2-1-4 1" /></svg>
    ),
  },
];

const buildMore: Item[] = [
  {
    title: 'Application API',
    description: 'Create and manage worlds, actors, avatars, chunks, and real-time state.',
    to: '/application-api/intro',
    icon: 'box',
  },
  {
    title: 'Replication API',
    description: 'Connect native clients directly to Crowded Kingdoms replication infrastructure.',
    to: '/replication-api/intro',
    icon: 'signal',
  },
  {
    title: 'ck-exec (preview)',
    description: 'Write your game’s server code in Rust, deploy it with your app, and let the platform run it.',
    to: '/exec/intro',
    icon: 'stack',
  },
  {
    title: 'Game Kit (preview)',
    description: 'Ready-made server code and client modules for matchmaking, sessions, NPCs, leaderboards, and more.',
    to: '/game-kit/intro',
    icon: 'grid',
  },
];

const operate: Item[] = [
  {
    title: 'Management API',
    description:
      'Organizations, applications, access, and billing: a surface of the one Crowded Kingdoms API.',
    to: '/management-api/intro',
    icon: 'stack',
  },
  {
    title: 'Management portal',
    description: 'Web portal for org dashboards, apps on the shared platform, and billing.',
    to: '/management-ui/intro',
    icon: 'grid',
  },
  {
    title: 'Shared environment and billing',
    description: 'Shared platform billing, the free tier, usage limits, and spend caps.',
    to: '/management-api/shared-environment',
    icon: 'key',
  },
];

const support: Item[] = [
  {
    title: 'Changelog',
    description: 'Notable API and SDK changes, newest first.',
    to: '/releases/intro',
    icon: 'book',
  },
  {
    title: 'Discord',
    description: 'Community support, questions, and product updates.',
    to: 'https://discord.gg/x7tMKGwHf',
    icon: 'chat',
    external: true,
  },
];

function ItemLink({item, className}: {item: Item; className: string}): ReactNode {
  const body = (
    <>
      <Icon name={item.icon} className={styles.itemIcon} />
      <div>
        <b>{item.title}</b>
        <p>{item.description}</p>
      </div>
    </>
  );
  return item.external ? (
    <a className={className} href={item.to} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <Link className={className} to={item.to}>
      {body}
    </Link>
  );
}

/** Opens the header search: the box in the navbar is the site's one search. */
function openSearch(): void {
  const input = document.querySelector<HTMLInputElement>('.navbar__search-input');
  if (input) {
    input.focus();
    input.scrollIntoView({block: 'nearest'});
  }
}

function Hero(): ReactNode {
  return (
    <section className={styles.hero}>
      <p className={styles.chip}>Early access</p>
      <Heading as="h1" className={styles.heroTitle}>
        Build on <span>Crowded Kingdoms</span>
      </Heading>
      <p className={styles.sub}>
        APIs and SDKs for massive real-time worlds, shared state, and spatial replication.
      </p>
      <button type="button" className={styles.bigSearch} onClick={openSearch}>
        <Icon name="search" className={styles.bigSearchIcon} />
        <span>
          Search <span className={styles.long}>guides, SDKs, APIs, and error codes</span>
          <span className={styles.short}>the docs</span>…
        </span>
        <kbd>⌘ K</kbd>
      </button>
      <div className={styles.ctas}>
        <Link className={`${styles.cta} ${styles.primary}`} to="/build-a-game/intro">
          Start building
        </Link>
        <Link className={styles.cta} to="/overview/intro">
          Read the overview
        </Link>
        <Link className={styles.cta} href="https://studio.crowdedkingdoms.com">
          Get API access
        </Link>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title="Crowded Kingdoms Docs"
      description="APIs and SDKs for massive real-time worlds, shared state, and spatial replication. Start building on Crowded Kingdoms.">
      <main className={styles.home}>
        <Hero />
        <div className={styles.wrap}>
          <section className={styles.part} id="start-here" aria-labelledby="start-here-heading">
            <Heading as="h2" id="start-here-heading">
              Start here
            </Heading>
            <div className={styles.grid2}>
              {startHere.map((item) => (
                <ItemLink key={item.to} item={item} className={styles.run} />
              ))}
            </div>
          </section>
          <section className={`${styles.part} ${styles.build}`} id="build" aria-labelledby="build-heading">
            <Heading as="h2" id="build-heading">
              Build
            </Heading>
            <div className={styles.sdks}>
              {sdks.map((sdk) => (
                <div key={sdk.intro} className={styles.sdk}>
                  <Link className={styles.sdkMain} to={sdk.intro}>
                    <div>
                      <span className={sdk.tone}>{sdk.logo}</span>
                      <div>
                        <h3>{sdk.title}</h3>
                        <small>{sdk.language}</small>
                      </div>
                    </div>
                    <p>{sdk.description}</p>
                  </Link>
                  <div className={styles.sdkFoot}>
                    <Link to={sdk.intro}>Introduction</Link>
                    <Link to={sdk.guide.to}>{sdk.guide.label}</Link>
                  </div>
                </div>
              ))}
            </div>
            <div className={`${styles.grid2} ${styles.after}`}>
              {buildMore.map((item) => (
                <ItemLink key={item.to} item={item} className={styles.run} />
              ))}
            </div>
          </section>
          <div className={styles.rows}>
            <section id="operate" aria-labelledby="operate-heading">
              <Heading as="h2" id="operate-heading">
                Operate
              </Heading>
              {operate.map((item) => (
                <ItemLink key={item.to} item={item} className={styles.row} />
              ))}
            </section>
            <section id="resources" aria-labelledby="resources-heading">
              <Heading as="h2" id="resources-heading">
                Changelog and support
              </Heading>
              {support.map((item) => (
                <ItemLink key={item.to} item={item} className={styles.row} />
              ))}
            </section>
          </div>
        </div>
      </main>
    </Layout>
  );
}
