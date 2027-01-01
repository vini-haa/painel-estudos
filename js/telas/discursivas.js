import { h, icone, aviso, manterFoco, tempo, num, plural, vazio } from '../ui.js';
import { formatar } from '../texto.js';
import { E, ajustes, salvarDiscursiva, novoId } from '../estado.js';
import { C, concurso, rotuloLeitura } from '../dados/conteudo.js';
import { notaDiscursiva } from '../regras/pontuacao.js';
import { abrirLeitura } from '../leitura.js';
import { diaDe, diaMes } from '../regras/datas.js';

export const titulo = 'Discursivas';
export const TIPO = { redacao: 'Redação', situacao_problema: 'Situação-problema', questao: 'Questão' };
let v = null; // { tema, reg, rodando, relogio, sujo }   sujo: há texto digitado que ainda não foi gravado

const doTema = id => [...E.discursivas.values()].filter(d => d.tema_id === id && !d.excluido).sort((a, b) => a.iniciada_em.localeCompare(b.iniciada_em));
// O relógio correndo não é edição: o tempo depois da última gravação fica só neste aparelho. Se fosse para o registro, a tela esquecida aberta gravaria por cima do que foi escrito no outro.
const chaveTempo = r => 'tempo:' + r.id, guardarTempo = () => localStorage.setItem(chaveTempo(v.reg), v.reg.tempo_seg);
const retomar = id => { const r = doTema(id).at(-1); return r && { ...r, tempo_seg: r.encerrada_em ? r.tempo_seg : Math.max(r.tempo_seg, +localStorage.getItem(chaveTempo(r)) || 0) }; };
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

// ---------- treino guiado ----------
// O que a pessoa escreve em cada etapa fica em checklist._guia, no próprio registro da discursiva: sincroniza com ele e não muda tabela.
const ETAPAS = ['Roteiro', 'Parágrafo', 'Texto'], LINHAS_PARAGRAFO = 7;
const ROTEIRO = { redacao: 'Uma linha por tópico: a sua tese, cada aspecto pedido, na ordem, e o fecho.', situacao_problema: 'Uma linha por item pedido: a resposta e o fundamento dela.', questao: 'Uma linha por item pedido: a resposta e o fundamento dela.' };
const guiaDe = r => r?.checklist?._guia || null, topicosDe = txt => (txt || '').split('\n').map(x => x.trim()).filter(Boolean), porLinha = () => ajustes().caracteresPorLinha;
const linhasDoParagrafo = txt => { const n = contarLinhas(txt, porLinha()); return `${n} de ${LINHAS_PARAGRAFO} linhas${n > LINHAS_PARAGRAFO ? ': encurte' : ''}`; };
/** Na tela estreita, uma linha do papel ocupa duas ou três: sem isto, a conta parece errada. */
const daFolha = () => h`<p class="mini">A conta é a da folha da prova, com cerca de ${porLinha()} letras por linha.</p>`;
const novaGuia = t => ({ etapa: 1, roteiro: '', cobre: [], item: t.espelho.reduce((m, x, i) => x.pontos > t.espelho[m].pontos ? i : m, 0), paragrafo: '' });   // começa pelo item que vale mais
/** As três etapas, o espelho e o que se escreve em cada uma. editor: a folha do texto completo, a mesma do treino comum. */
function guiada(t, r, editor) {
  const g = guiaDe(r), topicos = topicosDe(g.roteiro), falta = t.espelho.filter((_, i) => !g.cobre.includes(i)).length, largo = matchMedia('(min-width: 1100px)').matches;
  const passos = h`<nav class="etapas" aria-label="Etapas do treino">${ETAPAS.map((n, i) => h`<button type="button" data-acao="etapa" data-n="${i + 1}" ${g.etapa === i + 1 && h`aria-current="step"`}><b>${i + 1}</b>${n}</button>`)}</nav>`;
  const folha = g.etapa === 1 ? h`<section class="folha"><div class="linha"><h2 class="cresce">Roteiro</h2><span class="menor fraco n" id="topicos">${plural(topicos.length, 'tópico', 'tópicos')}</span></div><p class="fraco menor">${ROTEIRO[t.tipo]} De 3 a 6 linhas bastam.</p>
      <textarea class="roteiro" data-digita="roteiro" rows="6" aria-label="Seu roteiro" placeholder="Um tópico por linha">${g.roteiro}</textarea>
      <p class="menor fraco" id="cobertura">${cobertura(falta)}</p><div class="linha solta"><button type="button" class="bt cheio" data-acao="etapa" data-n="2">Ir para o parágrafo</button></div></section>`
    : g.etapa === 2 ? h`<section class="folha"><div class="linha"><h2 class="cresce">Parágrafo-chave</h2><span class="menor fraco n" id="linhas-par">${linhasDoParagrafo(g.paragrafo)}</span></div><p class="fraco menor">Afirme, explique com a norma ou o conceito, dê um exemplo e feche.</p>
      <label class="campo">Sobre qual item<select data-muda="alvo">${t.espelho.map((x, i) => h`<option value="${i}" ${i === g.item && 'selected'}>${x.item}</option>`)}</select></label>
      <textarea class="pauta curta" data-digita="paragrafo" aria-label="Seu parágrafo" spellcheck="false">${g.paragrafo}</textarea>${daFolha()}
      <div class="linha solta"><button type="button" class="bt cheio" data-acao="etapa" data-n="3">Ir para o texto completo</button></div></section>`
    : editor;
  return h`${passos}<div class="guiada"><div class="pilha">${folha}</div>
    <details class="folha espelho recolhe" ${largo && 'open'}><summary><strong>Espelho</strong><span class="fraco menor">o que o texto precisa trazer</span>${icone('seguir')}</summary>
      ${g.etapa === 3 && topicos.length > 0 && h`<h3>Seu roteiro</h3><ol>${topicos.map(x => h`<li>${x.replace(/^(?:\d+[.)]|-)\s*/, '')}</li>`)}</ol><h3>O que se espera</h3>`}
      <ul>${t.espelho.map((x, i) => h`<li class="${g.etapa === 2 && i === g.item ? 'foco' : ''}">${g.etapa === 1 ? h`<label><input type="checkbox" data-muda="cobre" data-i="${i}" ${g.cobre.includes(i) && 'checked'}><span>${x.item} <small>${plural(x.pontos, 'ponto', 'pontos')}</small></span></label>` : h`${x.item} <small>${plural(x.pontos, 'ponto', 'pontos')}</small>`}</li>`)}</ul>
      <p class="mini">${g.etapa === 1 ? 'Marque o que o seu roteiro já cobre. ' : ''}Escrito para este tema; não é da banca.</p></details></div>`;
}
const cobertura = falta => falta ? `${falta === 1 ? 'Falta 1 item' : `Faltam ${falta} itens`} do espelho no seu roteiro. Confira e marque no espelho.` : 'Seu roteiro cobre todo o espelho.';
/** Guarda o que foi digitado numa etapa: na hora na memória, e no aparelho quando a pessoa para de digitar. */
function anotar(d) { v.reg.checklist = { ...v.reg.checklist, _guia: { ...guiaDe(v.reg), ...d } }; v.sujo = true; clearTimeout(espera); espera = setTimeout(() => guardar({}), 900); }

