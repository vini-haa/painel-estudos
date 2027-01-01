import { h, icone, aviso, tempo, num, vazio } from '../ui.js';
import { formatar } from '../texto.js';
import { E, ajustes, salvarDiscursiva, novoId } from '../estado.js';
import { C, concurso, rotuloLeitura } from '../dados/conteudo.js';
import { notaDiscursiva } from '../regras/pontuacao.js';
import { abrirLeitura } from '../leitura.js';
import { diaDe, diaMes } from '../regras/datas.js';

export const titulo = 'Discursivas';
export const TIPO = { redacao: 'Redação', situacao_problema: 'Situação-problema', questao: 'Questão' };
let v = null; // { tema, reg, rodando, relogio, sujo }

const doTema = id => [...E.discursivas.values()].filter(d => d.tema_id === id && !d.excluido).sort((a, b) => a.iniciada_em.localeCompare(b.iniciada_em));
/** Linhas que o texto ocuparia à mão. Linha em branco não conta. */
export const contarLinhas = (txt, porLinha) => (txt || '').split('\n').filter(p => p.trim()).reduce((s, p) => s + Math.max(1, Math.ceil(p.trim().length / porLinha)), 0);

export function render(el, { p1 }) { return p1 ? tema(el, p1) : lista(el); }

function lista(el) {
  sair();
  const notas = C.concursos.map(c => { const ds = [...E.discursivas.values()].filter(d => d.concurso === c.id && d.encerrada_em && !d.excluido && d.nota_conteudo != null).map(d => notaDiscursiva(c, d)); return { c, n: ds.length, media: ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : null }; });
  el.innerHTML = h`<div class="cab"><div><h1 class="repete">Discursivas</h1><p class="fraco menor">Uma por semana, com tempo e limite de linhas da prova.</p></div></div>
    <section class="folha"><div class="placar">${notas.map(({ c, n, media }) => h`<div><b class="n">${media === null ? '–' : num(media)}</b><span>média ${c.nome} (${n} ${n === 1 ? 'texto' : 'textos'}), de 20</span></div>`)}</div><p class="mini">Na ANPD a discursiva entra com peso 3: os dois textos valem até 120 pontos, o mesmo que a prova objetiva inteira.</p></section>
    ${C.concursos.map(c => h`<section><h2 style="margin-bottom:8px">${c.nome}: ${c.discursiva.linhas} linhas, ${c.discursiva.minutos} minutos</h2><div class="blocos">${C.temas.filter(t => t.concurso === c.id).map(t => {
      const d = doTema(t.id).at(-1), nota = d?.encerrada_em ? notaDiscursiva(c, d) : null;
      return h`<a class="bloco ${d?.encerrada_em ? 'pronto' : ''}" href="#/discursivas/${t.id}"><span class="cresce"><strong>${t.titulo}</strong><small>${TIPO[t.tipo]}${t.dia ? ` · prevista para ${diaMes(t.dia)}` : ''}</small></span><span class="fim">${d ? d.encerrada_em ? h`<b class="n">${nota === null ? 'feita' : num(nota)}</b>` : h`<b>continuar</b>` : ''}</span></a>`; })}</div></section>`)}`.s;
}

