import { h, icone, vazio } from '../ui.js';
import { abrirPdf, marcarPagina } from '../dados/pdfs.js';

export const titulo = 'PDF';
let doc = null, id = null, pag = 1, zoom = 1, tarefa = null, toque = null;

const carregarLib = () => self.pdfjsLib ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/pdf/pdf.min.js'; s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf/pdf.worker.min.js'; ok(); }; s.onerror = ko; document.head.append(s); });

export async function render(el, { p1 }) {
  if (id !== p1) { sair(); id = p1; pag = +(localStorage.getItem('pdf:' + id) || 1); zoom = 1; }
  let a; try { a = await abrirPdf(p1); await carregarLib(); doc ||= await pdfjsLib.getDocument({ data: await a.dados.arrayBuffer(), isEvalSupported: false }).promise; }
  catch { el.innerHTML = vazio('Não consegui abrir este PDF', 'Se ele está na nuvem, conecte à internet uma vez para baixar.', h`<a class="bt" href="#/ler">Voltar</a>`).s; return; }
  pag = Math.min(Math.max(1, pag), doc.numPages);
  el.innerHTML = h`<div class="sessao-topo"><a class="icone" href="#/ler" aria-label="Voltar" style="margin-left:-12px">${icone('voltar')}</a><h1>${a.nome}</h1>
    <button type="button" class="icone" data-acao="menor" aria-label="Diminuir">−</button><button type="button" class="icone" data-acao="maior" aria-label="Aumentar">+</button></div>
    <div class="rola" id="folha-pdf" style="border:1px solid var(--linha);border-radius:10px;background:#fff"><canvas style="display:block;margin:auto"></canvas></div>
    <div class="acoes"><div class="dupla"><button type="button" class="bt" data-acao="antes">Anterior</button><form data-envia="pagina" class="linha" style="gap:6px"><input class="solto n" name="n" inputmode="numeric" data-muda="pagina" style="width:64px;text-align:center" value="${pag}" aria-label="Página"><span class="fraco n">de ${doc.numPages}</span></form><button type="button" class="bt" data-acao="depois">Próxima</button></div></div>`.s;
  const f = el.querySelector('#folha-pdf');
  f.addEventListener('touchstart', e => { toque = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  f.addEventListener('touchend', e => { if (toque === null || zoom > 1) return; const d = e.changedTouches[0].clientX - toque; if (Math.abs(d) > 70) ir(pag + (d < 0 ? 1 : -1)); }, { passive: true });
  pintar();
}
async function pintar() {
  const f = document.getElementById('folha-pdf'); if (!f) return;
  const c = f.querySelector('canvas'), p = await doc.getPage(pag), base = p.getViewport({ scale: 1 }), dpr = Math.min(devicePixelRatio || 1, 2.5);
  const vp = p.getViewport({ scale: f.clientWidth / base.width * zoom });
  tarefa?.cancel(); c.width = vp.width * dpr; c.height = vp.height * dpr; c.style.width = vp.width + 'px'; c.style.height = vp.height + 'px';
  tarefa = p.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: dpr === 1 ? null : [dpr, 0, 0, dpr, 0, 0] });
  await tarefa.promise.catch(() => {});
  marcarPagina(id, pag);
}
function ir(n) { if (!doc) return; const campo = document.querySelector('[name=n]'); if (!Number.isInteger(n) || n < 1 || n > doc.numPages || n === pag) { campo.value = pag; return; } pag = n; campo.value = n; pintar(); document.getElementById('folha-pdf').scrollTo(0, 0); scrollTo(0, 0); }
export const acoes = { antes: () => ir(pag - 1), depois: () => ir(pag + 1), maior() { zoom = Math.min(3, zoom + .25); pintar(); }, menor() { zoom = Math.max(.75, zoom - .25); pintar(); } };
export const envios = { pagina(f) { ir(+f.n.value); f.n.blur(); } };
export const mudancas = { pagina: i => ir(+i.value) };   // no iPhone, o OK do teclado numérico não envia o formulário: só sai do campo
export function tecla(ev) { if (ev.key === 'ArrowRight') ir(pag + 1); if (ev.key === 'ArrowLeft') ir(pag - 1); }
export function sair() { doc?.destroy(); doc = null; id = null; }