const linhasDe = r => r ? r.meio === 'papel' ? r.linhas : contarLinhas(r.texto, ajustes().caracteresPorLinha) : 0;
const comando = (t, D) => h`${formatar(t.comando)}<p class="menor fraco">Até ${D.linhas} linhas. ${D.aviso}</p>`;
/** A folha do texto completo: relógio, linhas e o texto (ou as linhas usadas no papel). */
const editor = (D, r, linhas) => h`<section class="folha"><div class="linha"><span class="relogio" id="relogio">${tempo(D.minutos * 60 - r.tempo_seg)}</span><button type="button" class="bt pequeno" data-acao="relogio" id="bt-relogio">${icone(v.rodando ? 'pausa' : 'tocar')}${v.rodando ? 'Pausar' : r.tempo_seg ? 'Continuar' : 'Começar'}</button><span class="cresce"></span>${r.meio === 'digitado' && h`<span class="n menor" id="linhas">${linhas} de ${D.linhas} linhas</span>`}</div>
      ${r.meio === 'digitado' ? h`<textarea class="pauta" data-digita="texto" aria-label="Seu texto" spellcheck="false">${r.texto || ''}</textarea>${daFolha()}` : h`<p class="fraco">Escreva no papel pautado e volte aqui quando terminar.</p><label class="campo" style="max-width:200px">Linhas usadas<input type="number" min="1" max="60" data-muda="linhas" value="${r.linhas || ''}"></label>`}
      <p class="nota-aviso" id="excesso" ${linhas <= D.linhas && 'hidden'}>${icone('alerta')}<span>O texto passou de ${D.linhas} linhas. Na prova, o que excede não é corrigido.</span></p>
      <div class="linha solta"><button type="button" class="bt cheio" data-acao="terminar">Terminar e avaliar</button></div></section>`;
