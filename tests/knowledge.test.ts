import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  collectFiles,
  extractFiles,
  isSafeEntryPath,
  knowledgeDir,
  packFiles,
  unpackBundle,
} from '../src/server/knowledge-lib';
import { parseArgs } from '../src/server/setup-lib';

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'knowledge-'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('knowledge library path', () => {
  it('defaults under ~/.figma-agent and honours the env override', () => {
    expect(knowledgeDir(join('home', 'me'), {})).toBe(join('home', 'me', '.figma-agent', 'design-knowledge'));
    expect(knowledgeDir('/h', { FIGMA_AGENT_KNOWLEDGE_DIR: '/data/k' })).toBe('/data/k');
  });
});

describe('knowledge bundle', () => {
  it('round-trips nested files with forward-slash entries and skips OS junk', () => {
    const src = join(root, 'src');
    mkdirSync(join(src, 'chat', 'evidence'), { recursive: true });
    writeFileSync(join(src, 'index.md'), '# Index\n');
    writeFileSync(join(src, 'chat', 'index.md'), 'tiếng Việt ✓\n');
    writeFileSync(join(src, 'chat', 'evidence', 'a.bin'), Buffer.from([0, 1, 2, 255]));
    writeFileSync(join(src, '.DS_Store'), 'junk');
    const files = collectFiles(src);
    expect(files.map((f) => f.path)).toEqual(['chat/evidence/a.bin', 'chat/index.md', 'index.md']);
    const dest = join(root, 'dest');
    expect(extractFiles(unpackBundle(packFiles(files)), dest)).toBe(3);
    expect(readFileSync(join(dest, 'chat', 'index.md'), 'utf8')).toBe('tiếng Việt ✓\n');
    expect([...readFileSync(join(dest, 'chat', 'evidence', 'a.bin'))]).toEqual([0, 1, 2, 255]);
  });

  it('overwrites files with the same path and keeps other files', () => {
    const dest = join(root, 'dest');
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, 'index.md'), 'old');
    writeFileSync(join(dest, 'mine.md'), 'keep');
    extractFiles(unpackBundle(packFiles([{ path: 'index.md', data: Buffer.from('new') }])), dest);
    expect(readFileSync(join(dest, 'index.md'), 'utf8')).toBe('new');
    expect(readFileSync(join(dest, 'mine.md'), 'utf8')).toBe('keep');
  });

  it('rejects path traversal and absolute entries on every platform', () => {
    for (const bad of ['../x', 'a/../../x', '/etc/passwd', 'C:/Windows/x', 'C:x', 'a\\b', 'a//b', '', './a']) {
      expect(isSafeEntryPath(bad)).toBe(false);
      expect(() => unpackBundle(packFiles([{ path: bad, data: Buffer.from('x') }]))).toThrow(/unsafe path/);
    }
    expect(isSafeEntryPath('chat/evidence/a.md')).toBe(true);
  });

  it('rejects corrupt and unsupported bundles', () => {
    expect(() => unpackBundle(Buffer.from('not gzip'))).toThrow(/not a valid/);
    expect(() => unpackBundle(gzipSync(Buffer.from(JSON.stringify({ format: 99, files: [] }))))).toThrow(/unsupported/);
  });
});

describe('knowledge cli flags', () => {
  it('parses pack-knowledge and --no-knowledge', () => {
    const o = parseArgs(['pack-knowledge', '--from', 'a', '--out=b.gz']);
    expect(o.command).toBe('pack-knowledge');
    expect(o.from).toBe('a');
    expect(o.out).toBe('b.gz');
    expect(parseArgs(['install']).knowledge).toBe(true);
    expect(parseArgs(['install', '--no-knowledge']).knowledge).toBe(false);
  });
});