const linhasDe = r => r ? r.meio === 'papel' ? r.linhas : contarLinhas(r.texto, ajustes().caracteresPorLinha) : 0;
function tema(el, id) {
  const t = C.temas.find(x => x.id === id);
  if (!t) { el.innerHTML = vazio('Tema não encontrado', 'Ele pode ter saído do cronograma.', h`<a class="bt" href="#/discursivas">Ver os temas</a>`).s; return; }
  if (v?.tema.id !== id) { sair(); v = { tema: t, reg: doTema(id).at(-1) || null, rodando: false }; }
  const c = concurso(t.concurso), D = c.discursiva, r = v.reg, fim = !!r?.encerrada_em, linhas = linhasDe(r);
  el.innerHTML = h`<div class="cab"><div><p class="menor"><a href="#/discursivas">Discursivas</a> · ${c.nome}, ${TIPO[t.tipo].toLowerCase()}</p><h1>${t.titulo}</h1></div></div>
    <section class="folha questao" style="font-size:1rem">${formatar(t.comando)}<p class="menor fraco">Até ${D.linhas} linhas. ${D.aviso}</p></section>
    ${!r && h`<section class="folha"><h2>Como você vai escrever?</h2><p class="fraco menor">A prova é manuscrita. No papel você treina a mão; na tela é mais rápido de corrigir.</p><div class="linha solta"><button type="button" class="bt cheio" data-acao="comecar" data-meio="digitado">Digitar aqui</button><button type="button" class="bt" data-acao="comecar" data-meio="papel">Escrever no papel</button></div></section>`}
    ${r && !fim && h`<section class="folha"><div class="linha"><span class="relogio" id="relogio">${tempo(D.minutos * 60 - r.tempo_seg)}</span><button type="button" class="bt pequeno" data-acao="relogio" id="bt-relogio">${icone(v.rodando ? 'pausa' : 'tocar')}${v.rodando ? 'Pausar' : r.tempo_seg ? 'Continuar' : 'Começar'}</button><span class="cresce"></span>${r.meio === 'digitado' && h`<span class="n menor" id="linhas">${linhas} de ${D.linhas} linhas</span>`}</div>
      ${r.meio === 'digitado' ? h`<textarea class="pauta" data-digita="texto" aria-label="Seu texto" spellcheck="false">${r.texto || ''}</textarea>` : h`<p class="fraco">Escreva no papel pautado e volte aqui quando terminar.</p><label class="campo" style="max-width:200px">Linhas usadas<input type="number" min="1" max="60" data-muda="linhas" value="${r.linhas || ''}"></label>`}
      <p class="nota-aviso" id="excesso" ${linhas <= D.linhas && 'hidden'}>${icone('alerta')}<span>O texto passou de ${D.linhas} linhas. Na prova, o que excede não é corrigido.</span></p>
      <div class="linha solta"><button type="button" class="bt cheio" data-acao="terminar">Terminar e avaliar</button></div></section>`}
    ${fim && avaliacao(t, c, r, linhas)}
    ${t.refs?.length > 0 && (fim || !r) && h`<section class="folha"><h2>${fim ? 'Para conferir' : 'Se precisar revisar antes'}</h2><div class="linha solta">${t.refs.map(x => h`<button type="button" class="bt pequeno" data-acao="ler" data-doc="${x.doc}" data-ancora="${x.ancora}">${icone('ler')}${rotuloLeitura(x)}</button>`)}</div></section>`}`.s;
}

