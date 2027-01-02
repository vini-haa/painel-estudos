import { h, icone, aviso, manterFoco, tempo, num, plural, vazio } from '../ui.js';
import { formatar } from '../texto.js';
import { E, ajustes, salvarDiscursiva, semGravar, novoId } from '../estado.js';
import { C, concurso, rotuloLeitura } from '../dados/conteudo.js';
import { notaDiscursiva } from '../regras/pontuacao.js';
import { juntarTexto, juntarVersoes, ondeFica, sabeTudo } from '../regras/juntar.js';
import { abrirLeitura } from '../leitura.js';
import { diaDe, diaMes } from '../regras/datas.js';

export const titulo = 'Discursivas';
export const TIPO = { redacao: 'Redação', situacao_problema: 'Situação-problema', questao: 'Questão' };
let v = null; // { tema, reg, salvo, sujo, desde, falhou, rodando, relogio, mexeu, partida, copias }   salvo: a última versão gravada ou recebida; sujo: há texto digitado depois dela; mexeu: a última vez que esta tela teve algo por gravar, mudou de etapa ou ligou o relógio

const doTema = id => [...E.discursivas.values()].filter(d => d.tema_id === id && !d.excluido).sort((a, b) => a.iniciada_em.localeCompare(b.iniciada_em));
// O relógio correndo não é edição: o tempo depois da última gravação fica só neste aparelho. Se fosse para o registro, a tela esquecida aberta gravaria por cima do que foi escrito no outro.
const chaveTempo = r => 'tempo:' + r.id, guardarTempo = () => localStorage.setItem(chaveTempo(v.reg), v.reg.tempo_seg);
// Cada letra vai na hora para uma cópia neste aparelho, uma por janela, que some quando a gravação termina: recarregar, travar ou ficar sem bateria não apaga o que foi digitado.
// partida: a última versão que está no banco e que este texto já inclui. É por ela que se junta depois, se o app fechar antes de gravar.
const janela = crypto.randomUUID().slice(0, 8), chaveCopia = r => `texto:${r.id}:${janela}`, partidaDe = r => ({ sobre: r?.atualizado_em || null, antes: r && !semGravar(r.id) ? { texto: r.texto, guia: guiaDe(r) } : null });
function copiarAqui() { v.partida ||= partidaDe(v.salvo); try { localStorage.setItem(chaveCopia(v.reg), JSON.stringify({ ...v.partida, v: v.reg.checklist?._v, texto: v.reg.texto, guia: guiaDe(v.reg), reg: semGravar(v.reg.id) ? v.reg : undefined })); } catch { /* sem espaço: o texto continua na tela, e a gravação avisa se falhar */ } }
/** As cópias deste texto que ficaram sem gravar, desta janela e das que já fecharam: [[chave, como estava, conteúdo], ...] */
const copiasDe = r => Object.keys(localStorage).filter(k => k.startsWith('texto:' + r.id)).map(k => { const cru = localStorage.getItem(k); try { return [k, cru, JSON.parse(cru)]; } catch { return [k, cru, {}]; } });
/** Já estão no banco: saem. A de uma janela que continuou escrevendo mudou, e fica. */
const largar = l => { for (const [k, cru] of l || []) if (localStorage.getItem(k) === cru) localStorage.removeItem(k); };
/** A discursiva começada com o aparelho já sem espaço: o registro só existe na cópia. */
const soNaCopia = id => Object.keys(localStorage).filter(k => k.startsWith('texto:')).map(k => { try { return JSON.parse(localStorage.getItem(k)).reg; } catch { return null; } }).filter(r => r?.tema_id === id && !E.discursivas.has(r.id)).at(-1);
/** O último texto do tema, com o que ficou nas cópias e não chegou a ser gravado. */
function retomar(id) {
  const r = doTema(id).at(-1) || soNaCopia(id); if (!r) return { reg: null, salvo: null, sujo: false }; const existe = E.discursivas.has(r.id);
  const reg = { ...r, tempo_seg: r.encerrada_em ? r.tempo_seg : Math.max(r.tempo_seg, +localStorage.getItem(chaveTempo(r)) || 0) }, copias = copiasDe(r), g = guiaDe(r);
  copias.forEach(([, , c], i) => {
    const a = c.antes, h = guiaDe(reg), mesma = !i && (c.sobre === r.atualizado_em || (!!r.checklist?._v && sabeTudo({ checklist: { _v: c.v } }, r))), junta = (minha, outra, base) => mesma ? minha || '' : juntarTexto(minha, outra, a ? base || '' : null);   // a cópia já inclui o que está no banco: vale ela. O texto mudou em outro lugar: as duas se juntam
    reg.texto = junta(c.texto, reg.texto, a?.texto) || null; if (h && c.guia) reg.checklist = { ...reg.checklist, _guia: { ...h, ...(mesma ? c.guia : {}), roteiro: junta(c.guia.roteiro, h.roteiro, a?.guia?.roteiro), paragrafo: junta(c.guia.paragrafo, h.paragrafo, a?.guia?.paragrafo) } };
  });
  const sujo = !existe || (reg.texto || '') !== (r.texto || '') || JSON.stringify(guiaDe(reg)) !== JSON.stringify(g), fica = sujo || semGravar(r.id); if (!fica) largar(copias);
  return { reg, salvo: existe ? r : null, sujo, copias: fica ? copias : [], partida: fica && copias.length === 1 ? { sobre: copias[0][2].sobre, antes: copias[0][2].antes } : null };
}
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
/** Guarda o que foi digitado numa etapa. */
function anotar(d) { v.reg.checklist = { ...v.reg.checklist, _guia: { ...guiaDe(v.reg), ...d } }; agendar(); }