function tema(el, id) {
  const t = C.temas.find(x => x.id === id);
  if (!t) { el.innerHTML = vazio('Tema não encontrado', 'Ele pode ter saído do cronograma.', h`<a class="bt" href="#/discursivas">Ver os temas</a>`).s; return; }
  if (v?.tema.id !== id) { sair(); v = { tema: t, reg: retomar(id) || null, rodando: false, sujo: false }; }
  const c = concurso(t.concurso), D = c.discursiva, r = v.reg, fim = !!r?.encerrada_em, linhas = linhasDe(r), emEtapas = !fim && guiaDe(r);
  el.innerHTML = h`<div class="cab"><div><p class="menor"><a href="#/discursivas">Discursivas</a> · ${c.nome}, ${TIPO[t.tipo].toLowerCase()}</p><h1>${t.titulo}</h1></div></div>
    ${emEtapas ? h`<details class="folha questao tema recolhe" ${emEtapas.etapa === 1 && 'open'}><summary><strong>O que o tema pede</strong>${icone('seguir')}</summary>${comando(t, D)}</details>` : h`<section class="folha questao" style="font-size:1rem">${comando(t, D)}</section>`}
    ${!r && h`<section class="folha"><h2>Como você vai escrever?</h2><p class="fraco menor">No treino guiado você faz o roteiro, um parágrafo e só então o texto inteiro, com o espelho ao lado. Na tela ou no papel, é direto, como na prova.</p><div class="linha solta"><button type="button" class="bt cheio" data-acao="comecar" data-meio="digitado" data-guia="1">Treino guiado</button><button type="button" class="bt" data-acao="comecar" data-meio="digitado">Digitar aqui</button><button type="button" class="bt" data-acao="comecar" data-meio="papel">Escrever no papel</button></div></section>`}
    ${r && !fim && (emEtapas ? guiada(t, r, editor(D, r, linhas)) : editor(D, r, linhas))}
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
    ${guiaDe(r)?.roteiro && h`<details><summary class="menor fraco" style="cursor:pointer">Comparar com o seu roteiro</summary><ol style="margin-top:8px;padding-left:1.3em">${topicosDe(guiaDe(r).roteiro).map(x => h`<li>${x}</li>`)}</ol></details>`}
    ${r.texto && h`<details><summary class="menor fraco" style="cursor:pointer">Reler o seu texto</summary><div style="margin-top:8px;white-space:pre-wrap;line-height:1.6">${r.texto}</div></details>`}
    <div class="linha solta">${r.texto && h`<button type="button" class="bt" data-acao="copiar">${icone('copiar')}Copiar para correção</button>`}<button type="button" class="bt" data-acao="de-novo">Escrever de novo</button></div></section>`;
}

const de = () => tema(document.getElementById('tela'), v.tema.id);
async function guardar(d) { v.reg = { ...v.reg, ...d }; v.sujo = false; const feito = salvarDiscursiva(v.reg); v.reg.atualizado_em = E.discursivas.get(v.reg.id).atualizado_em; await feito; }   // enquanto grava, a pessoa pode continuar digitando, sair da tela ou recomeçar: depois da espera, nada aqui mexe no que está na tela
/** Grava e diz se a pessoa continua nesta tela: quem sai durante a gravação não pode ter a tela seguinte mexida. */
async function guardarAqui(d) { const eu = v; await guardar(d); return v === eu; }
// fechou o app ou trocou de aba: grava já, sem esperar a pausa na digitação. O iPhone pode encerrar a página em segundo plano
document.addEventListener('visibilitychange', () => { if (!document.hidden || !v?.reg || v.reg.encerrada_em) return; if (v.sujo) { clearTimeout(espera); guardar({}); } if (v.rodando) guardarTempo(); });
function tique() {
  if (!v?.rodando) return;
  v.reg.tempo_seg++;
  const falta = concurso(v.tema.concurso).discursiva.minutos * 60 - v.reg.tempo_seg, el = document.getElementById('relogio');
  if (el) { el.textContent = (falta < 0 ? '+' : '') + tempo(Math.abs(falta)); el.classList.toggle('fim', falta <= 0); }
  if (falta === 0) aviso('O tempo da prova para este texto acabou.', { tempo: 6000 });
  if (v.reg.tempo_seg % 15 === 0) guardarTempo();
}
function rodar(liga) { v.rodando = liga; clearInterval(v.relogio); if (liga) v.relogio = setInterval(tique, 1000); }

