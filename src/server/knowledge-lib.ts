import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

export const KNOWLEDGE_SKILL = 'product-design-intelligence';
export const KNOWLEDGE_BUNDLE = 'library.bundle.gz';
export const KNOWLEDGE_FORMAT = 1;
const IGNORED_NAMES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

export type KnowledgeFile = { path: string; data: Buffer };
type BundleJson = { format: number; files: { path: string; data: string }[] };

export function knowledgeDir(home: string, env: NodeJS.ProcessEnv): string {
  return env.FIGMA_AGENT_KNOWLEDGE_DIR || join(home, '.figma-agent', 'design-knowledge');
}

export function bundlePathIn(packageRoot: string): string {
  return join(packageRoot, '.claude', 'skills', KNOWLEDGE_SKILL, 'knowledge', KNOWLEDGE_BUNDLE);
}

export function isSafeEntryPath(entry: string): boolean {
  if (!entry || entry.includes('\\') || entry.includes('\0') || entry.startsWith('/')) return false;
  if (/^[a-zA-Z]:/.test(entry)) return false;
  return entry.split('/').every((part) => part !== '' && part !== '.' && part !== '..');
}

export function collectFiles(dir: string, prefix = ''): KnowledgeFile[] {
  const found: KnowledgeFile[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (IGNORED_NAMES.has(name)) continue;
    const full = join(dir, name);
    const entry = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) found.push(...collectFiles(full, entry));
    else found.push({ path: entry, data: readFileSync(full) });
  }
  return found;
}

export function packFiles(files: KnowledgeFile[]): Buffer {
  const bundle: BundleJson = {
    format: KNOWLEDGE_FORMAT,
    files: files.map((f) => ({ path: f.path, data: f.data.toString('base64') })),
  };
  return gzipSync(Buffer.from(JSON.stringify(bundle)), { level: 9 });
}

export function unpackBundle(buffer: Buffer): KnowledgeFile[] {
  let bundle: BundleJson;
  try {
    bundle = JSON.parse(gunzipSync(buffer).toString('utf8')) as BundleJson;
  } catch {
    throw new Error('knowledge bundle is not a valid gzip JSON file');
  }
  if (bundle.format !== KNOWLEDGE_FORMAT || !Array.isArray(bundle.files)) {
    throw new Error(`unsupported knowledge bundle format ${String(bundle.format)}`);
  }
  return bundle.files.map((f) => {
    if (!isSafeEntryPath(f.path)) throw new Error(`unsafe path in knowledge bundle: ${f.path}`);
    return { path: f.path, data: Buffer.from(f.data, 'base64') };
  });
}

export function extractFiles(files: KnowledgeFile[], destDir: string): number {
  for (const f of files) {
    const target = join(destDir, ...f.path.split('/'));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, f.data);
  }
  return files.length;
}
