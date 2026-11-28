#!/usr/bin/env node
/**
 * PACKAGE CANDIDATE — deterministic, allowlisted, single-writer release build.
 *
 * ⚠ WHAT CHANGED AND WHY:
 *   1. **ALLOWLIST** replaces the unrestricted recursive glob. Audit reports and generated manifests used to ship
 *      because everything under `plugin/` shipped. Selection is now explicit (`release-allowlist.mjs`) and
 *      default-deny.
 *   2. **DETERMINISTIC ARCHIVE** replaces `zip -q -r`. The system tool recorded filesystem mtimes and attributes,
 *      so two identical-content builds produced different bytes.
 *   3. **SINGLE WRITER** — an exclusive lock guards the designated destination. A concurrent writer fails clearly or
 *      is redirected to an isolated output, and a stale lock is NOT auto-removed on age alone.
 *   4. **BUILD EVIDENCE LEAVES THE PAYLOAD** — `ALPHA_BUILD.json` and `BUILD_PROVENANCE.json` are written to a
 *      caller-specified evidence directory, never into the archive.
 */
import { accessSync, constants, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isIncluded, isExcluded, scopeOf, REQUIRED, EXCLUDE, INCLUDE_ROOTS, INCLUDE_FILES } from './release-allowlist.mjs';
import { writeZip, DETERMINISM_POLICY } from './zip-writer.mjs';
import { assertCapabilityWiring } from './check-capability-wiring.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = path.dirname(root);
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const out = path.resolve(opt('--out', path.join(parent, 'out', 'code-animation-design-plugin-candidate.zip')));
const evidenceDir = path.resolve(opt('--evidence', path.join(parent, 'outputs', 'alpha-packaging-repair')));
const replace = args.includes('--replace');
const localMarketplace = args.includes('--local-marketplace');
const allowShared = args.includes('--allow-concurrent-readers');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const shaFile = (p) => sha(readFileSync(p));

// ---------------------------------------------------------------- single writer
const LOCK = out + '.lock';
let lockFd = null;
if (existsSync(LOCK)) {
  const age = Date.now() - statSync(LOCK).mtimeMs;
  let holder = '';
  try { holder = readFileSync(LOCK, 'utf8'); } catch { holder = '(unreadable)'; }
  /**
   * ⚠ A STALE LOCK IS NOT REMOVED BECAUSE IT IS OLD. Age alone cannot distinguish an abandoned lock from a long
   * build. Recovery is explicit and named.
   */
  throw Error(`build lock held: ${LOCK}\n  holder: ${holder.trim()}\n  age: ${(age / 1000).toFixed(1)}s\n` +
    `  A concurrent writer must use --out <isolated-path>, or manually remove the lock only after confirming its owner has exited.`);
}
if (existsSync(out) && !(replace && args.includes('--i-understand-overwrite'))) {
  throw Error(`refusing to overwrite ${out} without --i-understand-overwrite (previous packageHash is preserved in the evidence dir)`);
}
mkdirSync(path.dirname(out), { recursive: true });
mkdirSync(evidenceDir, { recursive: true });
lockFd = openSync(LOCK, 'wx');
writeFileSync(lockFd, `pid=${process.pid}\nstarted=${new Date().toISOString()}\nout=${out}\n`);
closeSync(lockFd); lockFd = null;

const cleanup = () => { try { rmSync(LOCK, { force: true }); } catch {} };
process.on('exit', cleanup);

