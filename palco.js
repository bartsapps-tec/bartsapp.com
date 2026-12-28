// O palco da Bart's Apps: a logo em relevo, com luz e sombra calculadas ponto a ponto. Sem bibliotecas.
// Medidas em unidades da logo: quadro 104x104, peças 48x48, vão 8, arco 40, cantos 8, recorte 17, esfera 11.

const H = 7;                       // espessura das peças
const FOV = 15 * Math.PI / 180;
const RAIO = 11;
const LUZ = norm([-.50, .72, 1.05]);

/* ---------- contas ---------- */
function norm(v) { const l = Math.hypot(...v); return v.map(c => c / l); }
const trava = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mistura = (a, b, t) => a + (b - a) * t;
const mistura3 = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);
const suave = (a, b, x) => { const t = trava((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const suave5 = t => t * t * t * (t * (t * 6 - 15) + 10);
const saida = t => 1 - Math.pow(1 - trava(t), 4);
const mola = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-7 * t) * Math.cos(9.5 * t) * (1 - t);
const cor = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);

const mult = (a, b) => {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++)
    r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
  return r;
};
const giro = (rx, ry, rz) => {
  const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return [c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c];
};
const corpo = (p, r, sx = 1, sy = 1) => new Float32Array([r[0] * sx, r[1] * sx, r[2] * sx, 0, r[3] * sy, r[4] * sy, r[5] * sy, 0, r[6], r[7], r[8], 0, p[0], p[1], p[2], 1]);
const inverso = (p, r) => {
  const t = i => -(r[i * 3] * p[0] + r[i * 3 + 1] * p[1] + r[i * 3 + 2] * p[2]);
  return [r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0, t(0), t(1), t(2), 1];
};
const RETO = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* ---------- formas ---------- */
// Cada contorno recebe o recuo da borda e devolve [x, y, nx, ny], sempre com a mesma quantidade de pontos.
function arredondado(w, h, raios, seg = 10) {
  const [tl, tr, br, bl] = Array.isArray(raios) ? raios : [raios, raios, raios, raios];
  const cantos = [[w / 2 - tr, h / 2 - tr, tr, 0], [-w / 2 + tl, h / 2 - tl, tl, 1], [-w / 2 + bl, -h / 2 + bl, bl, 2], [w / 2 - br, -h / 2 + br, br, 3]];
  return d => cantos.flatMap(([cx, cy, r, q]) => Array.from({ length: seg + 1 }, (_, i) => {
    const a = (q + i / seg) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    return [cx + c * (r - d), cy + s * (r - d), c, s];
  }));
}
function comRecorte(seg = 14) {     // a peça 4, com o encaixe da esfera
  const base = arredondado(48, 48, 8, seg);
  return d => {
    const p = base(d).slice(0, (seg + 1) * 3), R = 17 + d, dy = -4 + d, lado = Math.sqrt(R * R - dy * dy);
    const a0 = Math.atan2(dy, -lado) + 2 * Math.PI, a1 = Math.atan2(lado, -dy), n = seg * 3;
    p.push([20 - lado, -24 + d, 0, -1]);
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a); p.push([20 + c * R, -20 + s * R, -c, -s]); }
    p.push([24 - d, -20 + lado, 1, 0]);
    return p;
  };
}
function poligono(pts) {
  const n = pts.length, lados = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  return d => pts.flatMap((p, i) => {
    const a = lados[(i + n - 1) % n], b = lados[i], k = 1 + a[0] * b[0] + a[1] * b[1];
    const x = p[0] - (a[0] + b[0]) / k * d, y = p[1] - (a[1] + b[1]) / k * d;
    if (k < 1.77) return [[x, y, ...a], [x, y, ...b]];
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return [[x, y, (a[0] + b[0]) / l, (a[1] + b[1]) / l]];
  });
}
function escudo(u) {
  const curva = (a, b, c, d) => Array.from({ length: 16 }, (_, i) => { const t = (i + 1) / 16, m = 1 - t; return [0, 1].map(k => m * m * m * a[k] + 3 * m * m * t * b[k] + 3 * m * t * t * c[k] + t * t * t * d[k]); });
  const pts = [[0, 72], [-58, 51], [-58, 5], ...curva([-58, 5], [-58, -35], [-33, -60], [0, -74]), ...curva([0, -74], [33, -60], [58, -35], [58, 5]), [58, 51]];
  return poligono(pts.map(p => [p[0] * u, p[1] * u]));
}
function sorriso(u) {
  const eixo = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [(-8 + 16 * t) * u, -(12 * t * (1 - t)) * u]; }), r = 1.15 * u, fora = [], dentro = [];
  eixo.forEach((p, i) => { const a = eixo[Math.max(0, i - 1)], b = eixo[Math.min(12, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * r, -(b[0] - a[0]) / l * r]; fora.push([p[0] + n[0], p[1] + n[1]]); dentro.unshift([p[0] - n[0], p[1] - n[1]]); });
  return poligono([...fora, ...dentro]);
}
function solido(contorno, alto, borda, { centro = [0, 0], tira = false, passos = 7 } = {}) {
  const v = [], idx = [], aneis = [[0, 0, 1, 0]];
  for (let i = 0; i <= passos; i++) { const a = i / passos * Math.PI / 2; aneis.push([borda * (1 - Math.cos(a)), alto - borda + borda * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  let n = 0;
  for (const [d, z, co, si] of aneis) { const c = contorno(d); n = c.length; for (const p of c) v.push(p[0], p[1], z, p[2] * co, p[3] * co, si); }
  for (let a = 0; a < aneis.length - 1; a++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = a * n, B = A + n; idx.push(A + i, A + j, B + j, A + i, B + j, B + i); }
  const topo = v.length / 6;
  for (const p of contorno(borda)) v.push(p[0], p[1], alto, 0, 0, 1);
  if (tira) for (let i = 0; i < n / 2 - 1; i++) idx.push(topo + i, topo + i + 1, topo + n - 2 - i, topo + i, topo + n - 2 - i, topo + n - 1 - i);
  else { v.push(...centro, alto, 0, 0, 1); for (let i = 0; i < n; i++) idx.push(topo + n, topo + i, topo + (i + 1) % n); }
  return { v, idx };
}
function esfera(a = 64, b = 40) {
  const v = [], idx = [];
  for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const t = j / b * Math.PI, f = i / a * 2 * Math.PI, n = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)]; v.push(...n.map(c => c * RAIO), ...n); }
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * (a + 1) + i; idx.push(p, p + a + 1, p + a + 2, p, p + a + 2, p + 1); }
  return { v, idx };
}