export const acoes = {
  async comecar(b) { const c = concurso(v.tema.concurso); v.reg = { id: novoId(), tema_id: v.tema.id, concurso: c.id, tipo: v.tema.tipo, meio: b.dataset.meio, limite_linhas: c.discursiva.linhas, texto: null, linhas: null, tempo_seg: 0, checklist: b.dataset.guia ? { _guia: novaGuia(v.tema) } : {}, nota_conteudo: null, erros_lingua: null, iniciada_em: new Date().toISOString(), encerrada_em: null, excluido: false }; if (!await guardarAqui({})) return; rodar(!b.dataset.guia); de(); document.querySelector('.pauta, .roteiro')?.focus(); },
  /** Muda de etapa, para a frente ou para trás. O relógio da prova só corre no texto completo, que já começa com o parágrafo escrito. */
  async etapa(b) {
    clearTimeout(espera); const g = { ...guiaDe(v.reg), etapa: +b.dataset.n }, comeca = g.etapa === 3 && !(v.reg.texto || '').trim() && g.paragrafo.trim();
    rodar(false); if (!await guardarAqui({ checklist: { ...v.reg.checklist, _guia: g }, ...(comeca ? { texto: g.paragrafo.trim() } : {}) })) return; de(); scrollTo(0, 0); document.querySelector('.etapas [aria-current]')?.focus({ preventScroll: true });
    if (comeca) aviso('O seu parágrafo já está no texto. Escreva antes e depois dele.', { tempo: 5000 });
  },
  relogio() { rodar(!v.rodando); guardar({}); const b = document.getElementById('bt-relogio'); b.innerHTML = h`${icone(v.rodando ? 'pausa' : 'tocar')}${v.rodando ? 'Pausar' : 'Continuar'}`.s; },
  async terminar() {
    if (v.reg.meio === 'digitado' && !(v.reg.texto || '').trim()) return aviso('O texto está vazio.');
    if (v.reg.meio === 'papel' && !v.reg.linhas) return aviso('Informe quantas linhas você usou.');
    rodar(false); localStorage.removeItem(chaveTempo(v.reg)); if (!await guardarAqui({ encerrada_em: new Date().toISOString(), linhas: v.reg.meio === 'papel' ? v.reg.linhas : Math.min(60, contarLinhas(v.reg.texto, ajustes().caracteresPorLinha)) })) return; de(); scrollTo(0, 0);
  },
  async item(b) { const k = { ...v.reg.checklist, [b.dataset.i]: +b.dataset.n }, y = scrollY; if (!await guardarAqui({ checklist: k })) return; de(); scrollTo(0, y); },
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
  roteiro(el) { anotar({ roteiro: el.value }); document.getElementById('topicos').textContent = plural(topicosDe(el.value).length, 'tópico', 'tópicos'); },
  paragrafo(el) { anotar({ paragrafo: el.value }); document.getElementById('linhas-par').textContent = linhasDoParagrafo(el.value); },
  texto(el) {
    v.reg.texto = el.value; v.sujo = true; const c = concurso(v.tema.concurso), n = contarLinhas(el.value, ajustes().caracteresPorLinha);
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
  cobre(el) { const i = +el.dataset.i, l = guiaDe(v.reg).cobre.filter(x => x !== i); anotar({ cobre: el.checked ? [...l, i] : l }); document.getElementById('cobertura').textContent = cobertura(v.tema.espelho.length - guiaDe(v.reg).cobre.length); },
  alvo(el) { anotar({ item: +el.value }); document.querySelectorAll('.espelho ul li').forEach((x, i) => x.classList.toggle('foco', i === +el.value)); },
  linhas(el) { guardar({ linhas: numero(el, 60) }); const D = concurso(v.tema.concurso).discursiva; document.getElementById('excesso').hidden = (+el.value || 0) <= D.linhas; },
  nota: el => avaliar(el, 'nota_conteudo', 20), erros: el => avaliar(el, 'erros_lingua', 99),
};
export function sair() { if (!v) return; clearInterval(v.relogio); clearTimeout(espera); if (v.reg && !v.reg.encerrada_em && E.discursivas.has(v.reg.id)) { if (v.sujo) salvarDiscursiva(v.reg); else guardarTempo(); } v = null; }
const hora = r => Date.parse(r.atualizado_em) || 0;   // o servidor devolve a mesma hora com outro fuso escrito
/** Chegou algo do outro aparelho. Sem texto por gravar aqui, vale a versão mais nova: começou no computador e continuou no celular, as duas telas mostram o mesmo. */
export function chegou() {
  if (!v || v.sujo) return; const meu = v.reg, novo = meu ? E.discursivas.get(meu.id) : doTema(v.tema.id).at(-1);
  if (!novo || (meu ? hora(novo) <= hora(meu) : novo.encerrada_em)) return;
  rodar(false); localStorage.removeItem(chaveTempo(novo)); v.reg = { ...novo }; manterFoco(document.getElementById('tela'), de);
}
export const quandoFoi = d => diaMes(diaDe(d.encerrada_em));