const linhasDe = r => !r ? 0 : r.meio === 'papel' || (r.encerrada_em && r.linhas != null) ? r.linhas : contarLinhas(r.texto, porLinha());   // terminado: as linhas contadas naquele dia, mesmo que a letra mude depois em Ajustes
const comando = (t, D) => h`${formatar(t.comando)}<p class="menor fraco">Até ${D.linhas} linhas. ${D.aviso}</p>`;
/** Tempo que falta ou, depois do fim, o que passou, com um sinal de mais. */
const falta = (D, r) => D.minutos * 60 - r.tempo_seg, mostrador = n => (n < 0 ? '+' : '') + tempo(Math.abs(n));
/** A folha do texto completo: relógio, linhas e o texto (ou as linhas usadas no papel). */
const editor = (D, r, linhas) => h`<section class="folha"><div class="linha"><span class="relogio ${falta(D, r) <= 0 ? 'fim' : ''}" id="relogio">${mostrador(falta(D, r))}</span><button type="button" class="bt pequeno" data-acao="relogio" id="bt-relogio">${icone(v.rodando ? 'pausa' : 'tocar')}${v.rodando ? 'Pausar' : r.tempo_seg ? 'Continuar' : 'Começar'}</button><span class="cresce"></span>${r.meio === 'digitado' && h`<span class="n menor" id="linhas">${linhas} de ${D.linhas} linhas</span>`}</div>
      ${r.meio === 'digitado' ? h`<textarea class="pauta" data-digita="texto" aria-label="Seu texto" spellcheck="false">${r.texto || ''}</textarea>${daFolha()}` : h`<p class="fraco">Escreva no papel pautado e volte aqui quando terminar.</p><label class="campo" style="max-width:200px">Linhas usadas<input type="number" min="1" max="60" data-muda="linhas" value="${r.linhas || ''}"></label>`}
      <p class="nota-aviso" id="excesso" ${linhas <= D.linhas && 'hidden'}>${icone('alerta')}<span>O texto passou de ${D.linhas} linhas. Na prova, o que excede não é corrigido.</span></p>
      <div class="linha solta"><button type="button" class="bt cheio" data-acao="terminar">Terminar e avaliar</button></div></section>`;
