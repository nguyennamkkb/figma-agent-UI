const OPTIONS = { parentId: '', ops: [] };

const rgb = (hex) => {
  const v = hex.replace('#', '');
  const n = v.length === 3 ? v.split('').map((c) => c + c).join('') : v.slice(0, 6);
  return { r: parseInt(n.slice(0, 2), 16) / 255, g: parseInt(n.slice(2, 4), 16) / 255, b: parseInt(n.slice(4, 6), 16) / 255 };
};
const rgba = (hex, a = 1) => ({ ...rgb(hex), a });
const solid = (hex, opacity = 1) => ({ type: 'SOLID', color: rgb(hex), opacity });

function angleTransform(deg) {
  const r = (deg * Math.PI) / 180;
  const dx = Math.sin(r);
  const dy = -Math.cos(r);
  return [
    [dx, dy, 0.5 - 0.5 * dx - 0.5 * dy],
    [-dy, dx, 0.5 + 0.5 * dy - 0.5 * dx],
  ];
}
const linear = (deg, stops) => ({
  type: 'GRADIENT_LINEAR',
  gradientTransform: angleTransform(deg),
  gradientStops: stops.map(([hex, a, position]) => ({ color: rgba(hex, a), position })),
});
const radial = (stops) => ({
  type: 'GRADIENT_RADIAL',
  gradientTransform: [
    [1, 0, 0],
    [0, 1, 0],
  ],
  gradientStops: stops.map(([hex, a, position]) => ({ color: rgba(hex, a), position })),
});
const layerBlur = (radius) => ({ type: 'LAYER_BLUR', radius, visible: true });
const bgBlur = (radius) => ({ type: 'BACKGROUND_BLUR', radius, visible: true });
const drop = (hex, a, x, y, radius, spread = 0) => ({
  type: 'DROP_SHADOW', color: rgba(hex, a), offset: { x, y }, radius, spread, visible: true, blendMode: 'NORMAL',
});

async function node(id) {
  const n = await figma.getNodeByIdAsync(id);
  if (!n) throw new Error('node not found: ' + id);
  return n;
}

function frameAncestor(n) {
  let p = n.parent;
  while (p && (p.type === 'GROUP' || p.type === 'BOOLEAN_OPERATION')) p = p.parent;
  return p;
}

function place(n, parent, x, y, index) {
  if (index === undefined) parent.appendChild(n);
  else parent.insertChild(Math.min(index, parent.children.length), n);
  if ('layoutMode' in parent && parent.layoutMode !== 'NONE') n.layoutPositioning = 'ABSOLUTE';
  const frame = parent.type === 'GROUP' || parent.type === 'BOOLEAN_OPERATION' ? frameAncestor(n) : parent;
  const base = parent.type === 'GROUP' || parent.type === 'BOOLEAN_OPERATION' ? frame.absoluteTransform : null;
  if (base) {
    const pbox = parent.absoluteBoundingBox;
    n.x = pbox.x - base[0][2] + x;
    n.y = pbox.y - base[1][2] + y;
  } else {
    n.x = x;
    n.y = y;
  }
}

function boxInParent(n) {
  const a = n.absoluteBoundingBox;
  const p = n.parent;
  const pa = p.type === 'GROUP' || p.type === 'BOOLEAN_OPERATION' ? p.absoluteBoundingBox : { x: p.absoluteTransform[0][2], y: p.absoluteTransform[1][2] };
  return { x: a.x - pa.x, y: a.y - pa.y, width: a.width, height: a.height };
}

async function parentOf(op) {
  return node(op.parentId || OPTIONS.parentId);
}

