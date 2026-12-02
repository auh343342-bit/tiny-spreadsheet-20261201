import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const IN_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

type Val = number | string | boolean | undefined;
interface Ref {
  r: true;
  c1: number;
  r1: number;
  c2: number;
  r2: number;
}
type Node =
  | { k: 'v'; v: Val }
  | { k: 'e'; e: string }
  | { k: 'ref'; c1: number; r1: number; c2: number; r2: number }
  | { k: 'u'; op: string; a: Node }
  | { k: 'b'; op: string; a: Node; b: Node }
  | { k: 'call'; fn: string; args: Node[] };

const cellName = (c: number, r: number) => String.fromCharCode(65 + c) + r;
const parseRef = (s: string): [number, number] => {
  const m = /^\$?([A-Z])\$?([1-9]\d{0,2})$/i.exec(s)!;
  return [m[1].toUpperCase().charCodeAt(0) - 65, +m[2]];
};

function tokenize(src: string): string[] {
  const toks: string[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch <= ' ') { i++; continue; }
    if (ch === '"') {
      let j = i + 1;
      while (j < src.length) {
        if (src[j] === '"') {
          if (src[j + 1] === '"') j += 2;
          else { j++; break; }
        } else j++;
      }
      toks.push(src.slice(i, j));
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '<>' || two === '<=' || two === '>=') { toks.push(two); i += 2; continue; }
    if ('+-*/^%&=<>(),:'.includes(ch)) { toks.push(ch); i++; continue; }
    const num = /^(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?/i.exec(src.slice(i));
    if (num) { toks.push(num[0]); i += num[0].length; continue; }
    const id = /^[$A-Za-z_][$A-Za-z0-9_]*/.exec(src.slice(i));
    if (id) { toks.push(id[0]); i += id[0].length; continue; }
    const err = /^#[A-Z0-9/]+[!?]?/i.exec(src.slice(i));
    if (err) { toks.push(err[0]); i += err[0].length; continue; }
    i++;
  }
  return toks;
}

const REF_RE = /^\$?[A-Z]\$?[1-9]\d{0,2}$/i;

function parseFormula(src: string): Node {
  const toks = tokenize(src);
  let pos = 0;
  const peek = () => toks[pos];
  const next = () => toks[pos++];

  const parseCmp = (): Node => {
    let a = parseCat();
    while (peek() === '=' || peek() === '<>' || peek() === '<' || peek() === '>' || peek() === '<=' || peek() === '>=') {
      a = { k: 'b', op: next(), a, b: parseCat() };
    }
    return a;
  };
  const parseCat = (): Node => {
    let a = parseAdd();
    while (peek() === '&') a = { k: 'b', op: next(), a, b: parseAdd() };
    return a;
  };
  const parseAdd = (): Node => {
    let a = parseMul();
    while (peek() === '+' || peek() === '-') a = { k: 'b', op: next(), a, b: parseMul() };
    return a;
  };
  const parseMul = (): Node => {
    let a = parsePow();
    while (peek() === '*' || peek() === '/') a = { k: 'b', op: next(), a, b: parsePow() };
    return a;
  };
  const parsePow = (): Node => {
    let a = parsePct();
    while (peek() === '^') a = { k: 'b', op: next(), a, b: parsePct() };
    return a;
  };
  const parsePct = (): Node => {
    let a = parseSign();
    while (peek() === '%') a = { k: 'u', op: next(), a };
    return a;
  };
  const parseSign = (): Node => {
    if (peek() === '+' || peek() === '-') return { k: 'u', op: next(), a: parseSign() };
    return parsePrimary();
  };
  const parsePrimary = (): Node => {
    const t = next();
    if (t === '(') {
      const a = parseCmp();
      next();
      return a;
    }
    if (t.startsWith('"')) return { k: 'v', v: t.slice(1, -1).replace(/""/g, '"') };
    if (t.startsWith('#')) return { k: 'e', e: t.toUpperCase() };
    if (/^\d|^\./.test(t)) return { k: 'v', v: +t };
    if (peek() === '(') {
      next();
      const args: Node[] = [];
      if (peek() !== ')') {
        args.push(parseCmp());
        while (peek() === ',') { next(); args.push(parseCmp()); }
      }
      next();
      return { k: 'call', fn: t.toUpperCase(), args };
    }
    const up = t.toUpperCase();
    if (up === 'TRUE') return { k: 'v', v: true };
    if (up === 'FALSE') return { k: 'v', v: false };
    if (REF_RE.test(t)) {
      const [c1, r1] = parseRef(t);
      if (peek() === ':') {
        next();
        const [c2, r2] = parseRef(next());
        return { k: 'ref', c1: Math.min(c1, c2), r1: Math.min(r1, r2), c2: Math.max(c1, c2), r2: Math.max(r1, r2) };
      }
      return { k: 'ref', c1, r1, c2: c1, r2: r1 };
    }
    return { k: 'e', e: '#NAME?' };
  };
  return parseCmp();
}