/** Nota, mínimo e desconto: mudam sozinhos com a nota e os erros, sem refazer os campos em que a pessoa está digitando. */
function conta(c, r, linhas) {
  const D = c.discursiva, nota = notaDiscursiva(c, { ...r, linhas: Math.min(linhas || 0, D.linhas) });
  return h`${nota !== null && h`<div class="placar"><div><b class="n">${num(nota)}</b><span>nota do texto, de ${D.valor}</span></div>${D.peso > 1 && h`<div><b class="n">${num(nota * D.peso)}</b><span>pontos na nota final</span></div>`}<div><b class="n">${linhas || '–'}</b><span>linhas</span></div><div><b class="n">${tempo(r.tempo_seg)}</b><span>de ${D.minutos}:00</span></div></div>`}
    ${nota !== null && D.minimo_por_texto && nota < D.minimo_por_texto && h`<p class="nota-aviso">${icone('alerta')}<span>Abaixo de ${D.minimo_por_texto}, o candidato é eliminado nesta questão.</span></p>`}
    ${D.desconto_por_erro && h`<p class="mini">Desconto do edital: 4 × erros ÷ linhas escritas. Com ${Math.min(linhas || D.linhas, D.linhas)} linhas, cada erro tira ${num(4 / Math.min(linhas || D.linhas, D.linhas) * D.peso * 10) / 10 || (4 / (linhas || D.linhas) * D.peso).toFixed(1).replace('.', ',')} da nota final.</p>`}`;
}
function avaliacao(t, c, r, linhas) {
  const D = c.discursiva, soma = t.espelho.reduce((s, x) => s + x.pontos, 0);
  const sugerida = Math.round(t.espelho.reduce((s, x, i) => s + x.pontos * (r.checklist?.[i] ?? 0), 0) / soma * D.valor * 2) / 2;
  return h`<section class="folha"><h2>Avaliação</h2><p class="fraco menor">Marque o que o seu texto trouxe. O espelho foi escrito para este tema; não é da banca.</p>
    ${t.espelho.map((x, i) => h`<div class="linha solta" style="border-top:1px solid var(--linha);padding-top:10px"><span class="cresce" style="flex-basis:240px">${x.item}</span><div class="fichas" role="group" aria-label="${x.item}">${[[1, 'Sim'], [.5, 'Em parte'], [0, 'Não']].map(([n, tx]) => h`<button type="button" data-acao="item" data-i="${i}" data-n="${n}" aria-pressed="${r.checklist?.[i] === n}">${tx}</button>`)}</div></div>`)}
    <div class="grade"><label class="campo">Nota de conteúdo (0 a ${D.valor})<input type="number" min="0" max="${D.valor}" step="0.5" data-muda="nota" value="${r.nota_conteudo ?? ''}" placeholder="sugestão: ${num(sugerida)}"></label>
      ${D.desconto_por_erro && h`<label class="campo">Erros de português<input type="number" min="0" max="99" data-muda="erros" value="${r.erros_lingua ?? ''}" placeholder="0"></label>`}</div>
    <div id="conta">${conta(c, r, linhas)}</div>
    ${r.texto && h`<details><summary class="menor fraco" style="cursor:pointer">Reler o seu texto</summary><div style="margin-top:8px;white-space:pre-wrap;line-height:1.6">${r.texto}</div></details>`}
    <div class="linha solta">${r.texto && h`<button type="button" class="bt" data-acao="copiar">${icone('copiar')}Copiar para correção</button>`}<button type="button" class="bt" data-acao="de-novo">Escrever de novo</button></div></section>`;
}

const de = () => tema(document.getElementById('tela'), v.tema.id);
async function guardar(d) { const eu = v, reg = eu.reg = { ...eu.reg, ...d }; await salvarDiscursiva(reg); if (eu.reg === reg) eu.reg = E.discursivas.get(reg.id); }   // enquanto grava, a pessoa pode sair da tela ou recomeçar o texto
function tique() {
  if (!v?.rodando) return;
  v.reg.tempo_seg++;
  const falta = concurso(v.tema.concurso).discursiva.minutos * 60 - v.reg.tempo_seg, el = document.getElementById('relogio');
  if (el) { el.textContent = (falta < 0 ? '+' : '') + tempo(Math.abs(falta)); el.classList.toggle('fim', falta <= 0); }
  if (falta === 0) aviso('O tempo da prova para este texto acabou.', { tempo: 6000 });
  if (v.reg.tempo_seg % 15 === 0) guardar({});
}
function rodar(liga) { v.rodando = liga; clearInterval(v.relogio); if (liga) v.relogio = setInterval(tique, 1000); }