const handlers = {
  async filter(op) {
    const n = await node(op.id);
    const keys = ['exposure', 'contrast', 'saturation', 'temperature', 'tint', 'highlights', 'shadows'];
    let touched = 0;
    n.fills = n.fills.map((p) => {
      if (p.type !== 'IMAGE') return p;
      touched++;
      const filters = { ...(p.filters || {}) };
      for (const k of keys) if (op[k] !== undefined) filters[k] = Math.max(-1, Math.min(1, op[k]));
      return { ...p, filters };
    });
    if (!touched) throw new Error('no image fill on ' + op.id);
    return n.id;
  },

  async blend(op) {
    const n = await node(op.id);
    if (op.mode) n.blendMode = op.mode;
    if (op.opacity !== undefined) n.opacity = op.opacity;
    return n.id;
  },

  async glow(op) {
    const parent = await parentOf(op);
    const e = figma.createEllipse();
    e.name = op.name || 'Glow';
    e.resize(op.size, op.height || op.size);
    e.fills = [solid(op.color || '#79B2EC')];
    e.opacity = op.opacity ?? 0.5;
    e.blendMode = op.mode || 'LINEAR_DODGE';
    e.effects = [layerBlur(Math.round(op.size * (op.blurRatio ?? 0.67)))];
    place(e, parent, op.x, op.y, op.index);
    return e.id;
  },

  async blob(op) {
    return handlers.glow({ blurRatio: 0.8, opacity: 1, mode: 'NORMAL', name: 'Color blob', ...op });
  },

  async beam(op) {
    const parent = await parentOf(op);
    const r = figma.createRectangle();
    r.name = op.name || 'Beam';
    r.resize(op.w, op.h);
    r.fills = [linear(180, [[op.color || '#19ABF5', 1, 0], [op.color || '#19ABF5', 0, op.fadeAt ?? 0.88]])];
    r.opacity = op.opacity ?? 0.3;
    r.blendMode = op.mode || 'LINEAR_DODGE';
    r.effects = [layerBlur(op.blur ?? Math.round(op.w * 0.3))];
    place(r, parent, op.x, op.y, op.index);
    if (op.rotation) r.rotation = op.rotation;
    return r.id;
  },

  async sparkle(op) {
    const parent = await parentOf(op);
    const s = figma.createStar();
    s.name = op.name || 'Sparkle';
    s.pointCount = 4;
    s.innerRadius = op.innerRadius ?? 0.22;
    s.resize(op.size, op.size);
    s.fills = [radial([['#FFFFFF', 1, 0.06], ['#000000', 1, 1]])];
    s.blendMode = op.mode || 'SCREEN';
    place(s, parent, op.x, op.y, op.index);
    if (op.rotation) s.rotation = op.rotation;
    return s.id;
  },

  async glassStroke(op) {
    const n = await node(op.id);
    const a = op.alpha ?? 0.5;
    n.strokes = [linear(op.angle ?? 135, [['#FFFFFF', a, 0], ['#FFFFFF', 0, 0.5], ['#FFFFFF', a, 1]])];
    n.strokeWeight = op.weight ?? Math.max(1, Math.round(n.height * 0.02 * 2) / 2);
    n.strokeAlign = 'INSIDE';
    return n.id;
  },

  async groundShadow(op) {
    const obj = await node(op.id);
    const parent = obj.parent;
    const b = boxInParent(obj);
    const w = b.width * (op.widthRatio ?? 0.6);
    const h = Math.max(2, b.height * (op.heightRatio ?? 0.06));
    const e = figma.createEllipse();
    e.name = 'Ground shadow';
    e.resize(w, h);
    e.fills = [solid(op.color || '#052E61', op.alpha ?? 0.18)];
    e.effects = [layerBlur(op.blur ?? Math.max(1, Math.round(h * 0.4)))];
    const idx = parent.children.indexOf(obj);
    place(e, parent, b.x + (b.width - w) / 2 + (op.dx ?? 0), b.y + b.height - h * (op.lift ?? 0.6), idx);
    return e.id;
  },

  async colorWrap(op) {
    const obj = await node(op.id);
    const parent = obj.parent;
    const idx = parent.children.indexOf(obj);
    const b = boxInParent(obj);
    const mask = obj.clone();
    mask.name = 'Wrap mask';
    mask.isMask = true;
    mask.maskType = 'ALPHA';
    const r = figma.createRectangle();
    r.name = 'Env color';
    r.resize(Math.max(1, b.width), Math.max(1, b.height));
    r.fills = op.gradient
      ? [linear(op.angle ?? 180, [[op.color || '#1D80F2', 0, 0], [op.color || '#1D80F2', 1, 1]])]
      : [solid(op.color || '#1D80F2')];
    r.opacity = op.opacity ?? 0.25;
    r.blendMode = op.mode || 'OVERLAY';
    place(r, parent, b.x, b.y);
    const g = figma.group([obj, mask, r], parent, idx);
    g.name = (op.name || obj.name) + ' · wrapped';
    return { group: g.id, mask: mask.id, color: r.id };
  },

  async ticket(op) {
    const parent = await parentOf(op);
    const r = figma.createRectangle();
    r.resize(op.w, op.h);
    r.cornerRadius = op.radius ?? Math.round(Math.min(op.w, op.h) * 0.13);
    const d = op.notch ?? Math.round(op.h * 0.22);
    const left = figma.createEllipse();
    const right = figma.createEllipse();
    left.resize(d, d);
    right.resize(d, d);
    place(r, parent, op.x, op.y);
    place(left, parent, op.x - d / 2, op.y + (op.notchY ?? op.h / 2) - d / 2);
    place(right, parent, op.x + op.w - d / 2, op.y + (op.notchY ?? op.h / 2) - d / 2);
    const s = figma.subtract([r, left, right], parent);
    s.name = op.name || 'Ticket';
    s.fills = op.fill ? [solid(op.fill)] : [solid('#D9D9D9')];
    if (op.mask) {
      s.isMask = true;
      s.maskType = 'ALPHA';
    }
    return s.id;
  },

  async fade(op) {
    const parent = await parentOf(op);
    const r = figma.createRectangle();
    r.name = op.name || 'Fade';
    r.resize(op.w, op.h);
    const start = op.start ?? 0.8;
    const steps = [0, 0.1, 0.18, 0.35, 0.5, 0.65, 0.81, 0.92, 1];
    const stops = steps.map((a, i) => [op.color || '#F1FAFE', a, start + ((1 - start) * i) / (steps.length - 1)]);
    r.fills = [linear(op.angle ?? 180, stops)];
    place(r, parent, op.x ?? 0, op.y ?? 0, op.index);
    return r.id;
  },

  async glass(op) {
    const n = await node(op.id);
    n.fills = [solid('#FFFFFF', op.alpha ?? 0.7)];
    n.effects = [drop('#000000', op.shadowAlpha ?? 0.1, 1.6, 3.2, op.shadowBlur ?? 12), bgBlur(op.blur ?? 10)];
    await handlers.glassStroke({ id: op.id, weight: op.weight ?? 1, alpha: 0.6 });
    return n.id;
  },

  // ---- Screen-level ops (blend-recipes.md §8). Work on cards, buttons, chips and whole screens. ----

  // Glossy top half: white α → 0 overlay inside a frame, same top radii; behind the content (index 0) by default.
  async sheen(op) {
    const n = await node(op.id);
    const r = figma.createRectangle();
    r.name = op.name || 'fx/sheen';
    r.resize(n.width, Math.max(1, Math.round(n.height * (op.heightRatio ?? 0.55))));
    r.fills = [linear(180, [[op.color || '#FFFFFF', op.alpha ?? 0.28, 0], [op.color || '#FFFFFF', 0, 1]])];
    const rad = op.radius ?? (typeof n.cornerRadius === 'number' ? n.cornerRadius : 0);
    r.topLeftRadius = r.topRightRadius = rad;
    place(r, n, 0, 0, op.index ?? 0);
    return r.id;
  },

  // Light-catch edge: overlay rect with a gradient stroke bright at one corner (default top-left) fading by 60%. Keeps the node's own stroke.
  async rim(op) {
    const n = await node(op.id);
    const r = figma.createRectangle();
    r.name = op.name || 'fx/rim';
    r.resize(n.width, n.height);
    r.fills = [];
    r.cornerRadius = op.radius ?? (typeof n.cornerRadius === 'number' ? n.cornerRadius : 0);
    const c = op.color || '#FFFFFF';
    r.strokes = [linear(op.angle ?? 135, [[c, op.alpha ?? 0.7, 0], [c, 0, op.fadeAt ?? 0.6]])];
    r.strokeWeight = op.weight ?? 1;
    r.strokeAlign = 'INSIDE';
    place(r, n, 0, 0, op.index);
    return r.id;
  },

  // Specular dot / streak: small blurred white ellipse.
  async glint(op) {
    const parent = await parentOf(op);
    const e = figma.createEllipse();
    e.name = op.name || 'fx/glint';
    e.resize(op.w ?? 24, op.h ?? 6);
    e.fills = [solid(op.color || '#FFFFFF', op.alpha ?? 0.85)];
    e.effects = [layerBlur(op.blur ?? 3)];
    place(e, parent, op.x, op.y, op.index);
    return e.id;
  },

  // Scattered pixels / dots / sparks in a box; deterministic (seed). shape: square | dot | spark (square rotated 45°).
  async particles(op) {
    const parent = await parentOf(op);
    let seed = op.seed ?? 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const colors = op.colors || ['#FFFFFF'];
    const sizes = op.sizes || [1, 2, 2, 3, 3, 4];
    const minA = op.minAlpha ?? 0.35;
    const nodes = [];
    for (let i = 0; i < (op.count ?? 40); i++) {
      const s = sizes[Math.floor(rnd() * sizes.length)];
      const c = colors[i % colors.length];
      const p = op.shape === 'dot' ? figma.createEllipse() : figma.createRectangle();
      p.resize(s, s);
      p.fills = [solid(c, minA + rnd() * (1 - minA))];
      if (s >= (op.glowFrom ?? 3) && rnd() > 0.4) p.effects = [drop(c, 1, 0, 0, op.glowBlur ?? 4)];
      parent.appendChild(p);
      p.x = op.x + rnd() * op.w;
      p.y = op.y + rnd() * op.h;
      if (op.shape === 'spark') p.rotation = 45;
      nodes.push(p);
    }
    const g = figma.group(nodes, parent, op.index ?? parent.children.length);
    g.name = op.name || 'fx/particles';
    if (op.opacity !== undefined) g.opacity = op.opacity;
    return g.id;
  },

  // Coloured light pool under a 3D object (the coloured twin of groundShadow).
  async floorLight(op) {
    return handlers.groundShadow({ widthRatio: 0.75, heightRatio: 0.12, alpha: 0.9, lift: 0.7, ...op, blur: op.blur ?? 12 });
  },

  // Retro / 3D numerals: stacked hard shadows (blur 0) + optional soft glow. layers: [[hex, dx, dy], ...].
  async textExtrude(op) {
    const n = await node(op.id);
    const layers = op.layers || [[op.color || '#FF5A1F', op.dx ?? 1, op.dy ?? 2]];
    const fx = layers.map(([c, dx, dy]) => drop(c, 1, dx, dy, 0));
    if (op.glow) fx.push(drop(op.glow, op.glowAlpha ?? 0.45, 0, 0, op.glowBlur ?? 16));
    n.effects = op.keep ? [...n.effects, ...fx] : fx;
    return n.id;
  },

  // Pressable 3D button: keeps inner shadows, adds a hard bottom lip (blur 0) and an optional soft tinted glow.
  async buttonLip(op) {
    const n = await node(op.id);
    const keep = n.effects.filter((e) => e.type === 'INNER_SHADOW');
    const fx = [...keep, drop(op.color || '#2B1E8F', 1, 0, op.depth ?? 5, 0)];
    if (op.glow) fx.push(drop(op.glow, op.glowAlpha ?? 0.35, 0, op.glowY ?? 8, op.glowBlur ?? 24));
    n.effects = fx;
    return n.id;
  },

  // Premium lift: three tinted drop shadows of growing distance (measured on a PRO pill: y 3.7/10.3/24.7, blur 4.8/13.4/32.3, α .15/.22/.19).
  async stackedShadow(op) {
    const n = await node(op.id);
    const c = op.color || '#9500E5';
    const s = op.scale ?? 1;
    const fx = [drop(c, 0.15, 0, 3.7 * s, 4.8 * s), drop(c, 0.22, 0, 10.3 * s, 13.4 * s), drop(c, 0.19, 0, 24.7 * s, 32.3 * s)];
    n.effects = op.keep === false ? fx : [...n.effects.filter((e) => e.type !== 'DROP_SHADOW'), ...fx];
    return n.id;
  },

  // Curved horizon: optional dark panel with an upward bulge + a neon line along the curve, glowing.
  async horizon(op) {
    const parent = await parentOf(op);
    const w = op.w ?? parent.width;
    const sag = op.sag ?? 60;
    const ids = {};
    const curve = `M-10 ${sag}Q${w / 2} ${-sag * 0.25} ${w + 10} ${sag}`;
    if (op.panel !== false) {
      const h = op.h ?? 400;
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><defs><linearGradient id='b' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${op.panelTop || '#0D1124'}'/><stop offset='1' stop-color='${op.panelBottom || '#06070E'}'/></linearGradient></defs><path d='${curve}V${h + 10}H-10Z' fill='url(#b)'/></svg>`;
      const p = figma.createNodeFromSvg(svg);
      p.name = 'fx/horizon-panel';
      place(p, parent, op.x ?? 0, op.y, op.index);
      ids.panel = p.id;
    }
    const c = op.color || '#7DF9FF';
    const lineSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${sag + 4}' viewBox='0 0 ${w} ${sag + 4}'><defs><linearGradient id='l' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='${c}' stop-opacity='0'/><stop offset='0.5' stop-color='${c}'/><stop offset='1' stop-color='${c}' stop-opacity='0'/></linearGradient></defs><path d='${curve}' fill='none' stroke='url(#l)' stroke-width='${op.weight ?? 1.5}'/></svg>`;
    const l = figma.createNodeFromSvg(lineSvg);
    l.name = 'fx/horizon-line';
    l.effects = [drop(op.glow || c, 0.9, 0, 0, op.glowBlur ?? 10)];
    l.clipsContent = false;
    place(l, parent, op.x ?? 0, op.y, op.index === undefined ? undefined : op.index + 1);
    ids.line = l.id;
    return ids;
  },

  // Glow from the shape itself: blurred clone right behind the node (gauge arcs, neon icons, logos).
  async blurClone(op) {
    const n = await node(op.id);
    const parent = n.parent;
    const c = n.clone();
    parent.insertChild(parent.children.indexOf(n), c);
    if (parent.layoutMode && parent.layoutMode !== 'NONE') c.layoutPositioning = 'ABSOLUTE';
    c.x = n.x;
    c.y = n.y;
    c.name = (op.name || n.name) + ' · glow';
    c.effects = [layerBlur(op.blur ?? 8)];
    c.opacity = op.opacity ?? 0.85;
    return c.id;
  },

  // Inactive siblings recede (measured 0.6 on unselected mode cards).
  async dim(op) {
    const out = [];
    for (const id of op.ids) {
      const n = await node(id);
      n.opacity = op.opacity ?? 0.65;
      out.push(n.id);
    }
    return out;
  },

  // Glows and blurs cut into boxes by clipping frames → clip off on every descendant frame (the root keeps its own clip).
  async unclip(op) {
    const root = await node(op.id);
    const keep = new Set(op.keep || []);
    let count = 0;
    root.findAll((x) => x.type === 'FRAME' && x.clipsContent && !keep.has(x.id)).forEach((x) => {
      x.clipsContent = false;
      count++;
    });
    return { unclipped: count };
  },
};

const results = [];
for (const [i, op] of OPTIONS.ops.entries()) {
  const fn = handlers[op.op];
  if (!fn) {
    results.push({ i, op: op.op, error: 'unknown op' });
    continue;
  }
  try {
    results.push({ i, op: op.op, id: await fn(op) });
  } catch (e) {
    results.push({ i, op: op.op, error: String(e && e.message ? e.message : e) });
  }
}
return { results, ops: Object.keys(handlers) };