function tema(el, id) {
  const t = C.temas.find(x => x.id === id);
  if (!t) { el.innerHTML = vazio('Tema não encontrado', 'Ele pode ter saído do cronograma.', h`<a class="bt" href="#/discursivas">Ver os temas</a>`).s; return; }
  if (v?.tema.id !== id) { sair(); v = { tema: t, ...retomar(id), rodando: false }; if (v.sujo) agendar(); }
  const c = concurso(t.concurso), D = c.discursiva, r = v.reg, fim = !!r?.encerrada_em, linhas = linhasDe(r), emEtapas = !fim && guiaDe(r);
  el.innerHTML = h`<div class="cab"><div><p class="menor"><a href="#/discursivas">Discursivas</a> · ${c.nome}, ${TIPO[t.tipo].toLowerCase()}</p><h1>${t.titulo}</h1></div></div>
    ${emEtapas ? h`<details class="folha questao tema recolhe" ${emEtapas.etapa === 1 && 'open'}><summary><strong>O que o tema pede</strong>${icone('seguir')}</summary>${comando(t, D)}</details>` : h`<section class="folha questao" style="font-size:1rem">${comando(t, D)}</section>`}
    ${!r && h`<section class="folha"><h2>Como você vai escrever?</h2><p class="fraco menor">No treino guiado você faz o roteiro, um parágrafo e só então o texto inteiro, com o espelho ao lado. Na tela ou no papel, é direto, como na prova.</p><div class="linha solta"><button type="button" class="bt cheio" data-acao="comecar" data-meio="digitado" data-guia="1">Treino guiado</button><button type="button" class="bt" data-acao="comecar" data-meio="digitado">Digitar aqui</button><button type="button" class="bt" data-acao="comecar" data-meio="papel">Escrever no papel</button></div></section>`}
    ${r && !fim && (emEtapas ? guiada(t, r, editor(D, r, linhas)) : editor(D, r, linhas))}
    ${fim && avaliacao(t, c, r, linhas)}
    ${anteriores(t, c, r)}
    ${t.refs?.length > 0 && (fim || !r) && h`<section class="folha"><h2>${fim ? 'Para conferir' : 'Se precisar revisar antes'}</h2><div class="linha solta">${t.refs.map(x => h`<button type="button" class="bt pequeno" data-acao="ler" data-doc="${x.doc}" data-ancora="${x.ancora}">${icone('ler')}${rotuloLeitura(x)}</button>`)}</div></section>`}`.s;
}

/** Os outros textos deste tema: o que foi escrito antes de "Escrever de novo", ou começado no outro aparelho sem internet. */
function anteriores(t, c, r) {
  const l = doTema(t.id).filter(x => x.id !== r?.id && (x.texto || guiaDe(x)?.roteiro || guiaDe(x)?.paragrafo)); if (!l.length) return '';
  return h`<section class="folha"><h2>${l.length === 1 ? 'Outro texto seu' : 'Outros textos seus'} sobre este tema</h2>${l.reverse().map(x => { const n = x.encerrada_em ? notaDiscursiva(c, x) : null; return h`<details class="recolhe"><summary><strong>${diaMes(diaDe(x.encerrada_em || x.iniciada_em))}</strong><span class="fraco menor">${x.encerrada_em ? n === null ? 'terminado, sem nota' : `nota ${num(n)}` : 'não terminado'}</span>${icone('seguir')}</summary><div style="white-space:pre-wrap;line-height:1.6">${x.texto || [guiaDe(x).roteiro, guiaDe(x).paragrafo].filter(Boolean).join('\n\n')}</div></details>`; })}</section>`;
}

