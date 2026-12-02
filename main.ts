import * as f from 'node:fs';
let I = process.env.MAKEFUN_INPUT_DIR || '/input', O = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let E = (e: string): never => { throw e; };
let Q = (s: string) => [s.toUpperCase().replace(/\$/g, '').charCodeAt(0) - 65, +s.replace(/.*\D/, '')];
let R = (a: string, b = a) => {
  let [c1, r1] = Q(a), [c2, r2] = Q(b), o: any = [];
  if (c1 > c2) [c1, c2] = [c2, c1];
  if (r1 > r2) [r1, r2] = [r2, r1];
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) o.push(String.fromCharCode(65 + c) + r);
  o.w = c2 - c1 + 1; o.h = r2 - r1 + 1;
  return o;
};
let OPS = [['=', '<>', '<', '>', '<=', '>='], ['&'], ['+', '-'], ['*', '/'], ['^']];
let RK = (v: any) => typeof v == 'number' ? 0 : typeof v == 'string' ? 1 : 2;
let CM = (a: any, b: any) => {
  if (a == null && b == null) return 0;
  if (a == null) a = typeof b == 'number' ? 0 : typeof b == 'string' ? '' : !1;
  if (b == null) b = typeof a == 'number' ? 0 : typeof a == 'string' ? '' : !1;
  let d = RK(a) - RK(b);
  if (d) return d;
  if (typeof a == 'string') a = a.toLowerCase(), b = b.toLowerCase();
  return a < b ? -1 : +(a > b);
};
let AR = (a: any[], m: number, x = m) => (a.length < m || a.length > x) && E('#VALUE!');
for (let d of f.readdirSync(I).sort()) {
  let V: any = {}, F: any = {}, L: string[] = [], D: any = {}, T0: any = {}, CY: any = {}, C: any = {}, ER: any = {};
  for (let l of f.readFileSync(I + '/' + d + '/workbook.txt', 'utf8').split('\n')) if (l) {
    let [k, s] = l.split('\t');
    s[0] == '=' ? (F[k] = s.slice(1), L.push(k)) : V[k] = s[0] == "'" ? s.slice(1) : s == 'TRUE' ? !0 : s == 'FALSE' ? !1 : /^-?\d+(\.\d+)?$/.test(s) ? +s : s;
  }
  let G = (k: string): any => {
    if (CY[k]) E('#CIRC!');
    if (!(k in F)) return V[k];
    if (k in ER) E(ER[k]);
    if (k in C) return C[k];
    try { return C[k] = U(T0[k]()); } catch (e) { E(ER[k] = e as string); }
  };
  let U = (v: any) => Array.isArray(v) ? v.length > 1 ? E('#VALUE!') : G(v[0]) : v;
  let N = (v: any): number => {
    v = U(v);
    if (typeof v == 'number') return v;
    if (typeof v == 'boolean') return +v;
    if (v == null) return 0;
    let m = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(%?)\s*$/i.exec(v);
    if (!m) E('#VALUE!');
    let n = +m![1] / (m![2] ? 100 : 1);
    return isFinite(n) ? n : E('#NUM!');
  };
  let J = (v: any) => Math.trunc(N(v));
  let S = (v: any): string => (v = U(v), typeof v == 'string' ? v : v == null ? '' : typeof v == 'boolean' ? v ? 'TRUE' : 'FALSE' : v ? '' + Number(v.toPrecision(15)) : '0');
  let B = (v: any): boolean => {
    v = U(v);
    if (typeof v == 'boolean') return v;
    if (typeof v == 'number') return !!v;
    if (v == null) return !1;
    let u = v.toUpperCase();
    return u == 'TRUE' ? !0 : u == 'FALSE' ? !1 : E('#VALUE!');
  };
  let BO = (o: string, a: any, b: any) => {
    if (o == '&') return S(a) + S(b);
    if ('=<>'.includes(o[0])) {
      let c = CM(a, b);
      return o == '=' ? !c : o == '<>' ? !!c : o == '<' ? c < 0 : o == '>' ? c > 0 : o == '<=' ? c <= 0 : c >= 0;
    }
    a = N(a); b = N(b);
    if (o == '/' && !b) E('#DIV/0!');
    if (o == '^') { if (!a && !b || a < 0 && b % 1) E('#NUM!'); if (!a && b < 0) E('#DIV/0!'); }
    let r = o == '+' ? a + b : o == '-' ? a - b : o == '*' ? a * b : o == '/' ? a / b : a ** b;
    return isFinite(r) ? r || 0 : E('#NUM!');
  };
  let NA = (a: any[]) => {
    AR(a, 1, 9e9);
    let r: number[] = [];
    for (let t of a) {
      let x = t();
      if (Array.isArray(x)) for (let c of x) { let v = G(c); if (typeof v == 'number') r.push(v); }
      else r.push(N(x));
    }
    return r;
  };
  let SM = (ns: number[]) => { let s = 0; for (let n of ns) if (!isFinite(s += n)) E('#NUM!'); return s || 0; };
  let LK = (v: any, refs: string[], p: number) => {
    let b = -1;
    for (let i = 0; i < refs.length; i++) {
      let x;
      try { x = G(refs[i]); } catch { continue; }
      if (x == null || typeof x != typeof v) continue;
      let c = CM(x, v);
      if (!p) { if (!c) return i; }
      else if (p > 0) { if (c > 0) break; b = i; }
      else { if (c < 0) break; b = i; }
    }
    return b;
  };
  let DT = (a: any[]) => { AR(a, 1); let s = Math.floor(N(a[0]())); if (s < 61 || s > 2958465) E('#NUM!'); return new Date((s - 25569) * 864e5); };
  let FN: any = {
    SUM: (a: any[]) => SM(NA(a)),
    AVERAGE: (a: any[]) => { let n = NA(a); if (!n.length) E('#DIV/0!'); let r = SM(n) / n.length; return isFinite(r) ? r || 0 : E('#NUM!'); },
    MIN: (a: any[]) => { let n = NA(a); return n.length ? n.reduce((x, y) => x < y ? x : y) || 0 : 0; },
    MAX: (a: any[]) => { let n = NA(a); return n.length ? n.reduce((x, y) => x > y ? x : y) || 0 : 0; },
    COUNT: (a: any[]) => { AR(a, 1, 9e9); let c = 0; for (let t of a) try { let x = t(); if (Array.isArray(x)) for (let k of x) try { if (typeof G(k) == 'number') c++; } catch {} else if (x != null) N(x), c++; } catch {} return c; },
    IF: (a: any[]) => (AR(a, 2, 3), B(a[0]()) ? U(a[1]()) : a[2] ? U(a[2]()) : !1),
    VLOOKUP: (a: any[]) => { AR(a, 3, 4); let v = U(a[0]()); if (v == null) E('#N/A'); let t = a[1](); if (!Array.isArray(t)) E('#VALUE!'); let k = J(a[2]()), p = a[3] ? B(a[3]()) : 1; if (k < 1) E('#VALUE!'); if (k > t.w) E('#REF!'); let i = LK(v, t.filter((_: any, j: number) => !(j % t.w)), p ? 1 : 0); return i < 0 ? E('#N/A') : G(t[i * t.w + k - 1]); },
    INDEX: (a: any[]) => { AR(a, 2, 3); let t = a[0](); if (!Array.isArray(t)) E('#VALUE!'); let r = J(a[1]()), c = 1; a[2] ? c = J(a[2]()) : t.h == 1 && t.w > 1 && (c = r, r = 1); if (r < 1 || c < 1) E('#VALUE!'); if (r > t.h || c > t.w) E('#REF!'); return G(t[(r - 1) * t.w + c - 1]); },
    MATCH: (a: any[]) => { AR(a, 2, 3); let v = U(a[0]()); if (v == null) E('#N/A'); let t = a[1](); if (!Array.isArray(t)) E('#VALUE!'); let p = a[2] ? Math.sign(J(a[2]())) : 1; if (t.h > 1 && t.w > 1) E('#N/A'); let i = LK(v, t, p); return i < 0 ? E('#N/A') : i + 1; },
    CONCAT: (a: any[]) => { AR(a, 1, 9e9); let s = ''; for (let t of a) { let x = t(); if (Array.isArray(x)) for (let c of x) s += S(G(c)); else s += S(x); } return s; },
    LEFT: (a: any[]) => { AR(a, 1, 2); let s = S(a[0]()), n = a[1] ? J(a[1]()) : 1; return n < 0 ? E('#VALUE!') : s.slice(0, n); },
    RIGHT: (a: any[]) => { AR(a, 1, 2); let s = S(a[0]()), n = a[1] ? J(a[1]()) : 1; return n < 0 ? E('#VALUE!') : n ? s.slice(-n) : ''; },
    LEN: (a: any[]) => (AR(a, 1), S(a[0]()).length),
    DATE: (a: any[]) => { AR(a, 3); let y = J(a[0]()), m = J(a[1]()), dy = J(a[2]()); if (y < 1900 || y > 9999) E('#NUM!'); let s = Date.UTC(y, m - 1, dy) / 864e5 + 25569; return !isFinite(s) || s < 61 || s > 2958465 ? E('#NUM!') : s; },
    YEAR: (a: any[]) => DT(a).getUTCFullYear(),
    MONTH: (a: any[]) => DT(a).getUTCMonth() + 1,
    DAY: (a: any[]) => DT(a).getUTCDate(),
  };
  for (let k of L) {
    let T = F[k].match(/"([^"]|"")*"|<>|<=|>=|#[A-Z0-9/]+[!?]?|\d+(?:\.\d+)?|\.\d+|\$?[A-Za-z_][\w$]*|\S/gi) || [], p = 0, dp = new Set<string>();
    let pe = (l = 0): any => {
      let a = l < 5 ? pe(l + 1) : pp();
      while (OPS[l]?.includes(T[p])) { let o = T[p++], b = l < 5 ? pe(l + 1) : pp(), x = a; a = () => BO(o, U(x()), U(b())); }
      return a;
    };
    let pp = (): any => { let a = ps(); while (T[p] == '%') { p++; let x = a; a = () => N(x()) / 100; } return a; };
    let ps = (): any => { let t = T[p]; if (t == '+' || t == '-') { p++; let x = ps(); return t == '+' ? () => U(x()) : () => -N(x()) || 0; } return pa(); };
    let pa = (): any => {
      let t = T[p++];
      if (t == '(') { let a = pe(); p++; return a; }
      if (t[0] == '"') { let s = t.slice(1, -1).replace(/""/g, '"'); return () => s; }
      if (t[0] == '#') { let e = t.toUpperCase(); return () => E(e); }
      if (/^[\d.]/.test(t)) return () => +t;
      if (T[p] == '(') {
        p++;
        let a: any[] = [], u = t.toUpperCase();
        if (T[p] != ')') { a.push(pe()); while (T[p] == ',') p++, a.push(pe()); }
        p++;
        return () => FN[u] ? FN[u](a) : E('#NAME?');
      }
      let u = t.toUpperCase();
      if (u == 'TRUE' || u == 'FALSE') return () => u == 'TRUE';
      if (/^\$?[A-Z]\$?[1-9]\d{0,2}$/.test(u)) {
        let r = T[p] == ':' ? (p++, R(u, T[p++])) : R(u);
        for (let c of r) if (c in F) dp.add(c);
        return () => r;
      }
      return () => E('#NAME?');
    };
    T0[k] = pe(); D[k] = [...dp];
  }
  for (let k of L) {
    let s = new Set(), st = [...D[k]];
    while (st.length) { let c = st.pop(); if (c == k) { CY[k] = 1; break; } if (!s.has(c)) s.add(c), st.push(...D[c]); }
  }
  let o = '';
  for (let k of L) {
    let v;
    try { let x = G(k); v = x == null ? '0' : typeof x == 'number' ? '' + (x || 0) : typeof x == 'string' ? JSON.stringify(x) : x ? 'TRUE' : 'FALSE'; } catch (e) { v = e; }
    o += k + '\t' + v + '\n';
  }
  f.mkdirSync(O + '/' + d, { recursive: true });
  f.writeFileSync(O + '/' + d + '/values.txt', o);
}
