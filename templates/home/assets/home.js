// Página modelo da Motobase: cena 3D "a sua base" (Three.js) + entradas (GSAP).
// Quatro camadas empilhadas = servidor, blindagem, dados, IA. Passar o mouse
// (ou tocar) numa camada da cena ou num bloco da lista acende os dois juntos.
import * as THREE from './vendor/three.module.min.js';

const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MARCA = 0xD97757;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ── toast (LEI §7) ────────────────────────────────────────────────────────
function toast(msg) {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span></span>';
  t.lastChild.textContent = msg;
  box.append(t);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { t.classList.add('saindo'); t.addEventListener('animationend', () => t.remove(), { once: true }); }, 4500);
}

// ── pedidos de exemplo: alternam sozinhos, com digitação ──────────────────
const dom = ($('#pedido')?.dataset.dominio || '').replace(/^\{\{.*\}\}$/, '') || location.hostname.replace(/^www\./, '');
const PEDIDOS = [
  `Troque a página de ${dom} por uma loja online com catálogo, carrinho e pagamento via Pix.`,
  'Crie um sistema de agendamento para o meu salão, com lembrete automático no WhatsApp.',
  'Faça um painel de vendas com login, gráficos do mês e exportação para Excel.',
  'Monte o site do meu escritório de arquitetura, com portfólio e formulário de orçamento.',
  'Crie um cardápio digital com QR Code na mesa e pedidos direto no WhatsApp.',
  'Faça a página de vendas do meu curso online, com depoimentos e botão de inscrição.',
];
const alvo = $('#pedido');
let atual = 0, digitando = null, pausa = false;
function escrever(i) {
  atual = (i + PEDIDOS.length) % PEDIDOS.length;
  clearInterval(digitando);
  const txt = PEDIDOS[atual];
  if (reduz) { alvo.textContent = txt; return; }
  let n = 0; alvo.textContent = '';
  digitando = setInterval(() => { alvo.textContent = txt.slice(0, ++n); if (n >= txt.length) clearInterval(digitando); }, 22);
}
if (alvo) {
  const term = alvo.closest('.term');
  term.addEventListener('mouseenter', () => { pausa = true; });
  term.addEventListener('mouseleave', () => { pausa = false; });
  setInterval(() => { if (!pausa && !document.hidden) escrever(atual + 1); }, 7000);
  $('#outro')?.addEventListener('click', () => escrever(atual + 1));
}

// ── copiar o pedido ───────────────────────────────────────────────────────
$('#copiar')?.addEventListener('click', async () => {
  const txt = PEDIDOS[atual];
  try { await navigator.clipboard.writeText(txt); }
  catch {
    const r = document.createRange(); r.selectNodeContents(alvo);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges();
  }
  toast('Pedido copiado. Cole no Claude, no terminal da sua VPS.');
});

// ── faixa de tecnologias: brilho que segue o mouse (igual ao rafaelventura.com.br)
const pilha = $('#pilha');
pilha?.addEventListener('pointermove', (ev) => {
  const r = pilha.getBoundingClientRect();
  pilha.style.setProperty('--mx', `${ev.clientX - r.left}px`);
  pilha.style.setProperty('--my', `${ev.clientY - r.top}px`);
});

// ── cena 3D ───────────────────────────────────────────────────────────────
const host = $('#cena3d');
const itens = $$('.camada');
let setAtiva = () => {};