export const acoes = {
  async comecar(b) { const c = concurso(v.tema.concurso); v.reg = { id: novoId(), tema_id: v.tema.id, concurso: c.id, tipo: v.tema.tipo, meio: b.dataset.meio, limite_linhas: c.discursiva.linhas, texto: null, linhas: null, tempo_seg: 0, checklist: {}, nota_conteudo: null, erros_lingua: null, iniciada_em: new Date().toISOString(), encerrada_em: null, excluido: false }; await guardar({}); rodar(true); de(); document.querySelector('.pauta')?.focus(); },
  relogio() { rodar(!v.rodando); guardar({}); const b = document.getElementById('bt-relogio'); b.innerHTML = h`${icone(v.rodando ? 'pausa' : 'tocar')}${v.rodando ? 'Pausar' : 'Continuar'}`.s; },
  async terminar() {
    if (v.reg.meio === 'digitado' && !(v.reg.texto || '').trim()) return aviso('O texto está vazio.');
    if (v.reg.meio === 'papel' && !v.reg.linhas) return aviso('Informe quantas linhas você usou.');
    rodar(false); await guardar({ encerrada_em: new Date().toISOString(), linhas: v.reg.meio === 'papel' ? v.reg.linhas : Math.min(60, contarLinhas(v.reg.texto, ajustes().caracteresPorLinha)) }); de(); scrollTo(0, 0);
  },
  async item(b) { const k = { ...v.reg.checklist, [b.dataset.i]: +b.dataset.n }, y = scrollY; await guardar({ checklist: k }); de(); scrollTo(0, y); },
  async copiar() {
    const t = v.tema, c = concurso(t.concurso);
    const txt = `Corrija este texto como examinador da banca ${c.banca === 'fgv' ? 'FGV' : 'Cebraspe'} (${c.nome}, ${c.cargo}).\n\nTEMA\n${t.comando}\n\nESPELHO\n${t.espelho.map(x => `- ${x.item} (${x.pontos} pontos)`).join('\n')}\n\nTEXTO (${v.reg.linhas} linhas, limite ${c.discursiva.linhas})\n${v.reg.texto}\n\nDê: 1) a nota de conteúdo de 0 a 20, item por item do espelho; 2) a lista dos erros de português, com a correção; 3) as três mudanças que mais subiriam a nota.`;
    await navigator.clipboard.writeText(txt).then(() => aviso('Copiado. Cole no Claude ou onde você corrige.'), () => aviso('O navegador não deixou copiar.'));
  },
  'de-novo'() { v.reg = null; de(); scrollTo(0, 0); },
  ler: b => abrirLeitura(b.dataset.doc, b.dataset.ancora),
};
let espera;
export const digitacao = {
  texto(el) {
    v.reg.texto = el.value; const c = concurso(v.tema.concurso), n = contarLinhas(el.value, ajustes().caracteresPorLinha);
    document.getElementById('linhas').textContent = `${n} de ${c.discursiva.linhas} linhas`; document.getElementById('excesso').hidden = n <= c.discursiva.linhas;
    if (!v.rodando) { rodar(true); document.getElementById('bt-relogio').innerHTML = h`${icone('pausa')}Pausar`.s; }
    clearTimeout(espera); espera = setTimeout(() => guardar({}), 900);
  },
};
const numero = (el, max) => el.value === '' ? null : Math.max(0, Math.min(max, +el.value.replace(',', '.')));
async function avaliar(el, campo, max) {
  const eu = v, n = numero(el, max); el.value = n ?? ''; await guardar({ [campo]: n });
  const alvo = v === eu && document.getElementById('conta'); if (alvo) alvo.innerHTML = conta(concurso(v.tema.concurso), v.reg, linhasDe(v.reg)).s;
}
export const mudancas = {
  linhas(el) { guardar({ linhas: numero(el, 60) }); const D = concurso(v.tema.concurso).discursiva; document.getElementById('excesso').hidden = (+el.value || 0) <= D.linhas; },
  nota: el => avaliar(el, 'nota_conteudo', 20), erros: el => avaliar(el, 'erros_lingua', 99),
};
export function sair() { if (!v) return; clearInterval(v.relogio); clearTimeout(espera); if (v.reg && !v.reg.encerrada_em && E.discursivas.has(v.reg.id)) salvarDiscursiva(v.reg); v = null; }
export const quandoFoi = d => diaMes(diaDe(d.encerrada_em));