/** Nota, mínimo e desconto: mudam sozinhos com a nota e os erros, sem refazer os campos em que a pessoa está digitando. */
function conta(c, r, linhas) {
  const D = c.discursiva, nota = notaDiscursiva(c, { ...r, linhas }), valem = Math.min(linhas || D.linhas, D.linhas);
  return h`${nota !== null && h`<div class="placar"><div><b class="n">${num(nota)}</b><span>nota do texto, de ${D.valor}</span></div>${D.peso > 1 && h`<div><b class="n">${num(nota * D.peso)}</b><span>pontos na nota final</span></div>`}<div><b class="n">${linhas || '–'}</b><span>linhas</span></div><div><b class="n">${tempo(r.tempo_seg)}</b><span>de ${D.minutos}:00</span></div></div>`}
    ${nota !== null && D.minimo_por_texto && nota < D.minimo_por_texto && h`<p class="nota-aviso">${icone('alerta')}<span>Abaixo de ${D.minimo_por_texto}, o candidato é eliminado nesta questão.</span></p>`}
    ${D.desconto_por_erro && h`<p class="mini">Desconto do edital: 4 × erros ÷ linhas escritas. Com ${plural(valem, 'linha', 'linhas')}, cada erro tira ${num(4 / valem * D.peso)} da nota final.</p>`}`;
}
function avaliacao(t, c, r, linhas) {
  const D = c.discursiva, soma = t.espelho.reduce((s, x) => s + x.pontos, 0);
  const sugerida = Math.round(t.espelho.reduce((s, x, i) => s + x.pontos * (r.checklist?.[i] ?? 0), 0) / soma * D.valor * 2) / 2;
  return h`<section class="folha"><h2>Avaliação</h2><p class="fraco menor">Marque o que o seu texto trouxe. O espelho foi escrito para este tema; não é da banca.</p>
    ${t.espelho.map((x, i) => h`<div class="linha solta" style="border-top:1px solid var(--linha);padding-top:10px"><span class="cresce" style="flex-basis:240px">${x.item}</span><div class="fichas" role="group" aria-label="${x.item}">${[[1, 'Sim'], [.5, 'Em parte'], [0, 'Não']].map(([n, tx]) => h`<button type="button" data-acao="item" data-i="${i}" data-n="${n}" aria-pressed="${r.checklist?.[i] === n}">${tx}</button>`)}</div></div>`)}
    <div class="grade"><label class="campo">Nota de conteúdo (0 a ${D.valor})<input type="number" min="0" max="${D.valor}" step="0.5" data-muda="nota" value="${r.nota_conteudo ?? ''}" placeholder="sugestão: ${num(sugerida)}"></label>
      ${D.desconto_por_erro && h`<label class="campo">Erros de português<input type="number" min="0" max="99" step="1" data-muda="erros" value="${r.erros_lingua ?? ''}" placeholder="0"></label>`}</div>
    <div id="conta">${conta(c, r, linhas)}</div>
    ${guiaDe(r)?.roteiro && h`<details><summary class="menor fraco" style="cursor:pointer">Comparar com o seu roteiro</summary><ol style="margin-top:8px;padding-left:1.3em">${topicosDe(guiaDe(r).roteiro).map(x => h`<li>${x}</li>`)}</ol></details>`}
    ${r.texto && h`<details><summary class="menor fraco" style="cursor:pointer">Reler o seu texto</summary><div style="margin-top:8px;white-space:pre-wrap;line-height:1.6">${r.texto}</div></details>`}
    <div class="linha solta">${r.texto && h`<button type="button" class="bt" data-acao="copiar">${icone('copiar')}Copiar para correção</button>`}<button type="button" class="bt" data-acao="de-novo">Escrever de novo</button></div></section>`;
}

const de = () => tema(document.getElementById('tela'), v.tema.id);
/** Enquanto grava, a pessoa pode continuar digitando, sair da tela ou recomeçar: depois da espera, nada aqui mexe no que está na tela. Se o aparelho recusar, avisa e tenta de novo. */
async function guardar(d = {}) {
  const eu = v; clearTimeout(espera); eu.reg = { ...eu.reg, ...d }; eu.sujo = false; eu.desde = 0;
  const reg = eu.reg, feito = salvarDiscursiva(reg), esta = eu.salvo = E.discursivas.get(reg.id); reg.atualizado_em = esta.atualizado_em; reg.checklist = esta.checklist;
  try { await feito; largar(eu.copias); eu.copias = []; eu.partida = eu.sujo ? partidaDe(esta) : null; if (!eu.sujo) localStorage.removeItem(chaveCopia(reg)); eu.falhou = false; }
  catch (e) { console.error(e); if (!eu.falhou) aviso('O aparelho está sem espaço para guardar. O texto continua na tela, e o app vai tentar de novo.', { tempo: 8000 }); eu.falhou = true; if (v === eu) agendar(5000); }
}
/** Grava na pausa da digitação e, para quem escreve sem parar, a cada 8 segundos. */
function agendar(ms = 900) {
  v.sujo = true; v.mexeu = Date.now(); v.desde ||= v.mexeu; copiarAqui(); clearTimeout(espera); const eu = v;
  espera = setTimeout(() => { if (v === eu && eu.sujo) guardar(); }, Math.max(0, Math.min(ms, v.desde + 8000 - Date.now())));
}
/** Grava e diz se a pessoa continua nesta tela: quem sai durante a gravação não pode ter a tela seguinte mexida. */
async function guardarAqui(d) { const eu = v; await guardar(d); return v === eu; }
// fechou o app ou trocou de aba: grava já, sem esperar a pausa na digitação. O iPhone pode encerrar a página em segundo plano
document.addEventListener('visibilitychange', () => { if (!document.hidden || !v?.reg) return; if (v.sujo) guardar(); if (v.rodando) guardarTempo(); });
function tique() {
  if (!v?.rodando) return;
  v.reg.tempo_seg++;
  const n = falta(concurso(v.tema.concurso).discursiva, v.reg), el = document.getElementById('relogio');
  if (el) { el.textContent = mostrador(n); el.classList.toggle('fim', n <= 0); }
  if (n === 0) aviso('O tempo da prova para este texto acabou.', { tempo: 6000 });
  if (v.reg.tempo_seg % 15 === 0) guardarTempo();
}
function rodar(liga) { v.rodando = liga; if (liga) v.mexeu = Date.now(); clearInterval(v.relogio); if (liga) v.relogio = setInterval(tique, 1000); }

