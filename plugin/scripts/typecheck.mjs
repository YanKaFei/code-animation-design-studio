#!/usr/bin/env node
/**
 * TYPECHECK GATE.
 *
 * ⚠ **THE PROBLEM THIS SOLVES: A CHECK THAT CANNOT RUN MUST NOT REPORT SUCCESS.**
 *
 * Running `tsc --noEmit` with no `tsconfig.json` makes `tsc` print its help text and **exit 0**. That is how a
 * "typecheck PASS" can be reported while **nothing was ever type-checked** — 659 real errors were hiding behind it,
 * because `react`, `remotion` and `@types/react` are absent and every JSX file therefore fails to resolve.
 *
 * This wrapper refuses that outcome:
 *
 *   - if a required module is missing  -> exit 2, `BUILD CHECK PENDING`, and it names the module
 *   - if `tsc` cannot start            -> exit 2, and it says why
 *   - if `tsc` reports errors          -> exit 1, with the error count
 *   - **exit 0 happens only when `tsc` actually ran and found nothing**
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const templateModules = path.join(root, 'templates', 'remotion', 'node_modules');

/**
 * The modules the `.tsx` layer genuinely needs. These are the template's declared runtime dependencies; they are
 * installed into a GENERATED project by `npm ci`, and are NOT vendored into the plugin.
 */
const REQUIRED_MODULES = [
  { id: 'react', why: 'every .tsx component imports it' },
  { id: 'remotion', why: 'Composition / useCurrentFrame and the whole renderer surface' },
  { id: '@types/react', why: 'JSX.IntrinsicElements; without it every element is implicitly any' },
];

const missing = REQUIRED_MODULES.filter((m) => {
  const candidates = [
    path.join(templateModules, ...m.id.split('/')),
    path.join(root, 'node_modules', ...m.id.split('/')),
  ];
  return !candidates.some((c) => existsSync(path.join(c, 'package.json')));
});

const tsconfig = path.join(root, 'tsconfig.json');
if (!existsSync(tsconfig)) {
  console.error('BUILD CHECK PENDING: plugin/tsconfig.json is missing, so tsc would check nothing.');
  process.exit(2);
}

if (missing.length) {
  console.error('BUILD CHECK PENDING — typecheck did NOT run, and this is NOT a pass.');
  console.error('');
  console.error('  Missing modules:');
  for (const m of missing) console.error(`    - ${m.id.padEnd(14)} (${m.why})`);
  console.error('');
  console.error('  These are the template\'s declared dependencies. Install them first:');
  console.error('    cd templates/remotion && npm ci');
  console.error('');
  console.error('  Without them, tsc reports ~659 errors that are all "cannot find module" / absent-JSX-types,');
  console.error('  which would look like a catastrophic type failure while actually being an uninstalled dependency.');
  console.error('  This gate refuses to conflate the two.');
  process.exit(2);
}

const tsc = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc');
if (!existsSync(tsc)) {
  console.error('BUILD CHECK PENDING: typescript is not installed at ' + tsc);
  process.exit(2);
}

const r = spawnSync(process.execPath, [tsc, '--noEmit', '--project', tsconfig], { encoding: 'utf8' });
if (r.error) {
  console.error('BUILD CHECK PENDING: tsc could not start — ' + r.error.message);
  process.exit(2);
}
const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
const errors = (out.match(/error TS\d+/g) ?? []).length;
if (r.status !== 0 || errors > 0) {
  console.error(`TYPECHECK FAILED — ${errors} error(s).`);
  console.error(out.split('\n').slice(0, 40).join('\n'));
  process.exit(1);
}
console.log('TYPECHECK PASS — tsc actually ran and reported 0 errors.');
console.log(`  config: ${path.relative(root, tsconfig)}`);
console.log('  scope : templates/remotion/src/**/*.ts,tsx (the plugin\'s own TypeScript sources)');
