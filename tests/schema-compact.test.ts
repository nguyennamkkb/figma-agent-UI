import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { compactSchema } from '../src/server/schema-compact';
import * as S from '../src/shared/schemas';

type Node = Record<string, unknown>;

function expandShared(node: unknown, defs: Node): unknown {
  if (Array.isArray(node)) return node.map((n) => expandShared(n, defs));
  if (typeof node !== 'object' || node === null) return node;
  const ref = (node as Node).$ref;
  if (typeof ref === 'string' && /^#\/(definitions|\$defs)\/shared\d+$/.test(ref)) {
    return expandShared(defs[ref.split('/').pop() as string], defs);
  }
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, expandShared(v, defs)]));
}

function roundTrip(original: Node) {
  const compact = compactSchema(original);
  const defs = (compact.definitions ?? compact.$defs ?? {}) as Node;
  const expanded = expandShared(compact, defs) as Node;
  const key = original.$defs ? '$defs' : 'definitions';
  const kept = Object.fromEntries(
    Object.entries((expanded[key] ?? {}) as Node).filter(([name]) => !/^shared\d+$/.test(name)),
  );
  if (Object.keys(kept).length) expanded[key] = kept;
  else delete expanded[key];
  return { compact, expanded };
}

const schemas: Record<string, z.ZodType> = {
  render_tree: z.object({ tree: S.TreeNode, parentId: z.string().optional() }),
  create_component_set: S.CreateComponentSetInput,
};

describe('compactSchema', () => {
  for (const [name, schema] of Object.entries(schemas)) {
    it(`${name}: shrinks and expands back to the original`, () => {
      const original = z.toJSONSchema(schema, { target: 'draft-7', io: 'input' }) as Node;
      const { compact, expanded } = roundTrip(original);
      expect(JSON.stringify(compact).length).toBeLessThan(JSON.stringify(original).length / 2);
      expect(expanded).toEqual(original);
    });
  }

  it('leaves small schemas untouched', () => {
    const original = { type: 'object', properties: { a: { type: 'string' }, b: { type: 'string' } } };
    expect(compactSchema(original)).toEqual(original);
  });

  it('never replaces a properties map itself', () => {
    const big = { type: 'string', description: 'x'.repeat(300) };
    const out = compactSchema({ type: 'object', properties: { a: big, b: big } });
    expect(out.properties).toEqual({ a: { $ref: '#/definitions/shared0' }, b: { $ref: '#/definitions/shared0' } });
    expect((out.definitions as Node).shared0).toEqual(big);
  });
});