export const acoes = {
  async comecar(b) { const c = concurso(v.tema.concurso); v.reg = { id: novoId(), tema_id: v.tema.id, concurso: c.id, tipo: v.tema.tipo, meio: b.dataset.meio, limite_linhas: c.discursiva.linhas, texto: null, linhas: null, tempo_seg: 0, checklist: b.dataset.guia ? { _guia: novaGuia(v.tema) } : {}, nota_conteudo: null, erros_lingua: null, iniciada_em: new Date().toISOString(), encerrada_em: null, excluido: false }; if (!await guardarAqui({})) return; rodar(!b.dataset.guia); de(); document.querySelector('.pauta, .roteiro')?.focus(); },
  /** Muda de etapa, para a frente ou para trás. O relógio da prova só corre no texto completo, que já começa com o parágrafo escrito. */
  async etapa(b) {
    const g = { ...guiaDe(v.reg), etapa: +b.dataset.n }, comeca = g.etapa === 3 && !(v.reg.texto || '').trim() && g.paragrafo.trim();
    rodar(false); v.mexeu = Date.now(); if (!await guardarAqui({ checklist: { ...v.reg.checklist, _guia: g }, ...(comeca ? { texto: g.paragrafo.trim() } : {}) })) return; de(); scrollTo(0, 0); document.querySelector('.etapas [aria-current]')?.focus({ preventScroll: true });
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
  'de-novo'() { v.reg = null; v.salvo = null; de(); scrollTo(0, 0); },
  ler: b => abrirLeitura(b.dataset.doc, b.dataset.ancora),
};
let espera;
/** O contador do campo: tópicos do roteiro, linhas do parágrafo ou do texto. */
function recontar(el) {
  const diz = (id, t) => { document.getElementById(id).textContent = t; }, D = concurso(v.tema.concurso).discursiva, oque = el.dataset.digita;
  if (oque === 'roteiro') diz('topicos', plural(topicosDe(el.value).length, 'tópico', 'tópicos')); else if (oque === 'paragrafo') diz('linhas-par', linhasDoParagrafo(el.value));
  else { const n = contarLinhas(el.value, porLinha()); diz('linhas', `${n} de ${D.linhas} linhas`); document.getElementById('excesso').hidden = n <= D.linhas; }
}
export const digitacao = {
  roteiro(el) { anotar({ roteiro: el.value }); recontar(el); },
  paragrafo(el) { anotar({ paragrafo: el.value }); recontar(el); },
  texto(el) {
    v.reg.texto = el.value; agendar(); recontar(el);
    if (!v.rodando) { rodar(true); document.getElementById('bt-relogio').innerHTML = h`${icone('pausa')}Pausar`.s; }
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
  nota: el => avaliar(el, 'nota_conteudo', 20), erros(el) { if (el.value !== '') el.value = Math.round(+el.value.replace(',', '.')) || 0; return avaliar(el, 'erros_lingua', 99); },
};
export function sair() { if (!v) return; clearInterval(v.relogio); clearTimeout(espera); if (v.reg && E.discursivas.has(v.reg.id)) { if (v.sujo) guardar(); else if (!v.reg.encerrada_em) guardarTempo(); } v = null; }
const hora = r => Date.parse(r.atualizado_em) || 0;   // o servidor devolve a mesma hora com outro fuso escrito
/** Onde fica o cursor quando a junção não sabe dizer: o lugar com a vizinhança mais parecida. O que vem antes dele pesa mais, para a próxima letra sair depois da última. */
function ondeFicou(antes, c, txt) {
  const e = Math.min(80, c), d = Math.min(80, antes.length - c); let lugar = txt.length, nota = -1;
  for (let p = 0; p <= txt.length; p++) {
    let i = 0, j = 0; while (i < e && i < p && antes[c - 1 - i] === txt[p - 1 - i]) i++; while (j < d && antes[c + j] === txt[p + j]) j++;
    const n = (e && i / e * 2) + (d && j / d); if (n > nota || (n === nota && Math.abs(p - c) < Math.abs(lugar - c))) { nota = n; lugar = p; }
  }
  return lugar;
}
/** Troca o texto de um campo sem tirar o cursor do lugar em que a pessoa está digitando. outro e base: o que chegou e de onde os dois partiram. */
function trocar(el, txt, outro, base) {
  if (document.activeElement !== el) { el.value = txt; return; }
  const antes = el.value, c = el.selectionStart, certo = ondeFica(antes, c, outro, base, txt), p = certo < 0 ? ondeFicou(antes, c, txt) : certo; el.value = txt; el.setSelectionRange(p, p);
}
/** O texto mudou no outro aparelho ou em outra janela. Sem letra por gravar aqui, vale a versão mais nova. Com letra, as duas se juntam: o que cada lado escreveu continua. */
export function chegou() {
  if (!v) return; const meu = v.reg, base = v.salvo, novo = meu ? E.discursivas.get(meu.id) : doTema(v.tema.id).at(-1);
  if (!novo || (meu ? novo === base || hora(novo) < hora(base) : novo.encerrada_em)) return;
  if (meu && hora(novo) === hora(base)) { v.salvo = novo; meu.checklist = { ...meu.checklist, _v: novo.checklist?._v }; return; }   // o mesmo texto, que agora inclui mais gravações
  const digitou = !!meu && v.sujo, parada = Date.now() - (v.mexeu || 0), etapa = guiaDe(meu)?.etapa, D = concurso(v.tema.concurso).discursiva;   // parada: há quanto tempo ninguém escreve nesta tela. É o que separa quem está aqui de quem só a deixou aberta
  v.reg = digitou ? { ...juntarVersoes({ ...meu, atualizado_em: new Date(hora(novo) + 1).toISOString() }, novo, base), atualizado_em: novo.atualizado_em } : { ...novo }; v.salvo = novo; if (!semGravar(novo.id)) v.partida = null;   // +1: o que está na tela foi digitado agora
  if (meu && parada < 120000 && etapa && guiaDe(v.reg)) v.reg.checklist = { ...v.reg.checklist, _guia: { ...guiaDe(v.reg), etapa } };   // não é levada, no meio da frase, para a etapa em que o outro aparelho está
  if (digitou) agendar();
  else if (v.rodando && parada < 600000 && !novo.encerrada_em) v.reg.tempo_seg = Math.max(meu.tempo_seg, novo.tempo_seg);   // parou só para pensar: o relógio segue, sem voltar atrás
  else { rodar(false); localStorage.removeItem(chaveTempo(novo)); }
  // no mesmo campo, só o texto muda: refazer a tela fecharia o teclado do iPhone e levaria o cursor embora
  const campo = document.querySelector('.pauta, .roteiro'), nele = r => (campo.dataset.digita === 'texto' ? r.texto : guiaDe(r)?.[campo.dataset.digita]) || '';
  if (meu && campo && !v.reg.encerrada_em && guiaDe(v.reg)?.etapa === etapa) {
    trocar(campo, nele(v.reg), nele(novo), base && nele(base)); recontar(campo); const r = document.getElementById('relogio'), b = document.getElementById('bt-relogio');
    if (r && !v.rodando) { r.textContent = mostrador(falta(D, v.reg)); b.innerHTML = h`${icone('tocar')}${v.reg.tempo_seg ? 'Continuar' : 'Começar'}`.s; }
  } else { if (v.reg.encerrada_em) rodar(false); manterFoco(document.getElementById('tela'), de); }
  if (digitou) aviso('Este texto também mudou em outra tela. As duas versões foram juntadas: confira.', { tempo: 7000 });
}
export const quandoFoi = d => diaMes(diaDe(d.encerrada_em));
