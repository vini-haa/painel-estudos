// Leitura sob demanda: abre lei ou ficha no trecho certo. Painel ao lado no computador, folha inteira no celular.
import { h, icone, aviso } from './ui.js';
import { formatar, formulas } from './texto.js';
import { documento, C, explicacaoDe, nomeTopico } from './dados/conteudo.js';

/** HTML de um documento, com o trecho pedido destacado. Na ficha, a explicação do trecho pedido já vem aberta. */
export function htmlDocumento(doc, ancora, { treinar = false } = {}) {
  if (doc.id.startsWith('ficha-')) return h`<div class="ficha">${doc.itens.map(i => h`<section id="d-${i.ancora}" class="${i.ancora === ancora ? 'alvo' : ''}"><h3>${i.rotulo}</h3>
    ${i.explica && h`<details class="explica" ${i.ancora === ancora && 'open'}><summary>Explicação passo a passo</summary><div>${formatar(i.explica)}</div></details><h4 class="resumo">Resumo para revisar</h4>`}
    ${formatar(i.texto)}
    ${treinar && h`<p><button type="button" class="bt pequeno" data-acao="treinar" data-topico="${doc.id.slice(6)}/${i.ancora}">Questões deste assunto</button></p>`}</section>`)}</div>`;
  // na lei, o artigo que abre um assunto já explicado ganha um atalho para a explicação
  const atalhos = new Map([...C.topicos.values()].filter(t => t.leitura?.doc === doc.id).map(t => [t.leitura.ancora, explicacaoDe(t.id) && t]).filter(x => x[1]));
  return h`<div class="norma">${doc.aviso && h`<p class="nota-aviso" style="margin-bottom:16px;font-family:var(--texto)">${icone('alerta')}<span>${doc.aviso}</span></p>`}${doc.itens.map(i => i.tipo === 'titulo'
    ? h`<h3 class="t" id="d-${i.ancora}">${i.rotulo}<span>${i.texto}</span></h3>`
    : h`${atalhos.has(i.ancora) && h`<p class="atalho"><a href="#/ler/ficha-${atalhos.get(i.ancora).disciplina.id}/${atalhos.get(i.ancora).id.split('/')[1]}" data-acao="explicacao" data-topico="${atalhos.get(i.ancora).id}">${icone('ler')}<span>Explicação passo a passo: ${nomeTopico(atalhos.get(i.ancora).id)}</span></a></p>`}<p id="d-${i.ancora}" class="d n${i.nivel} ${i.tipo} ${i.revogado ? 'revogado' : ''} ${i.citado ? 'citado' : ''} ${i.ancora === ancora ? 'alvo' : ''}"><b>${i.rotulo}</b> ${i.revogado && !i.texto ? '(revogado)' : i.texto}${i.nota && h`<span class="nota">${i.nota}</span>`}</p>`)}
    <p class="mini" style="margin-top:28px;font-family:var(--texto)">Texto conferido em ${doc.conferida_em.split('-').reverse().join('/')}. <a href="${doc.fonte}" target="_blank" rel="noopener">Fonte oficial</a></p></div>`;
}

export function irPara(raiz, ancora, topo = 12) {
  let a = ancora, el = null;
  while (a && !(el = raiz.querySelector('#d-' + CSS.escape(a)))) a = a.includes('-') ? a.slice(0, a.lastIndexOf('-')) : '';
  if (!el) return false;
  raiz.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); el.classList.add('alvo');
  const explica = el.querySelector(':scope > details.explica'); if (explica) explica.open = true;
  const rolagem = raiz.classList.contains('corpo') ? raiz : null;
  if (rolagem) rolagem.scrollTop = el.getBoundingClientRect().top - rolagem.getBoundingClientRect().top + rolagem.scrollTop - topo;
  else scrollTo(0, el.getBoundingClientRect().top + scrollY - 76);
  return true;
}