try {
  // ---------------------------------------------------------------- collect members
  const members = [];
  const excludedSeen = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const abs = path.join(dir, entry.name);
      const rel = path.relative(root, abs).replaceAll(path.sep, '/');
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (isExcluded(rel + '/')) { excludedSeen.push({ path: rel, reason: isExcluded(rel + '/').value }); continue; }
        walk(abs); continue;
      }
      if (isIncluded(rel)) {
        members.push({ path: rel, data: readFileSync(abs), executable: (lstatSync(abs).mode & 0o111) !== 0 });
      } else {
        const why = isExcluded(rel);
        excludedSeen.push({ path: rel, reason: why ? why.value : 'not on the release allowlist' });
      }
    }
  };
  walk(root);

  // ---------------------------------------------------------------- required file assertions (unchanged in spirit)
  const present = new Set(members.map((m) => m.path));
  for (const file of REQUIRED) if (!present.has(file)) throw Error('Missing package file ' + file);
  accessSync(path.join(root, 'runtime/bin/ffmpeg-macos-arm64'), constants.X_OK);
  const capabilityWiring=assertCapabilityWiring({members:present});

  const build = {
    schema: 'CodeAnimationAlphaBuild/v1',
    packageVersion: JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version,
    buildStatus: 'INTERNAL_ALPHA_CANDIDATE_NOT_INSTALLED',
    requiredFiles: REQUIRED,
    capabilityWiring,
    registrySha256: shaFile(path.join(root,'templates/remotion/src/capabilities/registry.mjs')),
    motionIRSha256: shaFile(path.join(root,'templates/remotion/src/lib/motion-ir.mjs')),
    ffmpegSha256: shaFile(path.join(root,'runtime/bin/ffmpeg-macos-arm64')),
  };

  // ---------------------------------------------------------------- deterministic archive
  /**
   * ⚠ THE ARCHIVE ROOT IS A FIXED CONSTANT, NOT THE BUILD DIRECTORY'S NAME.
   *
   * The first version passed `path.basename(root)`, so a build performed in a directory called `src` produced
   * members under `src/…` and a build of the same content in `src2` produced `src2/…`. **That made the whole archive
   * depend on where it was built — the opposite of reproducible** — and it was caught only by building the same
   * snapshot in two differently-named directories.
   *
   * The installed layout always unpacks under `plugin/`, so that is the fixed member prefix.
   */
  const ARCHIVE_ROOT = 'plugin';
  const marketplace = localMarketplace ? {
    name: 'code-animation-design-studio-local',
    interface: {displayName: '代码动画设计 · 本地试用'},
    plugins: [{name: JSON.parse(readFileSync(path.join(root,'plugin.json'),'utf8')).name,
      source: {source:'local',path:`./${ARCHIVE_ROOT}`},
      policy: {installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Productivity'}],
  } : null;
  const buf = marketplace ? writeZip([
    ...members.map(m => ({...m,path:`${ARCHIVE_ROOT}/${m.path}`})),
    {path:'.agents/plugins/marketplace.json',data:Buffer.from(JSON.stringify(marketplace,null,2)+'\n')},
  ], '') : writeZip(members, ARCHIVE_ROOT);
  writeFileSync(out, buf, {flag: replace && args.includes('--i-understand-overwrite') ? 'w' : 'wx'});

  // ---------------------------------------------------------------- post-build assertions
  const listing = spawnSync('unzip', ['-Z1', out], { encoding: 'utf8' });
  if (listing.error || listing.status !== 0) throw Error('Could not inspect archive');
  const listed = listing.stdout.trim().split('\n');
  if (new Set(listed).size !== listed.length) throw Error('Archive contains duplicate members');
  for (const file of REQUIRED) if (!listed.includes(`${ARCHIVE_ROOT}/${file}`)) throw Error('Archive omitted ' + file);
  if(marketplace&&!listed.includes('.agents/plugins/marketplace.json'))throw Error('Archive omitted local marketplace index');
  for (const member of listed) {
    if (member.includes('..')) throw Error('Archive contains path traversal: ' + member);
    if (member.startsWith('/')) throw Error('Archive contains an absolute path: ' + member);
  }
  for (const banned of ['node_modules/', 'outputs/', 'ALPHA_BUILD.json', 'PROJECT_IDENTITY_AUDIT.md', 'RECOVERY_PLAN.md', 'REQUIREMENTS_BASELINE.md', 'CANDIDATE_SOURCE_AUDIT.md'])
    if (listed.some((m) => m.includes(banned))) throw Error('Archive contains excluded content: ' + banned);
  const test = spawnSync('unzip', ['-t', out], { encoding: 'utf8' });
  if (test.status !== 0) throw Error('Archive integrity check failed');

  // ---------------------------------------------------------------- evidence (OUTSIDE the payload)
  const sourceManifest = members.map((m) => ({ path: m.path, sha256: sha(m.data), bytes: m.data.length }))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
  const sourceManifestHash = sha(Buffer.from(sourceManifest.map((m) => `${m.path}\0${m.sha256}`).join('\n')));
  const packageHash = sha(buf);
  const buildConfigHash = sha(JSON.stringify({ INCLUDE_ROOTS, INCLUDE_FILES, EXCLUDE, DETERMINISM_POLICY, marketplace }));
  const provenance = {
    schema: 'CodeAnimationBuildProvenance/v1',
    packageHash, sourceManifestHash, buildConfigHash,
    buildCommand: `node scripts/package-candidate.mjs --out ${out} --evidence ${evidenceDir}${localMarketplace ? ' --local-marketplace' : ''}${replace ? ' --replace --i-understand-overwrite' : ''}`,
    buildOutputPath: out,
    bytes: buf.length, members: listed.length,
    producer: { pid: process.pid, node: process.version, platform: `${process.platform}-${process.arch}`, at: new Date().toISOString() },
    /**
     * ⚠ THIS IS A HASH MANIFEST, NOT A SIGNATURE. No signing key or identity is available, and nothing here is
     * cryptographically signed. It must not be described as "signed".
     */
    integrity: { kind: 'sha256-manifest', signed: false, note: 'ordinary cryptographic hash manifest; no signature, no identity assertion' },
    determinismPolicy: DETERMINISM_POLICY,
  };
  writeFileSync(path.join(evidenceDir, 'ALPHA_BUILD.json'), JSON.stringify(build, null, 2) + '\n');
  writeFileSync(path.join(evidenceDir, 'BUILD_PROVENANCE.json'), JSON.stringify(provenance, null, 2) + '\n');

  console.log(JSON.stringify({
    out, sha256: packageHash, entries: listed.length, bytes: buf.length,
    excluded: excludedSeen.length, requiredPresent: REQUIRED.length,
    evidenceDir, build,
  }, null, 2));
} finally {
  cleanup();
}