function iniciarCena() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { document.documentElement.classList.add('sem-3d'); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.append(renderer.domElement);

  const cena = new THREE.Scene();

  // ambiente de estúdio (reflexo): caixa escura com uma luz branca em cima e uma terracota ao lado
  const estudio = new THREE.Scene();
  estudio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0b0b0b, side: THREE.BackSide })));
  const softbox = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  softbox.position.set(0, 9.5, 2); softbox.rotation.x = Math.PI / 2; estudio.add(softbox);
  const lateral = new THREE.Mesh(new THREE.PlaneGeometry(4, 8), new THREE.MeshBasicMaterial({ color: 0xD97757 }));
  lateral.position.set(-9.5, 2, 0); lateral.rotation.y = Math.PI / 2; estudio.add(lateral);
  const frente = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshBasicMaterial({ color: 0x5a5a5a }));
  frente.position.set(3, 3, 9.5); frente.rotation.y = Math.PI; estudio.add(frente);
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(estudio, 0.04).texture;
  pmrem.dispose();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const alvo = new THREE.Vector3(0, 1.35, 0);

  // luz: chave quente, contra-luz terracota, céu baixo
  cena.add(new THREE.HemisphereLight(0xffffff, 0x1a0f0a, 0.5));
  const chave = new THREE.DirectionalLight(0xffe6d8, 2.2); chave.position.set(5, 9, 6); cena.add(chave);
  const contra = new THREE.PointLight(MARCA, 40, 14, 1.6); contra.position.set(-3.2, 2.2, -2.4); cena.add(contra);
  const nucleo = new THREE.PointLight(MARCA, 0, 6, 2); nucleo.position.set(0, 1.4, 0); cena.add(nucleo);

  // chão: grade que some na distância
  const grade = new THREE.GridHelper(16, 32, MARCA, 0x2a2a2a);
  grade.material.transparent = true; grade.material.opacity = 0.18; grade.material.depthWrite = false;
  cena.add(grade);
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 64),
    new THREE.MeshBasicMaterial({ color: MARCA, transparent: true, opacity: 0.08, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.002; cena.add(halo);

  // camadas: placa arredondada extrudada, borda acesa e fresta de luz embaixo
  function placa(w, d, h, r) {
    const s = new THREE.Shape(); const x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.05, 0);
    return g;
  }
  const corpo = new THREE.MeshPhysicalMaterial({ color: 0x2a201c, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: 1.1 });
  const tamanhos = [3.6, 3.0, 2.45, 1.9];
  const ALT = 0.42, VAO = 0.3;
  const grupo = new THREE.Group(); cena.add(grupo);
  const camadas = tamanhos.map((t, i) => {
    const g = placa(t, t, ALT, 0.28);
    const m = new THREE.Mesh(g, corpo.clone());
    m.userData.i = i;
    const borda = new THREE.LineSegments(new THREE.EdgesGeometry(g, 35),
      new THREE.LineBasicMaterial({ color: MARCA, transparent: true, opacity: 0.45 }));
    const fresta = new THREE.Mesh(placa(t * 0.92, t * 0.92, 0.02, 0.24),
      new THREE.MeshBasicMaterial({ color: MARCA, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    fresta.position.y = -0.06;
    // LEDs na frente da placa
    const leds = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: k === 0 ? 0x4cc38a : MARCA }));
      led.position.set(-t / 2 + 0.4 + k * 0.2, ALT / 2 + 0.05, t / 2 + 0.06);
      leds.add(led);
    }
    const no = new THREE.Group(); no.add(m, borda, fresta, leds);
    const base = i * (ALT + VAO);
    no.position.y = base; no.userData = { base, m, borda, fresta };
    grupo.add(no);
    return no;
  });

  // partículas subindo: dados entrando na base
  const N = 220, pos = new Float32Array(N * 3), vel = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 2.6;
    pos[k * 3] = Math.cos(a) * r; pos[k * 3 + 1] = Math.random() * 4; pos[k * 3 + 2] = Math.sin(a) * r;
    vel[k] = 0.15 + Math.random() * 0.35;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pontos = new THREE.Points(pg, new THREE.PointsMaterial({ color: MARCA, size: 0.035, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
  cena.add(pontos);

  // anel de "base pronta": sobe uma vez pelas camadas no fim da entrada
  const anel = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.16, 96),
    new THREE.MeshBasicMaterial({ color: MARCA, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  anel.rotation.x = -Math.PI / 2; cena.add(anel);

  // enquadramento: tela estreita afasta a câmera
  function enquadra() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // enquadra a pilha pela altura E pela largura (tela estreita afasta a câmera)
    const R = 3.3, tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max(R / tv, R / (tv * cam.aspect)) * 0.95;
    cam.position.set(dist * 0.62, dist * 0.5, dist * 0.6);
    cam.lookAt(alvo); cam.updateProjectionMatrix();
    desenhar = true;
  }
  new ResizeObserver(enquadra).observe(host);

  // interação: inclinação pelo ponteiro + realce da camada
  const ponteiro = { x: 0, y: 0 }, inclina = { x: 0, y: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let ativa = -1, desenhar = true;
  const malhas = camadas.map((c) => c.userData.m);

  setAtiva = (i) => {
    if (i === ativa) return;
    ativa = i;
    camadas.forEach((c, k) => {
      const on = k === i, apaga = i >= 0 && !on;
      const d = reduz ? 0 : 0.45;
      window.gsap?.to(c.position, { y: c.userData.base + (on ? 0.22 : 0), duration: d, ease: 'power3.out' });
      window.gsap?.to(c.userData.borda.material, { opacity: on ? 1 : apaga ? 0.18 : 0.45, duration: d });
      window.gsap?.to(c.userData.fresta.material, { opacity: on ? 1 : apaga ? 0.15 : 0.5, duration: d });
      if (!window.gsap) c.position.y = c.userData.base + (on ? 0.22 : 0);
    });
    window.gsap?.to(nucleo, { intensity: i >= 0 ? 18 : 0, duration: 0.45 });
    if (i >= 0) nucleo.position.y = camadas[i].userData.base + ALT / 2;
    itens.forEach((el) => el.classList.toggle('is-ativa', Number(el.dataset.camada) === i));
    desenhar = true;
  };

  function mira(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(malhas, false)[0];
    return hit ? hit.object.userData.i : -1;
  }
  addEventListener('pointermove', (ev) => {
    ponteiro.x = (ev.clientX / innerWidth) * 2 - 1;
    ponteiro.y = (ev.clientY / innerHeight) * 2 - 1;
    desenhar = true;
  }, { passive: true });
  renderer.domElement.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') setAtiva(mira(ev)); });
  renderer.domElement.addEventListener('pointerleave', () => setAtiva(-1));
  renderer.domElement.addEventListener('click', (ev) => { const i = mira(ev); setAtiva(i === ativa ? -1 : i); });

  // entrada: as camadas caem uma a uma, de baixo pra cima, e o anel confirma
  function entrada() {
    if (reduz || !window.gsap) return;
    const tl = window.gsap.timeline({ delay: 0.25 });
    camadas.forEach((c, i) => {
      c.position.y = c.userData.base + 3.2;
      c.scale.setScalar(0.92);
      tl.to(c.position, { y: c.userData.base, duration: 0.9, ease: 'bounce.out' }, i * 0.22);
      tl.to(c.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'power3.out' }, i * 0.22);
    });
    tl.fromTo(anel.position, { y: 0 }, { y: 3 * (ALT + VAO) + ALT, duration: 1.2, ease: 'power2.inOut' }, '>-0.1');
    tl.fromTo(anel.material, { opacity: 0.9 }, { opacity: 0, duration: 1.2, ease: 'power2.in' }, '<');
    tl.fromTo(anel.scale, { x: 1, y: 1, z: 1 }, { x: 0.55, y: 0.55, z: 0.55, duration: 1.2, ease: 'power2.inOut' }, '<');
  }

  // só desenha com a cena visível e a aba aberta
  let visivel = true;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(host);
  const relogio = new THREE.Clock();
  function quadro() {
    requestAnimationFrame(quadro);
    if (!visivel || document.hidden) { relogio.getDelta(); return; }
    const dt = Math.min(relogio.getDelta(), 0.05), t = relogio.elapsedTime;
    if (!reduz) {
      inclina.x += (ponteiro.y * 0.12 - inclina.x) * 0.06;
      inclina.y += (ponteiro.x * 0.45 - inclina.y) * 0.06;
      grupo.rotation.y = inclina.y + Math.sin(t * 0.25) * 0.12;
      grupo.rotation.x = inclina.x;
      for (let k = 0; k < N; k++) {
        pos[k * 3 + 1] += vel[k] * dt;
        if (pos[k * 3 + 1] > 4.2) pos[k * 3 + 1] = 0;
      }
      pg.attributes.position.needsUpdate = true;
      pontos.rotation.y = t * 0.05;
      halo.material.opacity = 0.07 + Math.sin(t * 1.2) * 0.02;
      desenhar = true;
    }
    if (desenhar) { renderer.render(cena, cam); desenhar = reduz ? false : true; }
  }
  enquadra(); entrada(); quadro();
  return true;
}

// ── lista ↔ cena ──────────────────────────────────────────────────────────
itens.forEach((el) => {
  const i = Number(el.dataset.camada);
  el.addEventListener('mouseenter', () => setAtiva(i));
  el.addEventListener('mouseleave', () => setAtiva(-1));
  el.addEventListener('focus', () => setAtiva(i));
  el.addEventListener('blur', () => setAtiva(-1));
  el.addEventListener('click', () => setAtiva(el.classList.contains('is-ativa') ? -1 : i));
});

// ── entradas do texto (GSAP) ──────────────────────────────────────────────
function entradasTexto() {
  const g = window.gsap;
  if (!g || reduz) { document.documentElement.classList.remove('js-anima'); return; }
  g.to('.texto > *', { opacity: 1, y: 0, startAt: { y: 16 }, duration: 0.6, ease: 'power3.out', stagger: 0.06 });
  g.to('.camada', { opacity: 1, x: 0, startAt: { x: 16 }, duration: 0.5, ease: 'power3.out', stagger: 0.06, delay: 0.9, clearProps: 'transform' });
  g.to('.passo', { opacity: 1, y: 0, startAt: { y: 16 }, duration: 0.6, ease: 'power3.out', delay: 0.3 });
  // pictogramas flutuam (ambiente, como no rafaelventura.com.br)
  $$('.camada__ic').forEach((img, i) => g.to(img, { y: -4, duration: 2.6 + (i % 3) * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.25 }));
}

document.documentElement.classList.add('js-anima');
function quandoGsap(fn) {
  if (window.gsap) return fn();
  const s = $('script[src*="gsap"]');
  s ? s.addEventListener('load', fn, { once: true }) : fn();
  setTimeout(() => document.documentElement.classList.remove('js-anima'), 2500); // nunca deixa texto invisível
}
quandoGsap(() => { entradasTexto(); iniciarCena(); });
