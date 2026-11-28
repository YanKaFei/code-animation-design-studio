/**
 * DETERMINISTIC ZIP WRITER.
 *
 * ⚠ **WHY NOT `zip -r`.** The previous build shelled out to `zip -q -r`, which records each member's **filesystem
 * mtime**, external attributes and extra fields. Two builds from identical content therefore produced **different
 * archive bytes** — measured: same 392 members, same 25 791 261 bytes, all 307 file hashes identical, and two
 * different SHA-256 values. **CONTENT REPRODUCIBLE was provable; BYTE REPRODUCIBLE was not.**
 *
 * This writer makes the archive a pure function of (member paths, member contents) by fixing everything else:
 *
 *   - **member order**   : sorted by path, byte-wise
 *   - **timestamp**      : MS-DOS epoch constant `1980-01-01 00:00:00` for every member
 *   - **permissions**    : `0644`, or `0755` ONLY when declared executable — never read from the filesystem
 *   - **separators**     : `/` always, normalised
 *   - **compression**    : zlib deflate level 9, fixed `deflateRaw` (no zlib header), no data descriptors
 *   - **extra fields**   : none
 *   - **comment**        : none
 *   - **version fields** : fixed (`20` to extract, `20` made-by with host `0`)
 *
 * No build metadata, no source-machine path and no clock value enters the archive.
 */
import { deflateRawSync } from "node:zlib";

/** 1980-01-01 00:00:00 in MS-DOS format — the earliest representable value, used as a fixed epoch. */
const DOS_TIME = 0;
const DOS_DATE = 0x0021;

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0 ^ -1;
  for (let i = 0; i < buf.length; i++) c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  return (c ^ -1) >>> 0;
}

/**
 * @param members array of { path, data, executable? } — order is IGNORED and re-sorted deterministically
 * @param rootPrefix the single top-level directory every member sits under (e.g. "plugin")
 */
export function writeZip(members, rootPrefix) {
  /**
   * ⚠ SAFETY IS CHECKED ON THE **RAW** INPUT, BEFORE NORMALISATION.
   *
   * The first version normalised `a/../b` into `a/b` and *then* looked for `..` — so the traversal was erased before
   * it could be detected and the guard could never fire. **A validator that runs after the transformation it is
   * meant to police is not a validator.**
   */
  for (const m of members) {
    const raw = String(m.path ?? "");
    if (raw.split("/").some((seg) => seg === "..")) throw Error(`unsafe member path: ${raw}`);
    if (raw.startsWith("/")) throw Error(`absolute member path: ${raw}`);
    if (/^[A-Za-z]:/.test(raw)) throw Error(`absolute member path: ${raw}`);
  }
  const sorted = [...members]
    .map((m) => ({ ...m, path: (rootPrefix ? `${rootPrefix}/${m.path}` : m.path).replaceAll("\\", "/").replace(/\/+/g, "/") }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const seen = new Set();
  for (const m of sorted) {
    if (seen.has(m.path)) throw Error(`duplicate release member: ${m.path}`);
    seen.add(m.path);
    if (m.path.split("/").some((seg) => seg === "..")) throw Error(`unsafe member path: ${m.path}`);
    if (m.path.startsWith("/")) throw Error(`absolute member path: ${m.path}`);
  }

  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const m of sorted) {
    const name = Buffer.from(m.path, "utf8");
    const data = Buffer.isBuffer(m.data) ? m.data : Buffer.from(m.data);
    const comp = deflateRawSync(data, { level: 9 });
    const useStore = comp.length >= data.length;
    const body = useStore ? data : comp;
    const method = useStore ? 0 : 8;
    const crc = crc32(data);
    const mode = m.executable ? 0o100755 : 0o100644;
    const attr = (mode << 16) >>> 0;

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);          // version needed to extract
    lh.writeUInt16LE(0x0800, 6);      // general purpose flag: UTF-8 names
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(DOS_TIME, 10);   // fixed
    lh.writeUInt16LE(DOS_DATE, 12);   // fixed
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(name.length, 26);
    lh.writeUInt16LE(0, 28);          // no extra field
    locals.push(lh, name, body);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    /**
     * ⚠ `version made by` = 0x031E, NOT 0x0014.
     *
     * The high byte is the **host system**: 0 = FAT/MS-DOS, 3 = Unix. With host 0, unzip treats the entry by its
     * MS-DOS attributes and **discards the Unix mode in `external_attrs`** — so `runtime/bin/ffmpeg-macos-arm64`
     * extracted as `-rw-r--r--` and the plugin could not execute it. The external attributes were already correct
     * (`0x81ed0000`); the host byte was what made unzip ignore them.
     *
     * Caught by extracting the archive and testing the binary, not by reading the listing.
     */
    ch.writeUInt16LE((3 << 8) | 30, 4); // version 3.0 made by, host 3 = Unix
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(DOS_TIME, 12);
    ch.writeUInt16LE(DOS_DATE, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(body.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(name.length, 28);
    ch.writeUInt16LE(0, 30);          // extra len
    ch.writeUInt16LE(0, 32);          // comment len
    ch.writeUInt16LE(0, 34);          // disk number
    ch.writeUInt16LE(0, 36);          // internal attrs
    ch.writeUInt32LE(attr, 38);       // external attrs — FIXED, not from the filesystem
    ch.writeUInt32LE(offset, 42);
    centrals.push(ch, name);

    offset += lh.length + name.length + body.length;
  }

  const centralBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(sorted.length, 8);
  eocd.writeUInt16LE(sorted.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);          // no archive comment
  return Buffer.concat([...locals, centralBuf, eocd]);
}

export const DETERMINISM_POLICY = {
  memberOrder: "sorted by path, byte-wise",
  timestamp: "fixed MS-DOS 1980-01-01 00:00:00 (0x0021/0x0000) for every member",
  permissions: "0644, or 0755 when declared executable; never read from the filesystem",
  separators: "always '/', normalised",
  compression: "zlib deflateRaw level 9; stored when deflate does not shrink",
  extraFields: "none",
  archiveComment: "none",
  buildMetadataInArchive: "none",
};