function collectRefs(node: Node, out: Set<string>, formulaSet: Set<string>) {
  if (node.k === 'ref') {
    for (let r = node.r1; r <= node.r2; r++) {
      for (let c = node.c1; c <= node.c2; c++) {
        const name = cellName(c, r);
        if (formulaSet.has(name)) out.add(name);
      }
    }
  } else if (node.k === 'u') collectRefs(node.a, out, formulaSet);
  else if (node.k === 'b') { collectRefs(node.a, out, formulaSet); collectRefs(node.b, out, formulaSet); }
  else if (node.k === 'call') for (const a of node.args) collectRefs(a, out, formulaSet);
}

const toNum = (v: Val): number => {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === undefined) return 0;
  const m = /^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)(%?)\s*$/i.exec(v);
  if (!m) throw '#VALUE!';
  const n = +m[1] / (m[2] ? 100 : 1);
  if (!Number.isFinite(n)) throw '#NUM!';
  return n;
};

const toInt = (v: Val): number => Math.trunc(toNum(v));

const toText = (v: Val): string => {
  if (typeof v === 'string') return v;
  if (v === undefined) return '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return v ? String(Number(v.toPrecision(15))) : '0';
};

const toBool = (v: Val): boolean => {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v === undefined) return false;
  const u = v.toUpperCase();
  if (u === 'TRUE') return true;
  if (u === 'FALSE') return false;
  throw '#VALUE!';
};

const typeRank = (v: number | string | boolean) =>
  typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2;

const cmpVals = (a: Val, b: Val): number => {
  if (a === undefined && b === undefined) return 0;
  if (a === undefined) a = typeof b === 'number' ? 0 : typeof b === 'string' ? '' : false;
  if (b === undefined) b = typeof a === 'number' ? 0 : typeof a === 'string' ? '' : false;
  const ra = typeRank(a), rb = typeRank(b);
  if (ra !== rb) return ra - rb;
  if (typeof a === 'string') {
    const x = a.toLowerCase(), y = (b as string).toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }
  return a < b ? -1 : a > b ? 1 : 0;
};