/* ---------- peças e ícones dos aplicativos ---------- */
// Ordem: 0 alto à esquerda, 1 alto à direita, 2 embaixo à esquerda, 3 embaixo à direita (com a esfera).
const PECAS = [
  { c: [24, 24], forma: arredondado(48, 48, [40, 8, 8, 8], 24) },
  { c: [80, 24], forma: arredondado(48, 48, [8, 40, 8, 8], 24) },
  { c: [24, 80], forma: arredondado(48, 48, 8, 14) },
  { c: [80, 80], forma: comRecorte(), centro: [-6, 6] },
];
const APAGADA = [cor('#1B3A56'), cor('#122A40')];
const CAPA = [null, [cor('#8ED0E4'), cor('#3C93B0')], null, [cor('#2C5678'), cor('#16324B')]];
const LOGO = [[cor('#FFFFFF'), cor('#C3D2DD')], CAPA[1], [cor('#FFFFFF'), cor('#C3D2DD')], [cor('#FFFFFF'), cor('#C3D2DD')]];
export const ORDEM = [1, 0, 2, 3, 1, 0];  // qual peça cada aplicativo ocupa, na ordem da página; as do alto recebem dois
const N = ORDEM.length;
const CORES_APP = [['#2B437C', '#14213D'], ['#2F7A5A', '#173B2C'], ['#434A55', '#1B1E23'], ['#E4EEF4', '#9DBACA'], ['#DA3A35', '#A3211E'], ['#2B2C31', '#0D0D0F']].map(p => p.map(cor));
const BRILHO_APP = ['#2A5878', '#256350', '#3C4A5C', '#2F6F8C', '#5E3340', '#4A3340'].map(cor);
const BRILHO = cor('#2A5878');

