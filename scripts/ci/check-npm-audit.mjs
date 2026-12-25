#!/usr/bin/env node
/**
 * Dependency security audit gate for cks-docs (`npm audit`, high/critical).
 *
 *   node scripts/ci/check-npm-audit.mjs --self-test
 *   node scripts/ci/check-npm-audit.mjs
 *
 * WHY THIS WRAPPER EXISTS OVER BARE `npm audit --audit-level=high`:
 * Every high and critical advisory MUST fail CI unless an explicit, narrowly
 * scoped, time-bounded waiver in `WAIVERS` below matches EVERY constraint:
 *   1. Fail-closed on audit errors: if `npm audit --json` returns an `error`
 *      object or lacks a valid `vulnerabilities` map, CI fails immediately
 *      (never passes open when `WAIVERS` is empty).
 *   2. Exact package name, maximum severity (`critical` is never waived here),
 *      exact pinned `allowedVersions` and per-path `allowedNodeVersions` in
 *      `package-lock.json`, and exact pinned high-severity advisory URLs
 *      (`allowedAdvisories`): any newly disclosed high advisory on the waived
 *      package fails CI.
 *   3. Exact FULL consumer paths verified directly against `package-lock.json`
 *      (not stripped basenames): if any other package in the tree depends on the
 *      waived package, CI fails.
 *   4. Non-empty `nodes` matching exact `allowedNodes`.
 *   5. Transitive propagation is accepted ONLY when a high-severity package has
 *      NO direct high/critical advisory of its own, NO dangling or cyclic `via`
 *      references, severity within the waived root's `maxSeverity`, and EVERY
 *      high/critical `via` entry resolves exclusively to validated waived root
 *      package(s).
 *   6. Hard review date (`reviewBy`): an expired waiver fails CI.
 *   7. Stale-waiver check: once upstream ships a fix and `npm audit` no longer
 *      reports the waived package at high+, CI fails until the waiver is deleted.
 *
 * Putting `|| echo` on `npm audit` hides every future high/critical advisory;
 * this gate keeps EVERY other high/critical advisory blocking while honestly
 * tracking a verified upstream breaking-API blocker.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..');

const SEVERITY_RANK = {
  info: 0,
  low: 1,
  moderate: 2,
  high: 3,
  critical: 4,
};

/**
 * Narrowly scoped upstream-blocked waivers. Keep empty whenever possible.
 */
export const WAIVERS = [
  {
    package: 'domutils',
    maxSeverity: 'high',
    allowedVersions: ['3.2.2', '2.8.0'],
    allowedNodeVersions: {
      'node_modules/domutils': '3.2.2',
      'node_modules/renderkid/node_modules/domutils': '2.8.0',
    },
    onlyDependedOnByPaths: [
      'node_modules/@easyops-cn/docusaurus-search-local/node_modules/cheerio',
      'node_modules/@easyops-cn/docusaurus-search-local/node_modules/htmlparser2',
      'node_modules/cheerio',
      'node_modules/cheerio-select',
      'node_modules/css-select',
      'node_modules/htmlparser2',
      'node_modules/renderkid/node_modules/css-select',
      'node_modules/renderkid/node_modules/htmlparser2',
    ],
    allowedNodes: [
      'node_modules/domutils',
      'node_modules/renderkid/node_modules/domutils',
    ],
    allowedAdvisories: [
      'https://github.com/advisories/GHSA-42h4-gpjh-8xhf',
      'https://github.com/advisories/GHSA-67qx-9g9r-35qr',
    ],
    reviewBy: '2027-02-15',
    reason:
      'OI-2026-12-23-001: domutils <= 4.0.2 has two high advisories ' +
      '(GHSA-42h4-gpjh-8xhf, GHSA-67qx-9g9r-35qr) fixed only in domutils >= 4.1.0 ' +
      '(no 3.x or 2.x backport exists on npm). domutils@4.x removed the domhandler ' +
      're-exports (isTag, isText, etc.), breaking cheerio-select@2.1.0 (used by ' +
      '@easyops-cn/docusaurus-search-local@0.55.3 and @docusaurus/plugin-content-blog@3.10.2) ' +
      'and renderkid@3.0.0 (used by @docusaurus/core@3.10.2 via html-webpack-plugin) ' +
      'at build time with TypeError: adapter.isTag is not a function. domutils runs ' +
      'strictly at CI build time on repository-owned Markdown/HTML and is never ' +
      'shipped in build/. Remove once upstream consumers support domutils@4.1.x ' +
      'or domutils backports fixes to 3.x/2.x.',
  },
];