function solveWorkbook(text: string): string {
  const literals = new Map<string, Val>();
  const asts = new Map<string, Node>();
  const formulaOrder: string[] = [];

  for (const line of text.split('\n')) {
    if (!line) continue;
    const tab = line.indexOf('\t');
    const ref = line.slice(0, tab);
    const raw = line.slice(tab + 1);
    if (raw.startsWith('=')) {
      asts.set(ref, parseFormula(raw.slice(1)));
      formulaOrder.push(ref);
    } else if (raw.startsWith("'")) {
      literals.set(ref, raw.slice(1));
    } else if (raw === 'TRUE' || raw === 'FALSE') {
      literals.set(ref, raw === 'TRUE');
    } else if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
      literals.set(ref, +raw);
    } else {
      literals.set(ref, raw);
    }
  }

  const formulaSet = new Set(formulaOrder);
  const graph = new Map<string, Set<string>>();
  for (const [ref, ast] of asts) {
    const deps = new Set<string>();
    collectRefs(ast, deps, formulaSet);
    graph.set(ref, deps);
  }

  const cyclic = new Set<string>();
  for (const start of formulaOrder) {
    const seen = new Set<string>();
    const stack = [...(graph.get(start) ?? [])];
    while (stack.length) {
      const cur = stack.pop()!;
      if (cur === start) { cyclic.add(start); break; }
      if (seen.has(cur)) continue;
      seen.add(cur);
      for (const nxt of graph.get(cur) ?? []) stack.push(nxt);
    }
  }

  const cache = new Map<string, { ok: true; v: Val } | { ok: false; e: string }>();

  const getCell = (ref: string): Val => {
    if (cyclic.has(ref)) throw '#CIRC!';
    const ast = asts.get(ref);
    if (!ast) return literals.get(ref);
    const hit = cache.get(ref);
    if (hit) {
      if (hit.ok) return hit.v;
      throw hit.e;
    }
    try {
      const v = evalVal(ast);
      cache.set(ref, { ok: true, v });
      return v;
    } catch (e) {
      cache.set(ref, { ok: false, e: e as string });
      throw e;
    }
  };

  const rangeCells = (r: { c1: number; r1: number; c2: number; r2: number }): string[] => {
    const out: string[] = [];
    for (let row = r.r1; row <= r.r2; row++) {
      for (let col = r.c1; col <= r.c2; col++) out.push(cellName(col, row));
    }
    return out;
  };

  const lookup = (target: number | string | boolean, refs: string[], type: number): number => {
    let best = -1;
    for (let i = 0; i < refs.length; i++) {
      let v: Val;
      try { v = getCell(refs[i]); } catch { continue; }
      if (v === undefined || typeof v !== typeof target) continue;
      const c = cmpVals(v, target);
      if (type === 0) { if (c === 0) return i; }
      else if (type === 1) { if (c > 0) break; best = i; }
      else { if (c < 0) break; best = i; }
    }
    return best;
  };

  const evalVal = (node: Node): Val => {
    if (node.k === 'v') return node.v;
    if (node.k === 'e') throw node.e;
    if (node.k === 'ref') {
      if (node.c1 !== node.c2 || node.r1 !== node.r2) throw '#VALUE!';
      return getCell(cellName(node.c1, node.r1));
    }
    if (node.k === 'u') {
      const v = evalVal(node.a);
      if (node.op === '+') return v;
      if (node.op === '-') return -toNum(v) || 0;
      return toNum(v) / 100;
    }
    if (node.k === 'b') {
      const a = evalVal(node.a);
      const b = evalVal(node.b);
      if (node.op === '&') return toText(a) + toText(b);
      if (node.op === '=' || node.op === '<>' || node.op === '<' || node.op === '>' || node.op === '<=' || node.op === '>=') {
        const c = cmpVals(a, b);
        if (node.op === '=') return c === 0;
        if (node.op === '<>') return c !== 0;
        if (node.op === '<') return c < 0;
        if (node.op === '>') return c > 0;
        if (node.op === '<=') return c <= 0;
        return c >= 0;
      }
      const x = toNum(a), y = toNum(b);
      let r: number;
      if (node.op === '+') r = x + y;
      else if (node.op === '-') r = x - y;
      else if (node.op === '*') r = x * y;
      else if (node.op === '/') { if (y === 0) throw '#DIV/0!'; r = x / y; }
      else {
        if (x === 0 && y === 0) throw '#NUM!';
        if (x === 0 && y < 0) throw '#DIV/0!';
        if (x < 0 && y % 1 !== 0) throw '#NUM!';
        r = Math.pow(x, y);
      }
      if (!Number.isFinite(r)) throw '#NUM!';
      return r || 0;
    }
    const { fn, args } = node;
    const arity = (min: number, max = min) => {
      if (args.length < min || args.length > max) throw '#VALUE!';
    };
    const numArgs = (): number[] => {
      const nums: number[] = [];
      for (const a of args) {
        if (a.k === 'ref') {
          for (const cell of rangeCells(a)) {
            const v = getCell(cell);
            if (typeof v === 'number') nums.push(v);
          }
        } else {
          nums.push(toNum(evalVal(a)));
        }
      }
      return nums;
    };

    switch (fn) {
      case 'SUM': {
        arity(1, 999);
        let s = 0;
        for (const n of numArgs()) { s += n; if (!Number.isFinite(s)) throw '#NUM!'; }
        return s || 0;
      }
      case 'AVERAGE': {
        arity(1, 999);
        const ns = numArgs();
        if (!ns.length) throw '#DIV/0!';
        let s = 0;
        for (const n of ns) { s += n; if (!Number.isFinite(s)) throw '#NUM!'; }
        const r = s / ns.length;
        if (!Number.isFinite(r)) throw '#NUM!';
        return r || 0;
      }
      case 'MIN': {
        arity(1, 999);
        const ns = numArgs();
        return ns.length ? Math.min(...ns) || 0 : 0;
      }
      case 'MAX': {
        arity(1, 999);
        const ns = numArgs();
        return ns.length ? Math.max(...ns) || 0 : 0;
      }
      case 'COUNT': {
        arity(1, 999);
        let c = 0;
        for (const a of args) {
          if (a.k === 'ref') {
            for (const cell of rangeCells(a)) {
              try { if (typeof getCell(cell) === 'number') c++; } catch {}
            }
          } else {
            try {
              const v = evalVal(a);
              if (v !== undefined) { toNum(v); c++; }
            } catch {}
          }
        }
        return c;
      }
      case 'IF': {
        arity(2, 3);
        const cond = toBool(evalVal(args[0]));
        return cond ? evalVal(args[1]) : (args.length === 3 ? evalVal(args[2]) : false);
      }
      case 'VLOOKUP': {
        arity(3, 4);
        const target = evalVal(args[0]);
        if (target === undefined) throw '#N/A';
        const tbl = args[1];
        if (tbl.k !== 'ref') throw '#VALUE!';
        const col = toInt(evalVal(args[2]));
        const approx = args.length === 4 ? toBool(evalVal(args[3])) : true;
        const w = tbl.c2 - tbl.c1 + 1;
        if (col < 1) throw '#VALUE!';
        if (col > w) throw '#REF!';
        const col0: string[] = [];
        for (let row = tbl.r1; row <= tbl.r2; row++) col0.push(cellName(tbl.c1, row));
        const idx = lookup(target, col0, approx ? 1 : 0);
        if (idx < 0) throw '#N/A';
        return getCell(cellName(tbl.c1 + col - 1, tbl.r1 + idx));
      }
      case 'INDEX': {
        arity(2, 3);
        const rng = args[0];
        if (rng.k !== 'ref') throw '#VALUE!';
        const h = rng.r2 - rng.r1 + 1, w = rng.c2 - rng.c1 + 1;
        let row: number, col: number;
        if (args.length === 2) {
          const i = toInt(evalVal(args[1]));
          if (h === 1 && w > 1) { row = 1; col = i; }
          else { row = i; col = 1; }
        } else {
          row = toInt(evalVal(args[1]));
          col = toInt(evalVal(args[2]));
        }
        if (row < 1 || col < 1) throw '#VALUE!';
        if (row > h || col > w) throw '#REF!';
        return getCell(cellName(rng.c1 + col - 1, rng.r1 + row - 1));
      }
      case 'MATCH': {
        arity(2, 3);
        const target = evalVal(args[0]);
        if (target === undefined) throw '#N/A';
        const rng = args[1];
        if (rng.k !== 'ref') throw '#VALUE!';
        const type = args.length === 3 ? Math.sign(toInt(evalVal(args[2]))) : 1;
        const h = rng.r2 - rng.r1 + 1, w = rng.c2 - rng.c1 + 1;
        if (h > 1 && w > 1) throw '#N/A';
        const idx = lookup(target, rangeCells(rng), type);
        if (idx < 0) throw '#N/A';
        return idx + 1;
      }
      case 'CONCAT': {
        arity(1, 999);
        let s = '';
        for (const a of args) {
          if (a.k === 'ref') {
            for (const cell of rangeCells(a)) s += toText(getCell(cell));
          } else {
            s += toText(evalVal(a));
          }
        }
        return s;
      }
      case 'LEFT': {
        arity(1, 2);
        const s = toText(evalVal(args[0]));
        const n = args.length === 2 ? toInt(evalVal(args[1])) : 1;
        if (n < 0) throw '#VALUE!';
        return s.slice(0, n);
      }
      case 'RIGHT': {
        arity(1, 2);
        const s = toText(evalVal(args[0]));
        const n = args.length === 2 ? toInt(evalVal(args[1])) : 1;
        if (n < 0) throw '#VALUE!';
        return n ? s.slice(-n) : '';
      }
      case 'LEN': {
        arity(1);
        return toText(evalVal(args[0])).length;
      }
      case 'DATE': {
        arity(3);
        const y = toInt(evalVal(args[0]));
        const m = toInt(evalVal(args[1]));
        const d = toInt(evalVal(args[2]));
        if (y < 1900 || y > 9999) throw '#NUM!';
        const serial = Date.UTC(y, m - 1, d) / 864e5 + 25569;
        if (!Number.isFinite(serial) || serial < 61 || serial > 2958465) throw '#NUM!';
        return serial;
      }
      case 'YEAR':
      case 'MONTH':
      case 'DAY': {
        arity(1);
        const s = Math.floor(toNum(evalVal(args[0])));
        if (s < 61 || s > 2958465) throw '#NUM!';
        const dt = new Date((s - 25569) * 864e5);
        return fn === 'YEAR' ? dt.getUTCFullYear() : fn === 'MONTH' ? dt.getUTCMonth() + 1 : dt.getUTCDate();
      }
      default:
        throw '#NAME?';
    }
  };

  const out: string[] = [];
  for (const ref of formulaOrder) {
    let formatted: string;
    try {
      const v = getCell(ref);
      if (v === undefined) formatted = '0';
      else if (typeof v === 'number') formatted = String(v || 0);
      else if (typeof v === 'string') formatted = JSON.stringify(v);
      else formatted = v ? 'TRUE' : 'FALSE';
    } catch (e) {
      formatted = e as string;
    }
    out.push(`${ref}\t${formatted}\n`);
  }
  return out.join('');
}

for (const id of readdirSync(IN_DIR).sort()) {
  const wb = readFileSync(join(IN_DIR, id, 'workbook.txt'), 'utf8');
  mkdirSync(join(OUT_DIR, id), { recursive: true });
  writeFileSync(join(OUT_DIR, id, 'values.txt'), solveWorkbook(wb));
}
