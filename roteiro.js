// Liga a página ao palco 3D: rolagem, mouse, toque e o nome que acende com a esfera.
import { criarPalco, ORDEM } from './palco.js?v=2';

const raiz = document.documentElement, $ = s => document.querySelector(s), todos = s => [...document.querySelectorAll(s)];
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
const palco = criarPalco($('.palco'), { parado });
const sem3d = () => { raiz.className = 'sem3d'; };

// quem não tem programa de email no computador fica com o endereço copiado
$('.email').addEventListener('click', e => navigator.clipboard?.writeText(e.currentTarget.href.slice(7)).then(() => { const b = $('.email'); b.textContent = 'Email copiado'; setTimeout(() => { b.textContent = 'Enviar email'; }, 2500); }, () => {}));

// a seta aparece quando a capa já ficou para trás
const seta = () => $('.subir').classList.toggle('sim', scrollY > innerHeight * .6);
addEventListener('scroll', seta, { passive: true }); seta();

if (!palco) sem3d(); else {
  const secoes = todos('main > section'), FIM = secoes.length - 1, letras = todos('.nome path:not(.apostrofo)'), apostrofo = $('.apostrofo');
  const depois = [$('.frase'), $('.capa .botao')];
  let centros = [], paradas = [], P = 0, mouse = null;

  function mede() {
    const y = scrollY, tela = innerHeight;
    paradas = secoes.map((s, i) => { const r = s.getBoundingClientRect(), topo = r.top + y; return [topo, i === 0 || i === FIM ? topo : topo + r.height - tela]; });
    const n = $('.nome').getBoundingClientRect();
    centros = letras.map(l => { const r = l.getBoundingClientRect(); return r.left + r.width / 2; });
    palco.nome({ x1: n.right, y: n.top + y + n.height * .42 });
  }
  // 0 = capa, depois os aplicativos, FIM = empresa; cada parada segura um trecho da rolagem
  function onde() {
    const y = scrollY; let i = 0; while (i < FIM && y >= paradas[i + 1][0]) i++;
    if (i === FIM || y <= paradas[i][1]) return i;
    return i + Math.min(1, (y - paradas[i][1]) / Math.max(1, paradas[i + 1][0] - paradas[i][1]));
  }
  const acende = e => e.classList.add('acesa');
  const tudo = () => { [...letras, apostrofo, ...depois].forEach(acende); };
  // o texto que sai some junto com a câmera, antes de chegar ao menu
  const menu = $('.topo'), textos = [[$('.capa'), 0], ...todos('.texto').map((t, i) => [t, i + 1])];
  function some() { for (const [t, i] of textos) { const v = Math.max(0, Math.min(1, (.36 - Math.abs(P - i)) / .2)); t.style.opacity = v; t.style.visibility = v ? '' : 'hidden'; }
    const v = Math.max(0, 1 - Math.max(0, scrollY - (paradas[FIM]?.[0] ?? 1e9)) / 90); menu.style.opacity = v; menu.style.visibility = v ? '' : 'hidden'; }
  function rola() { P = onde(); some(); palco.rolar(P); if (mouse) passa(mouse); }
  function passa(e) {
    mouse = e; palco.mouse(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    const livre = (P < .3 || P > FIM - .2) && !e.target.closest?.('a, h1, h2, p, footer'), i = livre ? palco.pecaEm(e.clientX, e.clientY) : -1;
    palco.sobre(i); raiz.classList.toggle('mao', i >= 0); return i;
  }

  mede(); P = onde(); some();
  if (parado || P > .15) { raiz.classList.toggle('parado', parado); tudo(); palco.pular(parado ? Math.round(P) : P); }
  palco.comecar({
    quadro({ bola, rolando, pousou }) {
      if (rolando) letras.forEach((l, i) => { if (pousou || bola[0] > centros[i]) acende(l); });
      if (letras[4].classList.contains('acesa')) depois.forEach(acende);
      if (pousou) acende(apostrofo);
    },
    perdeu: sem3d,
  });
  addEventListener('scroll', rola, { passive: true });
  addEventListener('resize', () => { mede(); rola(); });
  document.fonts.ready.then(() => { mede(); rola(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !parado) passa(e); }, { passive: true });
  document.addEventListener('mouseleave', () => { mouse = null; palco.sobre(-1); palco.mouse(0, 0); });
  addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const i = passa(e);
    if (i < 0) return;
    // no toque, a peça mostra o aplicativo; no mouse, que já mostrou ao passar, o clique leva até ele
    if (e.pointerType === 'mouse') secoes[ORDEM.indexOf(i) + 1].scrollIntoView();
    else { mouse = null; palco.mouse(0, 0); }
  });
}