/**
 * Returns every full `package-lock.json` package path that declares a
 * dependency (runtime, optional, peer, or dev) on `targetPkg`.
 */
export function lockfileConsumerPathsOf(lockfile, targetPkg) {
  const consumers = new Set();
  const packages = lockfile?.packages ?? {};
  for (const [pkgPath, meta] of Object.entries(packages)) {
    if (!meta || typeof meta !== 'object') continue;
    const allDeps = {
      ...(meta.dependencies ?? {}),
      ...(meta.optionalDependencies ?? {}),
      ...(meta.devDependencies ?? {}),
      ...(meta.peerDependencies ?? {}),
    };
    if (!(targetPkg in allDeps)) continue;
    consumers.add(pkgPath === '' ? '<root>' : pkgPath);
  }
  return [...consumers].sort();
}

export function evaluateAudit(
  auditReport,
  lockfile,
  waivers = WAIVERS,
  nowMs = Date.now(),
) {
  // Fail closed: npm audit error payloads (e.g., E503, ENOLOCK) write valid JSON
  // containing `{ error: { code, summary } }` and no `vulnerabilities` map.
  if (!auditReport || typeof auditReport !== 'object') {
    return {
      ok: false,
      errors: ['npm audit returned an unreadable or empty payload'],
      waived: [],
      waivedTransitive: [],
    };
  }
  if (auditReport.error) {
    const code = auditReport.error.code ?? 'UNKNOWN';
    const summary = auditReport.error.summary ?? String(auditReport.error);
    return {
      ok: false,
      errors: [`npm audit failed (${code}): ${summary}`],
      waived: [],
      waivedTransitive: [],
    };
  }
  if (
    !auditReport.vulnerabilities ||
    typeof auditReport.vulnerabilities !== 'object' ||
    Array.isArray(auditReport.vulnerabilities)
  ) {
    return {
      ok: false,
      errors: ['npm audit payload is missing a valid vulnerabilities map'],
      waived: [],
      waivedTransitive: [],
    };
  }
  if (
    !lockfile ||
    typeof lockfile !== 'object' ||
    !lockfile.packages ||
    typeof lockfile.packages !== 'object' ||
    Array.isArray(lockfile.packages)
  ) {
    return {
      ok: false,
      errors: ['package-lock.json is missing a valid packages map'],
      waived: [],
      waivedTransitive: [],
    };
  }

  const errors = [];
  const waived = [];
  const waivedTransitive = [];
  const validatedWaivedRoots = new Map();
  const seenWaiverTargets = new Set();
  const waiverByPkg = new Map(waivers.map((w) => [w.package, w]));
  const vulns = auditReport.vulnerabilities;
  const packages = lockfile.packages;

  // Validate severities up front so malformed entries always fail closed.
  for (const [pkg, info] of Object.entries(vulns)) {
    if (!info || typeof info !== 'object' || !(info.severity in SEVERITY_RANK)) {
      errors.push(
        `malformed vulnerability entry for '${pkg}': unrecognized severity '${info?.severity}'`,
      );
    }
  }
  if (errors.length > 0) {
    return { ok: false, errors, waived, waivedTransitive };
  }

  // Phase 1: Validate directly waived root packages before considering any
  // transitive propagation.
  for (const [pkg, info] of Object.entries(vulns)) {
    const rank = SEVERITY_RANK[info.severity];
    if (rank < SEVERITY_RANK.high) continue;

    const waiver = waiverByPkg.get(pkg);
    if (!waiver) continue;
    seenWaiverTargets.add(pkg);

    const maxRank = SEVERITY_RANK[waiver.maxSeverity] ?? -1;
    if (rank > maxRank) {
      errors.push(
        `waiver for '${pkg}' allows up to ${waiver.maxSeverity}, but found ${info.severity}`,
      );
      continue;
    }

    const reviewDeadline = /^\d{4}-\d{2}-\d{2}$/.test(waiver.reviewBy ?? '')
      ? Date.parse(`${waiver.reviewBy}T23:59:59Z`)
      : Number.NaN;
    if (!Number.isFinite(reviewDeadline) || nowMs > reviewDeadline) {
      errors.push(
        `waiver for '${pkg}' expired on ${waiver.reviewBy}; re-verify upstream or fix it`,
      );
      continue;
    }

    const actualConsumerPaths = lockfileConsumerPathsOf(lockfile, pkg);
    const allowedConsumerPaths = new Set(waiver.onlyDependedOnByPaths);
    const unexpectedConsumers = actualConsumerPaths.filter(
      (c) => !allowedConsumerPaths.has(c),
    );
    if (actualConsumerPaths.length === 0 || unexpectedConsumers.length > 0) {
      errors.push(
        `waiver for '${pkg}' refused: unexpected consumer path(s) in package-lock.json: ${
          unexpectedConsumers.length > 0
            ? unexpectedConsumers.join(', ')
            : '<none>'
        }`,
      );
      continue;
    }

    const nodes = Array.isArray(info.nodes) ? info.nodes : [];
    const allowedNodes = new Set(waiver.allowedNodes);
    const unexpectedNodes = nodes.filter((n) => !allowedNodes.has(n));
    if (nodes.length === 0 || unexpectedNodes.length > 0) {
      errors.push(
        `waiver for '${pkg}' refused: unexpected install location(s): ${
          unexpectedNodes.length > 0 ? unexpectedNodes.join(', ') : '<empty>'
        }`,
      );
      continue;
    }

    const allowedVersions = new Set(waiver.allowedVersions);
    const allowedNodeVersions = waiver.allowedNodeVersions ?? null;
    const badVersions = nodes
      .map((n) => [n, packages[n]?.version ?? '<missing>'])
      .filter(([n, ver]) => {
        if (!allowedVersions.has(ver)) return true;
        if (allowedNodeVersions && allowedNodeVersions[n] !== ver) return true;
        return false;
      });
    if (badVersions.length > 0) {
      errors.push(
        `waiver for '${pkg}' refused: unexpected installed version(s): ${badVersions
          .map(([n, ver]) => `${n}@${ver}`)
          .join(', ')}`,
      );
      continue;
    }

    const allowedAdvisories = new Set(waiver.allowedAdvisories);
    const viaList = Array.isArray(info.via) ? info.via : [];
    const badVia = [];
    const highVia = [];
    for (const v of viaList) {
      if (v && typeof v === 'object') {
        if (!(v.severity in SEVERITY_RANK)) {
          badVia.push(`unrecognized severity '${v.severity}'`);
          continue;
        }
        if (SEVERITY_RANK[v.severity] >= SEVERITY_RANK.high) {
          highVia.push(v);
        }
      } else if (typeof v === 'string') {
        const dep = vulns[v];
        if (!dep) {
          badVia.push(`dangling via '${v}'`);
        } else if (SEVERITY_RANK[dep.severity] >= SEVERITY_RANK.high) {
          badVia.push(`high+ transitive via '${v}'`);
        }
      } else {
        badVia.push('malformed via entry');
      }
    }
    if (badVia.length > 0) {
      errors.push(
        `waiver for '${pkg}' refused: unexpected via entry(ies): ${badVia.join(', ')}`,
      );
      continue;
    }

    const unpinnedAdvisories = highVia
      .map((v) => v.url ?? String(v.source ?? '<unknown>'))
      .filter((id) => !allowedAdvisories.has(id));
    if (highVia.length === 0 || unpinnedAdvisories.length > 0) {
      errors.push(
        `waiver for '${pkg}' refused: unpinned high/critical advisory(ies): ${
          unpinnedAdvisories.length > 0
            ? unpinnedAdvisories.join(', ')
            : '<none in via>'
        }`,
      );
      continue;
    }

    validatedWaivedRoots.set(pkg, waiver);
    waived.push({
      package: pkg,
      severity: info.severity,
      range: info.range ?? 'unknown',
      nodes,
      versions: nodes.map((n) => `${n}@${packages[n].version}`),
      consumers: actualConsumerPaths,
      advisories: highVia.length,
      reviewBy: waiver.reviewBy,
      reason: waiver.reason,
    });
  }

  // Phase 2: Resolve transitive high/critical packages. A transitive package
  // passes ONLY when it has no direct high/critical advisory of its own and
  // every high/critical `via` chain terminates exclusively at validated waived
  // root package(s).
  const transitiveMemo = new Map();

  function resolveTransitive(pkgName, visiting) {
    if (validatedWaivedRoots.has(pkgName)) {
      return { ok: true, roots: new Set([pkgName]) };
    }
    if (waiverByPkg.has(pkgName)) {
      return { ok: false, reason: `root waiver for '${pkgName}' failed validation` };
    }
    if (transitiveMemo.has(pkgName)) {
      return transitiveMemo.get(pkgName);
    }
    if (visiting.has(pkgName)) {
      return { ok: false, reason: `cycle detected in via chain at '${pkgName}'` };
    }

    const entry = vulns[pkgName];
    if (!entry || typeof entry !== 'object') {
      return { ok: false, reason: `missing vulnerability entry for '${pkgName}'` };
    }
    const viaList = Array.isArray(entry.via) ? entry.via : [];
    if (viaList.length === 0) {
      return { ok: false, reason: `empty via list for '${pkgName}'` };
    }

    visiting.add(pkgName);
    const inheritedRoots = new Set();
    let failureReason = null;

    for (const v of viaList) {
      if (v && typeof v === 'object') {
        if (!(v.severity in SEVERITY_RANK)) {
          failureReason = `unrecognized advisory severity '${v.severity}' on '${pkgName}'`;
          break;
        }
        if (SEVERITY_RANK[v.severity] >= SEVERITY_RANK.high) {
          const id = v.url ?? String(v.source ?? '<unknown>');
          failureReason = `direct unwaived ${v.severity} advisory ${id} on '${pkgName}'`;
          break;
        }
      } else if (typeof v === 'string') {
        const dep = vulns[v];
        if (!dep) {
          failureReason = `dangling via reference '${v}' from '${pkgName}'`;
          break;
        }
        if (SEVERITY_RANK[dep.severity] >= SEVERITY_RANK.high) {
          const sub = resolveTransitive(v, visiting);
          if (!sub.ok) {
            failureReason = `via '${v}': ${sub.reason}`;
            break;
          }
          for (const rootPkg of sub.roots) {
            inheritedRoots.add(rootPkg);
          }
        } else {
          // Defense in depth: ensure sub-high `via` does not hide a direct high+ advisory.
          const depVia = Array.isArray(dep.via) ? dep.via : [];
          const hiddenHigh = depVia.find(
            (dv) =>
              dv &&
              typeof dv === 'object' &&
              (SEVERITY_RANK[dv.severity] ?? -1) >= SEVERITY_RANK.high,
          );
          if (hiddenHigh) {
            failureReason = `sub-high via '${v}' carries direct ${hiddenHigh.severity} advisory`;
            break;
          }
        }
      } else {
        failureReason = `malformed via entry on '${pkgName}'`;
        break;
      }
    }

    visiting.delete(pkgName);

    if (failureReason) {
      const res = { ok: false, reason: failureReason };
      transitiveMemo.set(pkgName, res);
      return res;
    }

    if (inheritedRoots.size === 0) {
      const res = {
        ok: false,
        reason: `'${pkgName}' has ${entry.severity} severity without any waived high+ via root`,
      };
      transitiveMemo.set(pkgName, res);
      return res;
    }

    const entryRank = SEVERITY_RANK[entry.severity];
    for (const rootPkg of inheritedRoots) {
      const rootWaiver = validatedWaivedRoots.get(rootPkg);
      const maxRank = SEVERITY_RANK[rootWaiver.maxSeverity] ?? -1;
      if (entryRank > maxRank) {
        const res = {
          ok: false,
          reason: `'${pkgName}' has ${entry.severity} severity, exceeding maxSeverity ${rootWaiver.maxSeverity} of waived root '${rootPkg}'`,
        };
        transitiveMemo.set(pkgName, res);
        return res;
      }
    }

    const res = { ok: true, roots: inheritedRoots };
    transitiveMemo.set(pkgName, res);
    return res;
  }

  for (const [pkg, info] of Object.entries(vulns)) {
    const rank = SEVERITY_RANK[info.severity];
    if (rank < SEVERITY_RANK.high) continue;
    if (waiverByPkg.has(pkg)) continue;

    const resolved = resolveTransitive(pkg, new Set());
    if (!resolved.ok) {
      errors.push(
        `unwaived ${info.severity} advisory on '${pkg}' (range ${info.range ?? 'unknown'}): ${resolved.reason}`,
      );
      continue;
    }

    waivedTransitive.push({
      package: pkg,
      severity: info.severity,
      roots: [...resolved.roots].sort(),
    });
  }

  // Phase 3: Fail closed on stale waivers so removed/fixed advisories do not
  // leave dormant waivers behind.
  for (const waiver of waivers) {
    if (!seenWaiverTargets.has(waiver.package)) {
      errors.push(
        `stale waiver for '${waiver.package}': no high/critical advisory reported; remove the waiver`,
      );
    }
  }

  return { ok: errors.length === 0, errors, waived, waivedTransitive };
}