const ICONES = {   // na ordem da página, como em ORDEM
  // Simple Agenda: os dias sobem e o dia confirmado fica verde.
  0: (() => {
    const u = .4636, itens = [];
    for (let l = 0; l < 3; l++) for (let c = 0; c < 3; c++) {
      const meio = l === 1 && c === 1, cinza = cor('#51618A'), verde = cor('#12B886');
      itens.push({
        w: 16 * u, h: 16 * u, r: 4.5 * u, H: 2.2, b: .55, x: (c - 1) * 20 * u - 2, y: (1 - l) * 20 * u - 2, a: l ? cinza : cor('#E9F0F6'),
        move: (s, t) => {
          s.z = mistura(-2.4, 0, mola((t - .1 - (l + c) * .07) / .8));
          if (meio) { s.a = mistura3(cinza, verde, suave(1.15, 1.4, t)); s.z += -1.1 * Math.sin(Math.PI * trava((t - 1) / .3)) + 1.2 * mola((t - 1.3) / .7); }
        },
      });
    }
    for (const [w, h] of [[4, 11], [11, 4]]) itens.push({ w: w * u, h: h * u, r: 2 * u, H: 1, b: .3, x: -2, y: -2, a: cor('#FFFFFF'), move: (s, t) => { s.z = mistura(.2, 3.1, mola((t - 1.35) / .7)); s.sx = s.sy = saida((t - 1.35) / .35); } });
    return itens;
  })(),
  // GOShape: a Capitu.
  1: (() => {
    const u = .43, X = x => (x - 50) * u + 2, Y = y => -(y - 51) * u - 1, itens = [];
    const p = (x, y, w, h, r, H, b, c, atraso, extra) => itens.push({ x: X(x), y: Y(y), w: w * u, h: h * u, r: r * u, H, b, a: cor(c), move: (s, t) => { s.z = mistura(-H - .2, 0, mola((t - atraso) / .8)); extra?.(s, t); } });
    for (const x of [31, 69]) { p(x, 25, 15, 15, 7.49, 2.2, .9, '#A8693F', .42); p(x, 25, 7.6, 7.6, 3.79, 2.5, .3, '#7C4A2D', .46); }
    p(50, 53, 60, 64, 27, 3.4, 1.9, '#D69A5E', .1);
    p(50, 34, 62, 10, 4, 4.3, .7, '#3C9C97', .55);
    const pisca = (s, t) => { const c = t - 1.5, n = Math.floor(c / 3.6), d = c - n * 3.6; s.sy = c > 0 && n < 4 ? 1 - .9 * Math.sin(Math.PI * trava(d / .17)) : 1; };
    for (const x of [37, 63]) { p(x, 47, 7.6, 7.6, 3.79, 4.1, .5, '#3B2416', .3, pisca); p(x + 1.2, 45.8, 2.4, 2.4, 1.19, 4.4, .15, '#FFFFFF', .3, pisca); }
    p(50, 66.5, 34, 27, 13.49, 4.9, 1.5, '#A8714A', .22);
    for (const x of [43.5, 56.5]) p(x, 60, 5.2, 3.4, 1.69, 5.2, .25, '#5E3A26', .34);
    itens.push({ contorno: sorriso(u), chave: 'sorriso', tira: true, x: X(50), y: Y(70), w: 16 * u, h: 3 * u, r: u, H: 5.2, b: .22, a: cor('#5E3A26'), move: (s, t) => { s.z = mistura(-5.4, 0, mola((t - .4) / .8)); s.sx = mistura(.35, 1, saida((t - .8) / .5)); } });
    return itens;
  })(),
  // GuardianMemory: o G acende quadro a quadro.
  2: (() => {
    const u = .1725, letra = [[3, 0], [2, 0], [1, 0], [0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 3], [4, 2], [3, 2]], itens = [];
    for (let l = 0; l < 5; l++) for (let c = 0; c < 5; c++) {
      const n = letra.findIndex(p => p[0] === c && p[1] === l), acesa = cor(n > 9 ? '#F2A900' : '#7CC000'), base = cor('#3A4049');
      itens.push({
        w: 32 * u, h: 32 * u, r: 9 * u, H: 1.9, b: .5, x: (c - 2) * 39 * u, y: (2 - l) * 39 * u, a: base,
        move: (s, t) => {
          s.z = mistura(-2, -.9, mola((t - .05 - (l + c) * .035) / .7));
          if (n >= 0) { const q = t - .6 - n * .075; s.a = mistura3(base, acesa, suave(0, .16, q)); s.z += 1.1 * mola(q / .6); }
        },
      });
    }
    return itens;
  })(),
  // T-Acervo: o escudo sobe e o certo é traçado.
  3: (() => {
    const u = .226, dx = -4, dy = 3.4, P = (x, y) => [(x - 564) * u + dx, -(y - 334) * u + dy], g = 14.1 * u;
    const traco = (a, b, c, alto, atraso) => {
      const A = P(...a), B = P(...b), l = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      return { w: l + g, h: g, r: g / 2 - .001, H: alto, b: .5, x: 0, y: 0, ang, a: cor(c), move: (s, t) => { const k = saida((t - atraso) / .42); s.sx = mistura(g / (l + g), 1, k); s.x = mistura(A[0], (A[0] + B[0]) / 2, k); s.y = mistura(A[1], (A[1] + B[1]) / 2, k); s.z = mistura(-alto, 0, saida((t - atraso + .1) / .25)); } };
    };
    return [
      { contorno: escudo(u), chave: 'escudo', x: dx, y: dy, w: 112 * u, h: 130 * u, r: 44 * u, H: 3, b: .8, a: cor('#3F68B8'), b2: cor('#1D3468'), parte: 1, move: (s, t) => { s.z = mistura(-3.2, 0, mola((t - .1) / .9)); } },
      traco([533, 324.2], [558.7, 324.2], '#FFFFFF', 4.1, .7),
      traco([543.8, 341], [543.8, 362.6], '#45C98C', 4.4, 1),
      traco([543.8, 362.6], [597.6, 311.4], '#45C98C', 4.4, 1.2),
    ];
  })(),
  // Pers'Pro: as três barras da marca sobem, uma carga de cada vez.
  4: [[20, 32, 10, 40, 5], [33, 25, 9, 30, 4.5], [44.5, 25, 8, 20, 4]].map(([x, y, w, h, r], n) => {
    const u = .62, y0 = -(y - 31) * u - 1.5, atraso = .15 + n * .22;
    return { w: w * u, h: h * u, r: r * u - .001, H: 3, b: .9, x: (x - 31.75) * u - 2, y: y0, a: cor('#FFF1E4'), move: (s, t) => {
      const k = saida((t - atraso) / .6); s.z = mistura(-3.2, 0, mola((t - atraso) / .8)); s.sy = mistura(w / h, 1, k); s.y = y0 - h * u / 2 * (1 - s.sy);
    } };
  }),
  // Painel Maestro: os criativos saem de trás do primeiro, em leque.
  5: [[[[6, 7], [6, 25], [13, 25], [13, 7]], 3.8, '#E1251B', 0], [[[14.5, 8], [14.5, 24], [19.5, 22.7], [19.5, 9.3]], 2.9, '#B4B6BC', .45], [[[21, 9], [21, 23], [26, 21.4], [26, 10.6]], 2, '#74777F', .7]].map(([pts, H, c, atraso], n) => {
    const u = 1.32, X = v => (v - 16) * u + 1.6, x = X((pts[0][0] + pts[2][0]) / 2), w = (pts[2][0] - pts[0][0]) * u, h = (pts[1][1] - pts[0][1]) * u;
    return { contorno: poligono(pts.map(p => [X(p[0]) - x, -(p[1] - 16) * u])), chave: 'painel' + n, w, h, r: .5, H, b: .5, x, y: -1, a: cor(c), move: (s, t) => {
      const k = saida((t - atraso) / .7); s.x = n ? mistura(X(9.5), x, k) : x; s.z = mistura(-H - .2, 0, mola((t - (n ? atraso - .1 : .1)) / .8));
    } };
  }),
};

