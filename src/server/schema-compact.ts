type Json = unknown;
type SchemaObject = Record<string, Json>;

const SCHEMA_MAP_KEYS = ['properties', 'definitions', '$defs', 'patternProperties'];
const SCHEMA_LIST_KEYS = ['anyOf', 'oneOf', 'allOf', 'prefixItems'];
const SCHEMA_KEYS = ['items', 'additionalProperties', 'not', 'if', 'then', 'else', 'contains', 'propertyNames'];
const SHARED_PREFIX = 'shared';

function isObject(value: Json): value is SchemaObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function forEachChildSchema(node: SchemaObject, visit: (child: SchemaObject) => void) {
  for (const key of SCHEMA_MAP_KEYS) {
    const map = node[key];
    if (isObject(map)) for (const child of Object.values(map)) if (isObject(child)) visit(child);
  }
  for (const key of SCHEMA_LIST_KEYS) {
    const list = node[key];
    if (Array.isArray(list)) for (const child of list) if (isObject(child)) visit(child);
  }
  for (const key of SCHEMA_KEYS) {
    const child = node[key];
    if (isObject(child)) visit(child);
    else if (Array.isArray(child)) for (const item of child) if (isObject(item)) visit(item);
  }
}

function mapChildSchemas(node: SchemaObject, map: (child: SchemaObject) => SchemaObject): SchemaObject {
  const out: SchemaObject = { ...node };
  for (const key of SCHEMA_MAP_KEYS) {
    const value = node[key];
    if (!isObject(value) || key === 'definitions' || key === '$defs') continue;
    out[key] = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, isObject(v) ? map(v) : v]));
  }
  for (const key of SCHEMA_LIST_KEYS) {
    const value = node[key];
    if (Array.isArray(value)) out[key] = value.map((v) => (isObject(v) ? map(v) : v));
  }
  for (const key of SCHEMA_KEYS) {
    const value = node[key];
    if (isObject(value)) out[key] = map(value);
    else if (Array.isArray(value)) out[key] = value.map((v) => (isObject(v) ? map(v) : v));
  }
  return out;
}

export function compactSchema(schema: SchemaObject, minLength = 200): SchemaObject {
  const defsKey = isObject(schema.$defs) ? '$defs' : 'definitions';
  const existingDefs = isObject(schema[defsKey]) ? (schema[defsKey] as SchemaObject) : {};
  const counts = new Map<string, number>();

  const count = (node: SchemaObject) => {
    const key = JSON.stringify(node);
    if (key.length >= minLength) counts.set(key, (counts.get(key) ?? 0) + 1);
    forEachChildSchema(node, count);
  };
  forEachChildSchema({ ...schema, [defsKey]: undefined }, count);
  for (const def of Object.values(existingDefs)) if (isObject(def)) forEachChildSchema(def, count);

  const shared = new Map<string, string>();
  const defs: SchemaObject = {};
  let next = 0;

  const rewrite = (node: SchemaObject): SchemaObject => {
    const key = JSON.stringify(node);
    if (key.length >= minLength && (counts.get(key) ?? 0) > 1) {
      let id = shared.get(key);
      if (!id) {
        do id = `${SHARED_PREFIX}${next++}`;
        while (id in existingDefs);
        shared.set(key, id);
        defs[id] = mapChildSchemas(node, rewrite);
      }
      return { $ref: `#/${defsKey}/${id}` };
    }
    return mapChildSchemas(node, rewrite);
  };

  const root = mapChildSchemas(schema, rewrite);
  const rewrittenDefs = Object.fromEntries(
    Object.entries(existingDefs).map(([k, v]) => [k, isObject(v) ? mapChildSchemas(v, rewrite) : v]),
  );
  const allDefs = { ...rewrittenDefs, ...defs };
  if (Object.keys(allDefs).length > 0) root[defsKey] = allDefs;
  return root;
}