function runNpmAuditJson() {
  let stdout = '';
  try {
    stdout = execFileSync('npm', ['audit', '--json'], {
      cwd: REPO,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
  } catch (err) {
    // `npm audit --json` exits non-zero whenever any advisory exists, even while
    // writing valid JSON to stdout. Error payloads (`{ error: ... }`) are parsed
    // here and explicitly failed closed in `evaluateAudit`.
    stdout = err?.stdout ? String(err.stdout) : '';
    if (!stdout.trim()) {
      throw new Error(
        `npm audit --json produced no output: ${err?.stderr ? String(err.stderr).slice(0, 400) : err?.message}`,
      );
    }
  }
  return JSON.parse(stdout);
}

function selfTest() {
  const lockOk = {
    packages: {
      'node_modules/domutils': { version: '3.2.2' },
      'node_modules/renderkid/node_modules/domutils': { version: '2.8.0' },
      'node_modules/cheerio': { dependencies: { domutils: '^3.0.1' } },
      'node_modules/cheerio-select': { dependencies: { domutils: '^3.0.1' } },
      'node_modules/css-select': { dependencies: { domutils: '^3.0.1' } },
      'node_modules/htmlparser2': { dependencies: { domutils: '^3.0.1' } },
      'node_modules/renderkid/node_modules/css-select': {
        dependencies: { domutils: '^2.8.0' },
      },
      'node_modules/renderkid/node_modules/htmlparser2': {
        dependencies: { domutils: '^2.5.2' },
      },
      'node_modules/@easyops-cn/docusaurus-search-local/node_modules/cheerio': {
        dependencies: { domutils: '^3.2.2' },
      },
      'node_modules/@easyops-cn/docusaurus-search-local/node_modules/htmlparser2':
        {
          dependencies: { domutils: '^3.2.2' },
        },
    },
  };
  const domutilsHigh = {
    vulnerabilities: {
      'css-what': {
        severity: 'moderate',
        range: '<=6.2.1',
        nodes: ['node_modules/css-what'],
        via: [
          {
            source: 1,
            url: 'https://github.com/advisories/GHSA-4x64-245j-54h4',
            severity: 'moderate',
          },
        ],
      },
      domutils: {
        severity: 'high',
        range: '<=4.0.2',
        nodes: [
          'node_modules/domutils',
          'node_modules/renderkid/node_modules/domutils',
        ],
        via: [
          {
            source: 1254456,
            url: 'https://github.com/advisories/GHSA-42h4-gpjh-8xhf',
            severity: 'high',
          },
          {
            source: 1254538,
            url: 'https://github.com/advisories/GHSA-67qx-9g9r-35qr',
            severity: 'high',
          },
          {
            source: 1254457,
            url: 'https://github.com/advisories/GHSA-qx47-vpjg-465w',
            severity: 'moderate',
          },
        ],
      },
      htmlparser2: {
        severity: 'high',
        range: '3.4.0 - 10.1.0',
        nodes: ['node_modules/htmlparser2'],
        via: ['domutils'],
      },
      'css-select': {
        severity: 'high',
        range: '<=6.0.0',
        nodes: ['node_modules/css-select'],
        via: ['css-what', 'domutils'],
      },
      'cheerio-select': {
        severity: 'high',
        range: '>=1.0.0',
        nodes: ['node_modules/cheerio-select'],
        via: ['css-select', 'css-what', 'domutils'],
      },
      cheerio: {
        severity: 'high',
        range: '>=0.13.0',
        nodes: ['node_modules/cheerio'],
        via: ['cheerio-select', 'domutils', 'htmlparser2'],
      },
      renderkid: {
        severity: 'high',
        range: '>=2.0.5',
        nodes: ['node_modules/renderkid'],
        via: ['css-select', 'htmlparser2'],
      },
    },
  };

  const now = Date.parse('2026-12-23T13:00:00Z');
  const checks = [
    [
      'clean audit with no waivers passes',
      evaluateAudit({ vulnerabilities: {} }, lockOk, [], now).ok === true,
    ],
    [
      'fails closed on npm audit error payload even when waivers are empty',
      evaluateAudit(
        { error: { code: 'E503', summary: 'Service Unavailable' } },
        lockOk,
        [],
        now,
      ).ok === false,
    ],
    [
      'fails closed when vulnerabilities map is missing',
      evaluateAudit({}, lockOk, [], now).ok === false,
    ],
    [
      'fails closed when lockfile packages map is missing',
      evaluateAudit({ vulnerabilities: {} }, {}, [], now).ok === false,
    ],
    [
      'moderate advisory without waiver passes high+ gate',
      evaluateAudit(
        { vulnerabilities: { glob: { severity: 'moderate', nodes: [] } } },
        lockOk,
        [],
        now,
      ).ok === true,
    ],
    [
      'unwaived high advisory fails',
      evaluateAudit(
        {
          vulnerabilities: {
            ws: {
              severity: 'high',
              nodes: ['node_modules/ws'],
              via: [
                {
                  source: 99,
                  url: 'https://github.com/advisories/GHSA-xxxx-xxxx-xxxx',
                  severity: 'high',
                },
              ],
            },
          },
        },
        lockOk,
        [],
        now,
      ).ok === false,
    ],
    [
      'narrowly scoped domutils waiver and pure transitive consumers pass',
      evaluateAudit(domutilsHigh, lockOk, WAIVERS, now).ok === true,
    ],
    [
      'critical advisory on waived domutils fails',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            domutils: {
              ...domutilsHigh.vulnerabilities.domutils,
              severity: 'critical',
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'newly disclosed unpinned high advisory on domutils fails',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            domutils: {
              ...domutilsHigh.vulnerabilities.domutils,
              via: [
                ...domutilsHigh.vulnerabilities.domutils.via,
                {
                  source: 9999999,
                  url: 'https://github.com/advisories/GHSA-xxxx-xxxx-xxxx',
                  severity: 'high',
                },
              ],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'downgraded/unpinned domutils version in lockfile fails',
      evaluateAudit(
        domutilsHigh,
        {
          packages: {
            ...lockOk.packages,
            'node_modules/domutils': { version: '3.2.1' },
          },
        },
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'swapped domutils version between install locations fails (per-node version pin)',
      evaluateAudit(
        domutilsHigh,
        {
          packages: {
            ...lockOk.packages,
            'node_modules/domutils': { version: '2.8.0' },
          },
        },
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'unexpected consumer path depending on domutils fails (full path match)',
      evaluateAudit(
        domutilsHigh,
        {
          packages: {
            ...lockOk.packages,
            'node_modules/other-pkg': {
              dependencies: { domutils: '^3.2.2' },
            },
          },
        },
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'empty nodes array on waived domutils fails',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            domutils: {
              ...domutilsHigh.vulnerabilities.domutils,
              nodes: [],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'unexpected node_modules path for domutils fails',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            domutils: {
              ...domutilsHigh.vulnerabilities.domutils,
              nodes: ['node_modules/other/node_modules/domutils'],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'transitive consumer with its own direct high advisory fails closed',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            cheerio: {
              ...domutilsHigh.vulnerabilities.cheerio,
              via: [
                ...domutilsHigh.vulnerabilities.cheerio.via,
                {
                  source: 7777777,
                  url: 'https://github.com/advisories/GHSA-yyyy-yyyy-yyyy',
                  severity: 'high',
                },
              ],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'transitive consumer inheriting from both domutils and unwaived high package fails closed',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            'css-what': {
              severity: 'high',
              range: '<=6.2.1',
              nodes: ['node_modules/css-what'],
              via: [
                {
                  source: 8888888,
                  url: 'https://github.com/advisories/GHSA-zzzz-zzzz-zzzz',
                  severity: 'high',
                },
              ],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'high transitive entry with only moderate via (no waived root) fails closed',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            'phantom-high': {
              severity: 'high',
              range: '*',
              nodes: ['node_modules/phantom-high'],
              via: ['css-what'],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'critical transitive entry inheriting from high-only waiver fails closed',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            htmlparser2: {
              ...domutilsHigh.vulnerabilities.htmlparser2,
              severity: 'critical',
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'transitive cycle in via chain fails closed',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            'cycle-a': {
              severity: 'high',
              range: '*',
              nodes: ['node_modules/cycle-a'],
              via: ['cycle-b'],
            },
            'cycle-b': {
              severity: 'high',
              range: '*',
              nodes: ['node_modules/cycle-b'],
              via: ['cycle-a'],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'dangling via reference on transitive entry fails closed',
      evaluateAudit(
        {
          vulnerabilities: {
            ...domutilsHigh.vulnerabilities,
            'dangling-pkg': {
              severity: 'high',
              range: '*',
              nodes: ['node_modules/dangling-pkg'],
              via: ['nonexistent-pkg'],
            },
          },
        },
        lockOk,
        WAIVERS,
        now,
      ).ok === false,
    ],
    [
      'expired waiver fails',
      evaluateAudit(
        domutilsHigh,
        lockOk,
        WAIVERS,
        Date.parse('2027-02-16T00:00:00Z'),
      ).ok === false,
    ],
    [
      'stale waiver fails once upstream is clean',
      evaluateAudit({ vulnerabilities: {} }, lockOk, WAIVERS, now).ok === false,
    ],
  ];

  let failed = 0;
  for (const [name, passed] of checks) {
    console.log(`  ${passed ? 'ok  ' : 'FAIL'} ${name}`);
    if (!passed) failed += 1;
  }
  if (failed > 0) {
    console.error(`check-npm-audit self-test FAILED (${failed})`);
    return 1;
  }
  console.log('check-npm-audit self-test OK');
  return 0;
}

function main() {
  if (process.argv.includes('--self-test')) {
    process.exit(selfTest());
  }
  const lockfile = JSON.parse(
    readFileSync(join(REPO, 'package-lock.json'), 'utf8'),
  );
  const report = runNpmAuditJson();
  const result = evaluateAudit(report, lockfile);

  for (const w of result.waived) {
    console.log(
      `[npm-audit] waived (${w.severity}, ${w.advisories} pinned advisories, review by ${w.reviewBy}): ${w.versions.join(', ')}, consumers=[${w.consumers.join(', ')}]`,
    );
  }
  if (result.waivedTransitive.length > 0) {
    console.log(
      `[npm-audit] transitive (${result.waivedTransitive.length} package(s) inheriting exclusively from waived root(s)): ${result.waivedTransitive
        .map((t) => `${t.package}<-${t.roots.join('+')}`)
        .join(', ')}`,
    );
  }
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`[npm-audit] FAIL: ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `[npm-audit] OK: 0 unwaived high/critical advisories (${result.waived.length} narrowly-scoped root waiver(s), ${result.waivedTransitive.length} transitive)`,
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