/* ---------- programa de luz ---------- */
const VERT = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uM, uVP; out vec3 vW, vN, vO;
void main(){ vO=aP; vec4 w=uM*vec4(aP,1.); vW=w.xyz; vN=mat3(uM)*aN; gl_Position=uVP*w; }`;

const FRAG = `#version 300 es
precision highp float; precision highp int;
in vec3 vW, vN, vO; out vec4 saida;
uniform int uTipo, uEu, uDono, uN;             // tipo: 0 parede, 1 peça, 2 ícone, 3 esfera
uniform vec2 uTela; uniform vec3 uOlho, uL, uA, uB, uBrilho;
uniform mat4 uInv[4]; uniform float uFraca[4];
uniform vec4 uT[26], uU[26], uOnda[4], uSome; uniform vec4 uBola; uniform vec3 uFoco;
uniform float uFantasma, uParte, uLampada;
const float ESP=${H.toFixed(1)};

float caixa(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
float forma(int i, vec2 p){
  float d=caixa(p,vec2(24.),8.);
  if(i==0 && p.x<16. && p.y>-16.) return length(p-vec2(16.,-16.))-40.;
  if(i==1 && p.x>-16. && p.y>-16.) return length(p-vec2(-16.,-16.))-40.;
  if(i==3) return max(d,17.-length(p-vec2(20.,-20.)));
  return d;
}
float granulo(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float some(vec2 uv){ return smoothstep(uSome.z,uSome.w,dot(uv,uSome.xy)); }

vec3 parede(vec2 uv){
  float t=clamp((uv.x*.8+(1.-uv.y)*.9)/1.7,0.,1.);
  vec3 c=mix(vec3(.00651,.02315,.05127),vec3(.00335,.00913,.01938),t);
  vec2 g=(uv-uFoco.xy)/vec2(.34,.45);
  return c+uBrilho*uFoco.z*exp(-dot(g,g));
}
// Sombra: segue o raio até a luz e mede a distância até o contorno de cada peça.
float sombra(vec3 p, vec3 n, vec2 uv, out float vao){
  float s=1.; vao=1.; float f=some(uv);
  for(int i=0;i<4;i++){
    if(i==uEu) continue;
    vec3 q=(uInv[i]*vec4(p,1.)).xyz; if(q.z>ESP) continue;
    vec3 l=mat3(uInv[i])*uL; float forca=mix(1.,f*.62,uFraca[i]);
    float t=max((ESP*.8-q.z)/max(l.z,.05),0.), b=.45+.30*t;
    s*=1.-.80*forca*(1.-smoothstep(-b,b*1.25,forma(i,q.xy+l.xy*t)));
    float alto=max(-q.z,0.), d=max(forma(i,q.xy),0.);
    vao*=1.-forca*.50*exp(-d/(1.6+.55*alto))/(1.+.10*alto);
    vao*=1.-forca*.22*exp(-d/(8.+alto))/(1.+.05*alto);
  }
  if(uTipo!=3){
    vec3 c=uBola.xyz-p; float t=dot(c,uL), d=length(c-uL*t)-uBola.w, b=.5+.16*max(t,0.);
    if(t>0.) s*=1.-.84*(1.-smoothstep(-b,b*1.3,d));
    float r2=dot(c,c); vao*=1.-.8*clamp(dot(n,c)/sqrt(r2),0.,1.)*uBola.w*uBola.w/r2;
  }
  if(uEu>=0 && uEu==uDono){                    // os relevos do ícone fazem sombra na peça
    vec3 q=(uInv[uEu]*vec4(p,1.)).xyz, l=mat3(uInv[uEu])*uL; q.z-=ESP;
    float ic=1., av=1.;
    for(int i=0;i<uN;i++){
      float topo=uU[i].y; if(topo<=.02 || topo*.92<=q.z) continue;
      float t=(topo*.85-q.z)/max(l.z,.05); if(t<=0.) continue;
      vec2 h=q.xy+l.xy*t-uT[i].xy; h=vec2(h.x*uU[i].z+h.y*uU[i].w,-h.x*uU[i].w+h.y*uU[i].z);
      float d=caixa(h,uT[i].zw,uU[i].x), b=.12+.28*t;
      ic=min(ic,1.-.72*(1.-smoothstep(-b,b*1.3,d)));
      av=min(av,1.-.30*exp(-max(d,0.)/1.1));
    }
    s*=ic; vao*=av;
  }
  return s;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uTela; vec3 n=normalize(vN), V=normalize(uOlho-vW);
  float vao, sb=sombra(vW,n,uv,vao); vec3 fundo=parede(uv), c;
  vec3 ambar=vec3(.8879,.3968,0.);
  if(uTipo==0){
    c=fundo*(.20+.80*sb)*vao;
  } else if(uTipo==3){
    vec3 m=normalize(mix(n,V,.18)), h=normalize(uL+V);
    float dif=max(dot(m,uL),0.)/uL.z*mix(.35,1.,sb), e=max(dot(m,h),0.);
    c=ambar*(.26+.76*dif)*mix(1.,vao,.5);
    c+=vec3(1.,.86,.55)*(.17*pow(e,24.)+.16*pow(e,190.))*sb;
    float bo=pow(1.-max(dot(n,V),0.),4.); c=mix(c,c*.6+fundo*3.,bo*.5);
  } else {
    float t=clamp((vO.x*.45-vO.y*.75)/58.+.5,0.,1.);
    vec3 base=uParte>.5 ? mix(uA,uB,smoothstep(-.06,.06,vO.x))*(1.12-.012*(8.-vO.y)) : mix(uA,uB,uTipo==1?t:0.);
    float dif=max(dot(n,uL),0.)/uL.z;
    float faixa=exp(-pow((dot(vW.xy,vec2(.62,-.78))-uFoco.x*90.-11.)/19.,2.));
    c=base*(.17*vao*(.7+.3*n.z)+.83*dif*sb*mix(1.,vao,.6)*(1.+.20*faixa));
    vec3 r=reflect(-V,n); float fr=.05+.95*pow(1.-max(dot(n,V),0.),5.);
    float janela=smoothstep(.80,.985,dot(r,normalize(vec3(-.52,.66,.54))));
    float lado=smoothstep(.72,1.,dot(r,normalize(vec3(.86,-.30,.36))));
    c+=vec3(.92,.97,1.)*janela*(.11+fr)*sb*(uTipo==1?1.:.8)+vec3(.20,.48,.66)*lado*(.05+.5*fr)*vao;
    if(uTipo==1) c=mix(c,mix(fundo*vao*(.3+.7*sb),c,.62*some(uv)),uFantasma);
  }
  if(uTipo!=3){                                // a esfera aquece o que está perto dela
    vec3 d=uBola.xyz-vW; float r2=dot(d,d);
    vec3 q=uTipo==0?vec3(.062,.026,.004):(mix(uA,uB,.5)*.5+dot(mix(uA,uB,.5),vec3(.33)))*vec3(.70,.33,.05);
    c+=q*max(dot(n,d)/sqrt(r2)+.12,0.)*uLampada*190./(r2+40.);
  }
  for(int i=0;i<4;i++){                        // onda de luz de cada encaixe
    float d=distance(vW.xy,uOnda[i].xy)-uOnda[i].z, w=.7+uOnda[i].z*.034;
    float a=exp(-d*d/(w*w))*uOnda[i].w; vec2 dir=normalize(vW.xy-uOnda[i].xy+1e-4);
    c+=(uTipo==0?vec3(.035,.115,.16):vec3(.07,.18,.25)*(.35+max(dot(n.xy,-dir),0.)*3.5))*a;
  }
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  saida=vec4(c+(granulo(gl_FragCoord.xy)+granulo(gl_FragCoord.yx+71.)-1.)*.0052,1.);
}`;

/* ---------- palco ---------- */
export function criarPalco(tela, { parado = false } = {}) {
  const gl = tela.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const compila = (tipo, txt) => { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  const vs = compila(gl.VERTEX_SHADER, VERT), fs = compila(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  const U = {}; for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(prog, i).name.replace('[0]', ''); U[n] = gl.getUniformLocation(prog, n); }
  const malhas = {};
  const envia = ({ v, idx }) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    return { vao, n: idx.length };
  };
  const desenha = m => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
  const mParede = envia({ v: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(p => [p[0] * 3000, p[1] * 3000, 0, 0, 0, 1]), idx: [0, 1, 2, 0, 2, 3] });
  const mEsfera = envia(esfera()), mPecas = PECAS.map(p => envia(solido(p.forma, H, 1.35, { centro: p.centro })));
  for (const lista of Object.values(ICONES)) for (const i of lista) {
    const k = i.chave || [i.w, i.h, i.r, i.H, i.b].join();
    i.malha = malhas[k] ??= envia(solido(i.contorno || arredondado(i.w, i.h, i.r, 8), i.H, i.b, { tira: i.tira, passos: 4 }));
  }
  gl.enable(gl.DEPTH_TEST);

  /* estado */
  const S = { P: 0, alvo: 0, mx: 0, my: 0, amx: 0, amy: 0, intro: parado ? 99 : 0, ritmo: 1, act: ORDEM.map(() => 0), sobre: -1, passa: [0, 0, 0, 0], escala: 1, nome: null };
  let W = 1, A = 1, larg = 1, altu = 1, cam = null, sujo = true, ultimo = 0, lentos = 0, medidos = 0, quando = {};
  const emPe = () => larg / altu < 1;

  // Enquadramentos: em pé o texto fica em cima e as peças embaixo; deitado, texto à esquerda.
  function vista(i) {
    const a = larg / altu, pe = emPe(); let h, x, y, gy = 0, gx = 0;
    if (i === 0) { h = pe ? Math.max(96 / a, 208) : 98.2; x = 120 - h * a / 2; y = pe ? 121 - h / 2 : 72.9; }
    else if (i > N) { h = pe ? Math.max(134 / a, 290) : Math.max(172, 292 / a); x = pe ? 52 : 52 - .235 * h * a; y = pe ? 54 - .20 * h : 54; }
    else {
      const [cx, cy] = PECAS[ORDEM[i - 1]].c; h = pe ? Math.max(80 / a, 172) : Math.max(84, 116 / a);
      x = pe ? cx : cx - .215 * h * a; y = pe ? cy - .17 * h : cy + 1; gy = pe ? -.12 : -.21; gx = pe ? .10 : .08;
    }
    return [x, -y, h, gy, gx];
  }
  function camera() {
    const i = Math.min(N, Math.floor(S.P)), t = suave5(S.P - i), a = vista(i), b = vista(i + 1), v = a.map((c, k) => mistura(c, b[k], t));
    v[2] += Math.sin(Math.PI * t) * (i === N ? 0 : 16);
    const gy = v[3] + S.mx * .035, gx = v[4] - S.my * .025, d = v[2] / 2 / Math.tan(FOV / 2);
    const alvo = [v[0], v[1], 3], olho = [alvo[0] + Math.sin(gy) * Math.cos(gx) * d, alvo[1] + Math.sin(gx) * d, alvo[2] + Math.cos(gy) * Math.cos(gx) * d];
    const z = norm(olho.map((c, k) => c - alvo[k])), x = norm(cruz([0, 1, 0], z)), y = cruz(z, x), f = 1 / Math.tan(FOV / 2), as = larg / altu, n = 4, F = 4000;
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -ponto(x, olho), -ponto(y, olho), -ponto(z, olho), 1];
    const Pj = [f / as, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0];
    cam = { dist: d, olho, x, y, z, as, tg: Math.tan(FOV / 2), VP: mult(Pj, V) };
  }
  // Do ponto da tela (px) para o plano de altura z, e de volta.
  function noPlano(px, py, zp) {
    const a = (px / larg * 2 - 1) * cam.tg * cam.as, b = (1 - py / altu * 2) * cam.tg, d = [0, 1, 2].map(k => cam.x[k] * a + cam.y[k] * b - cam.z[k]), t = (zp - cam.olho[2]) / d[2];
    return [cam.olho[0] + d[0] * t, cam.olho[1] + d[1] * t];
  }
  function naTela(p) { const v = cam.VP, w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w * .5 + .5) * larg, (.5 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w * .5) * altu]; }
  function pecaEm(px, py) {
    if (!cam) return -1;
    const [x, y] = noPlano(px, py, H);
    return PECAS.findIndex(({ c }) => Math.abs(x - c[0]) < 24 && Math.abs(-y - c[1]) < 24);
  }

  /* abertura: as peças encaixam na ordem oficial (3, 4, 1, 2) e a esfera acende o nome */
  const QUEDA = .62, ORDEM_ABRE = [2, 3, 0, 1], bate = i => .06 + ORDEM_ABRE.indexOf(i) * .19 + QUEDA;
  const ROLA = 1.02, FIM_ROLA = 2.06, POUSA = 2.68, FIM = 4.4;
  const SAIDAS = [[-34, 46, .7, .5, -.3], [40, 60, .8, -.6, .35], [-30, -52, -.7, .5, .3], [52, -40, -.6, -.7, -.35]];
  // Onde a esfera descansa em cada parada, e por onde passa: ela corre pelos vãos entre as peças.
  const REPOUSO = [[100, -100, 11, 1], [104.5, -50.5, 14, .62], [50.5, -50.5, 14, .62], [50.5, -104.5, 14, .62], [100, -100, 15, .94], [104.5, -50.5, 14, .62], [50.5, -50.5, 14, .62], [100, -100, 11, 1]];
  const DESVIO = [[124, -80, 26, .9], [78, -52, 9, .62], [52, -78, 9, .62], [76, -124, 20, .7], [124, -80, 26, .9], [78, -52, 9, .62], [80, -74, 40, .8]];
  function bola(t) {
    if (t < ROLA) return [0, 0, 9999, 1];
    if (t < POUSA && S.nome) {
      const zb = RAIO, { x1, y } = S.nome, ini = noPlano(-larg * .12, y, zb), fim = noPlano(x1, y, zb), k = trava((t - ROLA) / (FIM_ROLA - ROLA)), kk = k * .72 + suave(0, 1, k) * .28;
      if (t < FIM_ROLA) return [mistura(ini[0], fim[0], kk), mistura(ini[1], fim[1], kk), zb, 1];
      const s = (t - FIM_ROLA) / (POUSA - FIM_ROLA), q = REPOUSO[0];
      return [mistura(fim[0], q[0], s), mistura(fim[1], q[1], s) + Math.sin(Math.PI * s) * 16, mistura(zb, q[2], s) + Math.sin(Math.PI * s) * 46, 1];
    }
    const i = Math.min(N, Math.floor(S.P)), s = suave5(S.P - i), a = REPOUSO[i], c = DESVIO[i], b = REPOUSO[i + 1], r = [0, 1, 2, 3].map(k => (1 - s) * (1 - s) * a[k] + 2 * s * (1 - s) * c[k] + s * s * b[k]);
    const q = t - POUSA; if (q < .9) r[2] += Math.abs(Math.sin(q * 9.5)) * Math.exp(-6 * q) * 7;
    return r;
  }

  // Qual aplicativo a peça mostra agora: o que está em cena; fora disso, o primeiro dela.
  const appDe = peca => { const k = ORDEM.findIndex((q, k) => q === peca && Math.abs(S.P - k - 1) < 1); return k < 0 ? ORDEM.indexOf(peca) : k; };

  function pinta() {
    camera();
    const t = S.intro, comeco = suave5(trava(1 - S.P)), fim = suave5(trava(S.P - N)), apps = PECAS.map((_, i) => appDe(i)), focos = apps.map(k => suave5(trava(1 - Math.abs(S.P - k - 1))));
    gl.viewport(0, 0, W, A); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const inv = [], fraca = [], est = PECAS.map((p, i) => {
      const foco = focos[i], passa = S.passa[i], app = Math.max(foco, passa * fim * .98), capa = CAPA[i] ? comeco : 0, solida = trava(capa + app + fim);
      let [cA, cB] = APAGADA;
      if (CAPA[i]) { cA = mistura3(cA, CAPA[i][0], capa); cB = mistura3(cB, CAPA[i][1], capa); }
      cA = mistura3(mistura3(cA, LOGO[i][0], fim), CORES_APP[apps[i]][0], app); cB = mistura3(mistura3(cB, LOGO[i][1], fim), CORES_APP[apps[i]][1], app);
      const vivo = Math.max(foco, passa * .5);
      let pos = [p.c[0], -p.c[1], mistura(-4.7, -.6, solida) + foco * 9.5 + passa * (1 - foco) * 3.4], rot = [(-.05 - S.my * .10) * vivo, (.10 + S.mx * .14) * vivo, 0];
      const u = (t - (bate(i) - QUEDA)) / QUEDA;
      if (u < 1) {
        const k = 1 - Math.pow(trava(u), 2.3), g = Math.pow(1 - trava(u), 1.35), s = SAIDAS[i];
        pos = [pos[0] + s[0] * k * .9, pos[1] + s[1] * k * .9, mistura(pos[2], cam.dist * .80, k)]; rot = [s[2] * g * 1.5, s[3] * g * 1.5, s[4] * g];
        if (u <= 0) pos[2] = 9999;
      } else if (t < 90) { const q = t - bate(i); if (q < 1) pos[2] += Math.abs(Math.sin(q * 15)) * Math.exp(-9 * q) * 3.2; }
      const r = giro(...rot); inv.push(...inverso(pos, r)); fraca.push((1 - solida) * suave(0, .8, t - bate(i)));
      return { cA, cB, M: corpo(pos, r) };
    });
    const b = bola(t), lampada = mistura(suave(ROLA - .2, ROLA + .2, t) * 1.9, .55, suave(POUSA - .1, POUSA + .8, t));
    const ondas = []; for (let i = 0; i < 4; i++) { const q = t - bate(i); ondas.push(PECAS[i].c[0], -PECAS[i].c[1], 20 + saida(q / 1.5) * 120, q > 0 && q < 1.1 ? .62 * (1 - q / 1.1) ** 1.6 : 0); }
    const qb = t - POUSA; if (qb > 0 && qb < 1.3) ondas.splice(0, 4, 100, -100, 13 + saida(qb / 1.5) * 130, (1 - qb / 1.3) ** 1.6);

    const lista = [];
    S.act.forEach((ta, k) => { const i = ORDEM[k]; if (ta > 0 && apps[i] === k) for (const ic of ICONES[k]) { const s = { x: ic.x, y: ic.y, z: 0, sx: 1, sy: 1, a: ic.a, ic, i }; ic.move(s, ta); lista.push(s); } });
    const dono = ORDEM[S.act.indexOf(Math.max(...S.act))], T = new Float32Array(104), Q = new Float32Array(104); let n = 0;
    for (const s of lista) if (s.i === dono && n < 26) { const w = s.ic.w / 2 * s.sx, h = s.ic.h / 2 * s.sy, a = s.ic.ang || 0; T.set([s.x, s.y, w, h], n * 4); Q.set([Math.min(s.ic.r, w, h), s.z + s.ic.H, Math.cos(a), Math.sin(a)], n * 4); n++; }

    const brilho = focos.reduce((c, f, i) => mistura3(c, BRILHO_APP[apps[i]], f), BRILHO), pe = emPe();
    gl.uniformMatrix4fv(U.uVP, false, cam.VP); gl.uniform2f(U.uTela, W, A); gl.uniform3fv(U.uOlho, cam.olho);
    gl.uniform3fv(U.uL, norm([LUZ[0] + S.mx * .16, LUZ[1] + S.my * -.12, LUZ[2]]));
    gl.uniform3fv(U.uBrilho, brilho); gl.uniform3f(U.uFoco, (pe ? .62 : .74) + S.mx * .05, (pe ? .42 : mistura(.79, .56, trava(S.P))) - S.my * .04, .36);
    gl.uniform4f(U.uSome, pe ? 0 : 1, pe ? -1 : 0, pe ? -.66 : .32, pe ? -.40 : .60); gl.uniform1f(U.uLampada, lampada);
    gl.uniformMatrix4fv(U.uInv, false, new Float32Array(inv)); gl.uniform1fv(U.uFraca, fraca); gl.uniform4f(U.uBola, b[0], b[1], b[2], RAIO * b[3]); gl.uniform4fv(U.uOnda, ondas);
    gl.uniform1i(U.uDono, n ? dono : -2); gl.uniform1i(U.uN, n); gl.uniform4fv(U.uT, T); gl.uniform4fv(U.uU, Q);
    gl.uniform1i(U.uTipo, 1); gl.uniform1f(U.uParte, 0);
    est.forEach((e, i) => { gl.uniform1i(U.uEu, i); gl.uniform3fv(U.uA, e.cA); gl.uniform3fv(U.uB, e.cB); gl.uniform1f(U.uFantasma, fraca[i]); gl.uniformMatrix4fv(U.uM, false, e.M); desenha(mPecas[i]); });
    gl.uniform1i(U.uTipo, 2); gl.uniform1f(U.uFantasma, 0);
    for (const s of lista) {
      if (s.z + s.ic.H <= 0 || s.sx < .02) continue;
      gl.uniform1i(U.uEu, s.i); gl.uniform3fv(U.uA, s.a); gl.uniform3fv(U.uB, s.ic.b2 || s.a); gl.uniform1f(U.uParte, s.ic.parte || 0);
      gl.uniformMatrix4fv(U.uM, false, mult(est[s.i].M, corpo([s.x, s.y, H + s.z], giro(0, 0, s.ic.ang || 0), s.sx, s.sy))); desenha(s.ic.malha);
    }
    gl.uniform1i(U.uEu, -1); gl.uniform1i(U.uTipo, 3); gl.uniformMatrix4fv(U.uM, false, corpo(b, RETO.map(c => c * b[3]))); desenha(mEsfera);
    gl.uniform1i(U.uTipo, 0); gl.uniformMatrix4fv(U.uM, false, corpo([0, 0, 0], RETO)); desenha(mParede);
    quando.quadro?.({ bola: naTela(b), rolando: t >= ROLA, pousou: t >= POUSA });
  }

  const resumo = () => [S.P, S.mx, S.my, ...S.passa].map(v => v.toFixed(5)).join();
  function quadroNovo(agora) {
    requestAnimationFrame(quadroNovo);
    const real = agora - (ultimo || agora), dt = Math.min(.05, real / 1000); ultimo = agora;
    if (document.hidden) return;
    const antes = resumo();
    if (S.intro < FIM) { S.intro += dt * S.ritmo; sujo = true; }
    const vai = (v, a, k) => parado || Math.abs(a - v) < .0004 ? a : v + (a - v) * (1 - Math.exp(-k * dt));
    S.P = vai(S.P, parado ? Math.round(S.alvo) : S.alvo, 7); S.mx = vai(S.mx, S.amx, 4); S.my = vai(S.my, S.amy, 4);
    S.passa = S.passa.map((v, i) => vai(v, S.sobre === i ? 1 : 0, 9));
    S.act = S.act.map((v, k) => {
      const perto = Math.abs(S.P - k - 1) < .36 || (S.P > N + .7 && S.sobre === ORDEM[k] && appDe(ORDEM[k]) === k);
      const novo = parado ? (perto ? 9 : 0) : perto ? Math.min(v + dt, 17) : Math.max(0, Math.min(v, .5) - dt * 1.6);
      // depois do gesto principal, só a Capitu (que pisca) continua pedindo quadros
      if (novo !== v && (!perto || novo < 2.6 || k === 1)) sujo = true;
      return novo;
    });
    if (resumo() !== antes) sujo = true;
    if (!sujo) { medidos = lentos = 0; return; }
    sujo = false; pinta();
    // Aparelho mais fraco: baixa a resolução em vez de engasgar.
    if (real < 200) { medidos++; if (real > 26) lentos++; if (medidos === 24) { if (lentos > 11 && S.escala > .5) { S.escala *= .8; ajusta(); } medidos = lentos = 0; } }
  }
  function ajusta() {
    larg = tela.clientWidth || 1; altu = tela.clientHeight || 1;
    const e = Math.min(devicePixelRatio || 1, 2) * S.escala; W = Math.round(larg * e); A = Math.round(altu * e);
    tela.width = W; tela.height = A; sujo = true;
  }
  new ResizeObserver(ajusta).observe(tela); ajusta();
  tela.addEventListener('webglcontextlost', () => quando.perdeu?.());

  return {
    comecar(eventos) { quando = eventos; requestAnimationFrame(quadroNovo); },
    rolar(p) { S.alvo = p; if (p > .15 && S.intro < FIM) S.ritmo = 4; },
    pular(p) { S.P = S.alvo = p; S.intro = 99; sujo = true; },
    mouse(x, y) { S.amx = trava(x, -1, 1); S.amy = trava(y, -1, 1); },
    sobre(i) { S.sobre = i; },
    nome(caixa) { S.nome = caixa; },
    pecaEm,
  };
}