/** Computador: a borda esquerda do painel muda a largura (arrastar, ou setas com ela em foco); dois cliques voltam ao padrão. Fica guardada neste navegador. Os limites se repetem no CSS (--teto). */
function ligarBorda(borda) {
  const painel = borda.parentElement, estilo = document.documentElement.style, largura = () => Math.round(painel.getBoundingClientRect().width), maxima = () => Math.round(Math.min(innerWidth * .55, innerWidth - document.getElementById('lateral').offsetWidth - 360));
  const dizer = () => { borda.setAttribute('aria-valuenow', largura()); borda.setAttribute('aria-valuemax', maxima()); };
  const mudar = px => { estilo.setProperty('--larg-leitura', Math.round(Math.min(maxima(), Math.max(260, px))) + 'px'); dizer(); };
  const guardar = () => localStorage.setItem('larg-leitura', largura());
  borda.onfocus = dizer;   // a janela ou o menu podem ter mudado o máximo
  let x0 = null, soma = 0, mexeu = false;   // soma = largura + posição do ponteiro ao pegar: a borda não pula no começo
  borda.onmousedown = ev => ev.preventDefault();   // não seleciona texto nem tira o foco da leitura
  borda.onpointerdown = ev => { if (ev.button) return; borda.setPointerCapture(ev.pointerId); x0 = ev.clientX; soma = largura() + x0; borda.classList.add('puxando'); };
  borda.onpointermove = ev => { if (x0 === null) return; mexeu ||= Math.abs(ev.clientX - x0) > 2; if (mexeu) mudar(soma - ev.clientX); };
  borda.onpointerup = borda.onpointercancel = () => { if (mexeu) guardar(); x0 = null; mexeu = false; borda.classList.remove('puxando'); };
  borda.ondblclick = () => { estilo.removeProperty('--larg-leitura'); localStorage.removeItem('larg-leitura'); dizer(); };
  borda.onkeydown = ev => { const passo = { ArrowLeft: 32, ArrowRight: -32 }[ev.key]; if (!passo) return; ev.preventDefault(); ev.stopPropagation(); mudar(largura() + passo); guardar(); };
  dizer();
}

let aberto = null, volta = null, recolheu = false;
const faixa = matchMedia('(min-width: 900px) and (max-width: 1099.98px)');
/** Entre 900 e 1099px o painel cobriria a questão com o menu largo: enquanto ele está aberto o menu fica recolhido, sem mexer na escolha guardada. */
export const menuPrendido = () => faixa.matches && !document.getElementById('leitura').hidden;
function acomodarMenu() {
  const raiz = document.documentElement, prender = menuPrendido();
  if (prender && !raiz.classList.contains('menu-curto')) { raiz.classList.add('menu-curto'); recolheu = true; }
  else if (!prender && recolheu) { raiz.classList.remove('menu-curto'); recolheu = false; }
  else return;
  document.dispatchEvent(new Event('menu-mudou'));
}
faixa.addEventListener('change', acomodarMenu);
export async function abrirLeitura(id, ancora) {
  const el = document.getElementById('leitura');
  try {
    const doc = await documento(id);
    if (aberto !== id || el.hidden) {
      const info = C.catalogo.documentos.find(d => d.id === id);
      el.innerHTML = h`<header><div><strong>${doc.sigla || doc.titulo}</strong><span>${info?.tipo === 'ficha' ? 'Ficha de leitura' : `${doc.titulo} · ${doc.sobre}`}</span></div>
        <a class="icone" href="#/ler/${id}/${ancora || ''}" data-acao="leitura-inteira" title="Abrir em página inteira" aria-label="Abrir em página inteira">${icone('seguir')}</a><button type="button" class="icone" data-acao="fecha-leitura" aria-label="Fechar leitura">${icone('fechar')}</button></header>
        <div class="corpo" tabindex="0">${htmlDocumento(doc, ancora)}</div>
        <div class="borda" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Largura da leitura" aria-valuemin="260" title="Arraste para mudar a largura. Dois cliques voltam ao padrão."></div>`.s;
      volta = document.activeElement.matches(':focus-visible') ? document.activeElement : null; el.hidden = false;   // só quem veio pelo teclado volta ao botão
      document.body.classList.add('lendo'); aberto = id; acomodarMenu(); ligarBorda(el.querySelector('.borda'));
      const corpo = el.querySelector('.corpo'); await formulas(corpo);
      irPara(corpo, ancora); corpo.focus({ preventScroll: true });
    } else irPara(el.querySelector('.corpo'), ancora);
  } catch { aviso('Este texto ainda não está no aparelho. Abra uma vez com internet.'); }
}
export function fecharLeitura() {
  const el = document.getElementById('leitura'); if (el.hidden) return false;
  el.hidden = true; el.innerHTML = ''; aberto = null; document.body.classList.remove('lendo'); acomodarMenu();
  (volta?.isConnected ? volta : document.getElementById('tela')).focus({ preventScroll: true });
  return true;
}
