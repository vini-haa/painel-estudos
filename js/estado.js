// Estado do app em memória. Toda gravação passa por aqui: memória na hora, aparelho em seguida, nuvem quando der.
import './dados/base.js';
import './dados/nuvem.js';
import { diaDe } from './regras/datas.js';
import { juntarVersoes, melhorBase, mesmaConta, mesmoConteudo, proximaVersao, sabeTudo } from './regras/juntar.js';

const { Base, Nuvem } = self;

export const HORAS_PADRAO = [2.5, 2, 2, 2, 2, 2, 3.5]; // domingo a sábado
export const MOTIVOS_PADRAO = ['Não sabia', 'Confundi conceitos', 'Não lembrei a letra da lei', 'Errei a conta', 'Li com pressa', 'Caí na pegadinha', 'Chutei'];
const AJUSTES_PADRAO = { horas: HORAS_PADRAO, motivos: MOTIVOS_PADRAO, caracteresPorLinha: 70, metas: { 'bacen-2027': 68, 'anpd-2027': 72 }, palpite: true };

export const E = {
  sessoes: new Map(), tentativas: new Map(), erros: new Map(), revisoes: new Map(), discursivas: new Map(), ajustes: new Map(),
  ultima: new Map(), primeira: new Map(), porSessao: new Map(), revisoesPorErro: new Map(), porBloco: new Map(),
  certezas: new Map(),   // 'sessão|questão' -> [nível de certeza, palpite do item em branco]
  pendentes: 0, recusados: 0,
  nuvem: { configurada: false, email: null, estado: 'local', quando: null, erro: null },
};

const ouvintes = new Set();
export const aoMudar = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn); };
export const avisar = oque => ouvintes.forEach(fn => fn(oque));

export const ajustes = () => {
  const d = { ...AJUSTES_PADRAO, ...(E.ajustes.get('geral')?.dados || {}) };
  if (!(Array.isArray(d.horas) && d.horas.length === 7 && d.horas.every(Number.isFinite))) d.horas = HORAS_PADRAO;   // ajuste estragado não pode derrubar a tela
  if (!(Array.isArray(d.motivos) && d.motivos.every(m => typeof m === 'string'))) d.motivos = MOTIVOS_PADRAO;
  return d;
};

function indexarTentativa(t) {
  const u = E.ultima.get(t.questao_id), p = E.primeira.get(t.questao_id);
  if (!u || t.respondida_em >= u.respondida_em) E.ultima.set(t.questao_id, t);
  if (!p || t.respondida_em < p.respondida_em) E.primeira.set(t.questao_id, t);
  if (t.sessao_id) {
    if (!E.porSessao.has(t.sessao_id)) E.porSessao.set(t.sessao_id, new Map());
    const m = E.porSessao.get(t.sessao_id), a = m.get(t.questao_id);
    if (!a || t.respondida_em < a.respondida_em) m.set(t.questao_id, t);   // na sessão vale a primeira resposta
  }
}
function indexarRevisao(r) {
  if (!E.revisoesPorErro.has(r.erro_id)) E.revisoesPorErro.set(r.erro_id, []);
  E.revisoesPorErro.get(r.erro_id).push(r);
}
function aplicar(tabela, linha) {
  const nova = !E[tabela].has(linha.id);
  E[tabela].set(linha.id, linha);
  if (tabela === 'discursivas') lembrar(linha);
  if (tabela === 'tentativas' && nova) indexarTentativa(linha);
  if (tabela === 'revisoes' && nova) indexarRevisao(linha);
  if (tabela === 'sessoes' && nova && linha.bloco_id) E.porBloco.set(linha.bloco_id, [...(E.porBloco.get(linha.bloco_id) || []), linha.id]);
  if (tabela === 'ajustes' && linha.id.startsWith('certeza:')) { const sessao = linha.id.split(':')[1]; for (const [q, c] of Object.entries(linha.dados || {})) E.certezas.set(sessao + '|' + q, c); }
}

// datas de cada tabela; só a de encerramento pode faltar
const DATAS = { sessoes: ['iniciada_em', 'encerrada_em', 'atualizado_em'], tentativas: ['respondida_em'], erros: ['criado_em', 'atualizado_em'], revisoes: ['feita_em'], discursivas: ['iniciada_em', 'encerrada_em', 'atualizado_em'], ajustes: ['atualizado_em'] };
const TEXTO = { sessoes: ['tipo'], tentativas: ['questao_id'], erros: ['disciplina'], revisoes: ['erro_id'], discursivas: ['tema_id'], ajustes: [] };
/** A linha serve? Um backup editado à mão ou um registro estragado não pode impedir o app de abrir: fica de fora. */
const serve = (t, l) => !!l && typeof l === 'object' && typeof l.id === 'string' && l.id !== '' && TEXTO[t].every(c => typeof l[c] === 'string')
  && DATAS[t].every(c => l[c] == null ? c === 'encerrada_em' : typeof l[c] === 'string' && !isNaN(Date.parse(l[c]))) && (t !== 'sessoes' || Array.isArray(l.questoes)) && (t !== 'ajustes' || (!!l.dados && typeof l.dados === 'object'));

export async function carregar() {
  const listas = await Promise.all(Base.TABELAS.map(t => Base.todos(t)));
  Base.TABELAS.forEach((t, i) => listas[i].forEach(l => { noBanco.add(l); if (serve(t, l)) aplicar(t, l); else console.warn('registro estragado, fora da tela:', t, l?.id); }));
  await contarFila(); estaTela = uuid().slice(-12);
  const s = await Nuvem.sessao(), c = await Nuvem.config();
  Object.assign(E.nuvem, { configurada: !!(c?.url && c?.chave), email: s?.email || null, quando: await Base.ler('meta', 'sincronizado_em') || null });
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}

async function contarFila() {
  const f = await Base.todos('fila');
  E.pendentes = f.filter(i => !i.recusado).length; E.recusados = f.length - E.pendentes;
}

const agora = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
/** Hora da edição. Quem edita vendo a versão anterior vence, mesmo com o relógio deste aparelho atrasado. */
const carimbo = antes => new Date(Math.max(Date.now(), (Date.parse(antes?.atualizado_em || 0) || 0) + 1)).toISOString();

// Duas janelas do mesmo navegador dividem o banco do aparelho, mas não a memória: o que uma grava, a outra recebe como se viesse de outro aparelho.
const canal = 'BroadcastChannel' in self ? new BroadcastChannel('painel-estudos') : null;
if (canal) canal.onmessage = ev => {
  if (ev.data === 'apagou') return location.reload();
  const m = {}; for (const [t, l] of ev.data) { const minha = E[t].get(l.id); if (t === 'discursivas' || !(minha?.atualizado_em && Date.parse(minha.atualizado_em) > Date.parse(l.atualizado_em))) (m[t] ||= []).push(l); }
  receber(m, true).then(mudou => { if (mudou) avisar('remoto'); return contarFila(); }).then(() => avisar('nuvem')).catch(e => console.error(e));
};

// O que o aparelho recusou (sem espaço) entra com a próxima gravação que der certo. Aqui fica só qual linha é ('tabela|id'): o que se grava é sempre a versão da memória, a mais nova.
const presas = new Set(); let repique = null;
const noBanco = new WeakSet();   // as linhas da memória que já estão gravadas
const DEFEITO = new Set(['DataError', 'DataCloneError', 'TypeError']);   // o erro é do registro, e não do aparelho: tentar de novo só travaria as gravações seguintes
async function noAparelho(pares) {
  const linhas = new Map();
  for (const k of presas) { const i = k.indexOf('|'), t = k.slice(0, i), l = E[t].get(k.slice(i + 1)); if (l) linhas.set(k, [t, l]); }
  for (const [t, l] of pares) linhas.set(t + '|' + l.id, [t, l]);
  try { await Base.salvar([...linhas.values()]); }
  catch (e) {
    if (!DEFEITO.has(e?.name)) for (const [t, l] of pares) presas.add(t + '|' + l.id);
    clearTimeout(repique); if (presas.size) repique = setTimeout(salvarPresas, 5000); throw e;
  }
  for (const [k, [t, l]] of linhas) { noBanco.add(l); if (E[t].get(l.id) === l) presas.delete(k); }   // mudou enquanto gravava: continua presa, até a versão nova entrar
  canal?.postMessage([...linhas.values()]);
}
/** A última versão desta discursiva ainda só existe na memória (gravando agora, ou recusada pelo aparelho)? */
export const semGravar = id => { const r = E.discursivas.get(id); return !!r && !noBanco.has(r); };
async function salvarPresas() { if (presas.size) try { await noAparelho([]); await contarFila(); avisar('guardou'); agendarSync(); } catch { /* continua presa, com nova tentativa marcada */ } }

/** Grava várias linhas de uma vez. pares = [['erros', {...}], ...] */
async function gravar(pares, oque) {
  for (const [t, l] of pares) aplicar(t, l);
  await noAparelho(pares);
  await contarFila();
  avisar(oque || pares[0][0]);
  agendarSync();
}

// ---------- certeza e palpite (Certo ou Errado) ----------
// Ficam na tabela de ajustes, que já sincroniza, numa linha por sessão e por aparelho: um aparelho nunca escreve na linha do outro.
let aparelho = null;
async function esteAparelho() {
  if (!aparelho) { aparelho = await Base.ler('meta', 'aparelho'); if (!aparelho) await Base.gravar('meta', aparelho = uuid().slice(0, 8), 'aparelho'); }
  return aparelho;
}
/** itens: { questao_id: [nível 1 a 3 ou null, palpite 'C', 'E', '-' (não sei) ou null] } */
async function parDeCerteza(sessao, itens) {
  const id = `certeza:${sessao.id}:${await esteAparelho()}`;
  return ['ajustes', { id, dados: { ...E.ajustes.get(id)?.dados, ...itens }, atualizado_em: carimbo(E.ajustes.get(id)) }];
}
/** [nível, palpite] da resposta. Antes desta ferramenta só se sabia quando era chute. */
export const certezaDa = t => E.certezas.get(t.sessao_id + '|' + t.questao_id) || [t.chute ? 3 : null, null];

// ---------- ações do estudo ----------
export async function abrirSessao({ tipo, concurso, formato, bloco_id = null, questoes }) {
  const s = { id: uuid(), tipo, concurso, formato, bloco_id, questoes, iniciada_em: agora(), encerrada_em: null, atualizado_em: agora() };
  await gravar([['sessoes', s]]);
  return s;
}
export const encerrarSessao = s => gravar([['sessoes', { ...s, encerrada_em: agora(), atualizado_em: carimbo(s) }]]);

/** Registra a resposta. Errou ou deixou em branco: já entra no caderno. Em revisão, registra o resultado da revisão. */
export async function responder({ sessao, questao, resposta, chute = false, nivel = null, palpite = null, tempo_seg = null }) {
  const correta = resposta === null ? null : resposta === questao.gabarito;
  const t = { id: uuid(), sessao_id: sessao.id, questao_id: questao.id, concurso: sessao.concurso, formato: questao.formato, resposta, correta, chute, tempo_seg, respondida_em: agora() };
  const pares = [['tentativas', t]];
  if (nivel || palpite) pares.push(await parDeCerteza(sessao, { [questao.id]: [nivel, palpite] }));
  const erro = E.erros.get(questao.id);
  if (sessao.tipo === 'revisao' && erro) {
    pares.push(['revisoes', { id: uuid(), erro_id: erro.id, tentativa_id: t.id, acertou: correta === true, feita_em: agora() }]);
  } else if (correta !== true) pares.push(...paresDeErro(questao, resposta === null ? 'Não sabia' : chute ? 'Chutei' : null));
  await gravar(pares, 'resposta');
  return t;
}

function paresDeErro(questao, motivo) {
  const antigo = E.erros.get(questao.id);
  if (antigo && !antigo.excluido) {
    // errou de novo fora da revisão: volta para a primeira etapa
    return [['revisoes', { id: uuid(), erro_id: antigo.id, tentativa_id: null, acertou: false, feita_em: agora() }]];
  }
  return [['erros', { id: questao.id, questao_id: questao.id, disciplina: questao.topico.split('/')[0], topico: questao.topico, motivo, anotacao: null, regra: null, criado_em: agora(), excluido: false, atualizado_em: carimbo(antigo) }]];
}
export const editarErro = (id, dados) => gravar([['erros', { ...E.erros.get(id), ...dados, atualizado_em: carimbo(E.erros.get(id)) }]]);
export const criarErroManual = d => gravar([['erros', { id: 'manual-' + uuid(), questao_id: null, motivo: null, anotacao: null, regra: null, ...d, criado_em: agora(), excluido: false, atualizado_em: agora() }]]);
export const revisarManual = (id, acertou) => gravar([['revisoes', { id: uuid(), erro_id: id, tentativa_id: null, acertou, feita_em: agora() }]]);
export const salvarAjustes = dados => gravar([['ajustes', { id: 'geral', dados: { ...(E.ajustes.get('geral')?.dados || {}), ...dados }, atualizado_em: carimbo(E.ajustes.get('geral')) }]]);
// Quem grava: esta janela, nesta abertura do app, com um nome sorteado. Dois nomes iguais fariam um texto passar pelo outro, por isso ele é comprido. O número da gravação nunca se repete e promete que a versão inclui tudo o que esta janela já tinha escrito. As últimas versões de cada discursiva ficam na memória.
let estaTela = '', gravacoes = 0; const versoes = new Map();
function lembrar(r) { const l = versoes.get(r.id) || versoes.set(r.id, []).get(r.id); l.push(r); if (l.length > 60) l.shift(); }
/** A última versão que as duas conhecem: por ela se sabe o que cada lado escreveu e o que apagou. guardada: a que a nuvem tinha na última vez, para quando o app fechou e a memória se foi. */
const emComum = (a, b, guardada) => melhorBase(a, b, [guardada, ...(versoes.get(a.id) || [])]);
/** Entre a discursiva daqui e a que chegou: null se a daqui já sabe de tudo; senão, a que fica. sobe: uma não conhecia a outra, as duas foram juntadas, e a soma precisa ir para a nuvem. */
function decidir(minha, l, guardada) {
  const atual = E.discursivas.get(l.id);   // a do banco pode estar atrás da memória (gravando agora, ou recusada por falta de espaço): a soma tem de incluir o que a pessoa acabou de escrever
  if (atual && !sabeTudo(minha, atual)) minha = sabeTudo(atual, minha) ? atual : juntarVersoes(atual, minha, emComum(atual, minha, guardada));
  const hora = r => Date.parse(r.atualizado_em), velha = hora(minha) >= hora(l), nova = velha ? minha : l, vistas = [guardada, ...(versoes.get(l.id) || [])].filter(Boolean);
  // o app de antes desta contagem grava sem contar: a mesma conta de uma versão já vista, com hora posterior à dela, é texto que ninguém aqui conhece
  const semContar = velha && sabeTudo(minha, l) && !vistas.some(x => hora(x) === hora(l)) && vistas.find(x => hora(x) < hora(l) && mesmaConta(x, l));
  if (!semContar && (velha ? sabeTudo(minha, l) : sabeTudo(l, minha))) return velha ? null : { linha: l };
  const j = juntarVersoes(minha, l, semContar || emComum(minha, l, guardada));
  if (mesmoConteudo(j, nova)) return { linha: { ...nova, checklist: j.checklist } };   // as duas telas já tinham juntado, e deu no mesmo: não grava outra vez
  return { linha: { ...j, checklist: { ...j.checklist, _v: proximaVersao(j, estaTela, ++gravacoes) }, atualizado_em: carimbo(nova) }, sobe: true };
}
Nuvem.decidir = decidir;
/** checklist._v numera as gravações de cada tela: é o que permite juntar duas versões que não se conheciam, em vez de uma apagar a outra. */
export const salvarDiscursiva = d => {
  const antes = E.discursivas.get(d.id);
  return gravar([['discursivas', { id: uuid(), meio: 'digitado', texto: null, linhas: null, tempo_seg: 0, nota_conteudo: null, erros_lingua: null, iniciada_em: agora(), encerrada_em: null, excluido: false, ...d, checklist: { ...d.checklist, _v: proximaVersao(d, estaTela, ++gravacoes) }, atualizado_em: carimbo(antes) }]]).then(() => null);
};
export const novoId = uuid;

/** Respostas da sessão, na ordem das questões. O mesmo bloco começado nos dois aparelhos sem internet vira duas sessões: vale a primeira resposta a cada questão, em qualquer uma delas. */
export const respostasDa = s => {
  const mapas = ((s.tipo !== 'simulado' && s.bloco_id && E.porBloco.get(s.bloco_id)) || [s.id]).map(id => E.porSessao.get(id)).filter(Boolean);
  return s.questoes.map(q => mapas.reduce((a, m) => { const t = m.get(q); return t && (!a || Date.parse(t.respondida_em) < Date.parse(a.respondida_em)) ? t : a; }, null));
};
export const sessaoDoBloco = id => (E.porBloco.get(id) || []).map(x => E.sessoes.get(x)).sort((a, b) => Date.parse(a.iniciada_em) - Date.parse(b.iniciada_em) || a.id.localeCompare(b.id))[0] || null;
export const feitasNoDia = dia => [...E.tentativas.values()].filter(t => diaDe(t.respondida_em) === dia);

// ---------- simulado: as respostas só viram tentativas na entrega ----------
export const guardarRascunho = (id, r) => Base.gravar('meta', r, 'rascunho:' + id);
export const lerRascunho = id => Base.ler('meta', 'rascunho:' + id);
export async function entregarSimulado(s, rascunho, mapa) {
  if (E.sessoes.get(s.id)?.encerrada_em) return;   // já entregue em outra tela: as respostas não entram duas vezes
  const pares = [], certezas = {}, fim = agora(), media = Math.round(rascunho.gasto / Math.max(1, s.questoes.length));
  for (const id of s.questoes) {
    const q = mapa.get(id); if (!q) continue;
    const resposta = rascunho.respostas[id] || null, correta = resposta === null ? null : resposta === q.gabarito;
    pares.push(['tentativas', { id: uuid(), sessao_id: s.id, questao_id: id, concurso: s.concurso, formato: q.formato, resposta, correta, chute: !!resposta && rascunho.certeza?.[id] === 3, tempo_seg: media, respondida_em: fim }]);
    if (q.formato === 'CE') { const nivel = resposta ? rascunho.certeza?.[id] || 1 : null, palpite = resposta ? null : rascunho.palpites?.[id] || null; if (nivel || palpite) certezas[id] = [nivel, palpite]; }
    if (correta !== true) pares.push(...paresDeErro(q, resposta === null ? 'Não sabia' : rascunho.certeza?.[id] === 3 ? 'Chutei' : null));
  }
  if (Object.keys(certezas).length) pares.push(await parDeCerteza(s, certezas));
  pares.push(['sessoes', { ...s, encerrada_em: fim, atualizado_em: carimbo(s) }]);
  await gravar(pares, 'resposta');
  await Base.apagar('meta', 'rascunho:' + s.id);
}

// ---------- sincronização ----------
let relogio = null, rodando = null, deNovo = false, comTudo = false, seguidas = 0;   // seguidas: quantas vezes o envio falhou sem dar certo no meio
export function agendarSync(ms = 1500) {
  if (!E.nuvem.configurada || !E.nuvem.email) return;
  clearTimeout(relogio);
  relogio = setTimeout(() => sincronizar(), ms);
  // Android e computador (Chrome/Edge): o navegador termina o envio mesmo com o app fechado
  if (E.pendentes) navigator.serviceWorker?.ready.then(r => r.sync?.register('enviar-fila')).catch(() => {});
}
/**
 * Põe na memória o que chegou. Na discursiva, se uma das versões não conhece a outra, as duas se juntam e a soma sobe; nas demais tabelas vale a edição mais nova, como sempre.
 * junta: a soma já foi feita e gravada na chegada (nuvem.js), e aqui se grava de novo, porque o que a pessoa digitou nesse instante pode ter entrado por cima. daJanela: veio de outra janela deste navegador. Devolve se ainda falta avisar a tela.
 */
async function receber(m, daJanela = false) {
  const entram = [], juntas = []; let juntou = false;
  for (const [t, linhas] of Object.entries(m)) for (const { junta, ...l } of linhas) {
    const minha = t === 'discursivas' && E.discursivas.get(l.id), r = minha ? decidir(minha, l) : { linha: l };
    juntou ||= !!junta || !!r?.sobe; if (r) (r.sobe || junta ? juntas : entram).push([t, r.linha]);
  }
  for (const [t, l] of entram) { noBanco.add(l); aplicar(t, l); } for (const [t, l] of juntas) aplicar(t, l);   // o que entra já foi gravado por quem trouxe
  if (juntou) { if (rodando) deNovo = true; else agendarSync(); avisar('juntou'); }
  if (m.discursivas && entram.length + juntas.length) avisar('remoto');   // já, antes de esperar a gravação: a tela aberta não pode gravar por cima do que acabou de chegar
  if (!daJanela && entram.length) canal?.postMessage(entram);
  if (juntas.length) await noAparelho(juntas).catch(e => console.error(e));   // recusada, fica presa e entra depois
  return entram.some(([t]) => t !== 'discursivas');
}

/** tudo: manda de novo também o que o servidor tinha recusado (ao abrir o app e no botão de Ajustes). */
export function sincronizar(tudo = false) {
  if (!E.nuvem.configurada || !E.nuvem.email) return Promise.resolve();
  comTudo ||= tudo === true;
  if (rodando) { deNovo = true; return rodando; }
  rodando = (async () => {
    let mudou = false; const entregar = async m => { if (await receber(m)) mudou = true; };
    E.nuvem.estado = 'enviando'; avisar('nuvem');
    try {
      const inclui = comTudo; comTudo = false;
      let falhou = null; try { await Nuvem.enviarFila(inclui, entregar); } catch (e) { if (!e.status) throw e; falhou = e; }   // o servidor não aceitou uma parte: o que há de novo nele chega assim mesmo
      await Nuvem.buscarNovidades(entregar); if (falhou) throw falhou;
      E.nuvem.estado = 'ok'; E.nuvem.erro = null; E.nuvem.quando = agora(); seguidas = 0;
      await Base.gravar('meta', E.nuvem.quando, 'sincronizado_em');
      await contarFila();
    } catch (e) {
      await contarFila();
      if (e instanceof Nuvem.SemRede) E.nuvem.estado = 'offline';
      else if (e instanceof Nuvem.SemLogin) { E.nuvem.estado = 'local'; E.nuvem.email = null; E.nuvem.erro = 'Entre de novo para sincronizar.'; }
      else { E.nuvem.estado = 'erro'; E.nuvem.erro = e.message; }
      // servidor fora do ar ou rede ruim: tenta de novo sozinho, cada vez com mais espera. No iPhone ninguém mais faria isso
      if (E.nuvem.email && E.pendentes) { clearTimeout(relogio); relogio = setTimeout(sincronizar, [10e3, 60e3, 300e3][Math.min(seguidas++, 2)]); }
    } finally { rodando = null; if (mudou) avisar('remoto'); avisar('nuvem'); }   // mesmo se a rede caiu no meio: o que entrou aparece
    if (deNovo) { deNovo = false; agendarSync(300); }
  })();
  return rodando;
}

/** manual: escolhida em Ajustes neste aparelho. Vale mais que a do config.js, que é a padrão do app. */
export async function configurarNuvem(url, chave, manual = true) {
  if (!manual && (await Nuvem.config())?.manual) return;
  await Base.gravar('meta', { url: url.trim(), chave: chave.trim(), manual }, 'config');
  E.nuvem.configurada = !!(url.trim() && chave.trim()); avisar('nuvem');
}
export async function entrar(email, senha) {
  await Nuvem.entrar(email, senha);
  E.nuvem.email = email; E.nuvem.erro = null;
  // tudo que foi feito antes do login também sobe
  const pares = Base.TABELAS.flatMap(t => [...E[t].values()].map(l => [t, l]));
  const cursor = await Base.ler('meta', 'cursor:tentativas');
  if (pares.length && !cursor) await Base.salvar(pares);
  await sincronizar();
}
export async function sair() { await Nuvem.sair(); Object.assign(E.nuvem, { email: null, estado: 'local' }); avisar('nuvem'); }

// ---------- backup ----------
export function backup() {
  return { app: 'painel-estudos', versao: 1, exportado_em: agora(), tabelas: Object.fromEntries(Base.TABELAS.map(t => [t, [...E[t].values()]])) };
}
export async function restaurar(d) {
  if (d?.app !== 'painel-estudos' || !d.tabelas) throw new Error('Este arquivo não é um backup do painel.');
  const pares = []; let fora = 0;
  for (const t of Base.TABELAS) for (const l of Array.isArray(d.tabelas[t]) ? d.tabelas[t] : []) {
    if (!serve(t, l)) { fora++; continue; }
    const local = E[t].get(l.id);
    if (local && (!l.atualizado_em || Date.parse(local.atualizado_em) >= Date.parse(l.atualizado_em))) continue;
    pares.push([t, l]);
  }
  if (pares.length) await gravar(pares, 'remoto');
  return { entraram: pares.length, fora };
}
export async function apagarTudo() {
  for (const t of [...Base.TABELAS, 'fila', 'meta', 'banco', 'arquivos']) await Base.limpar(t);
  for (const k of Object.keys(localStorage)) if (/^(texto|tempo):/.test(k)) localStorage.removeItem(k);   // as cópias da discursiva também saem
  canal?.postMessage('apagou');
}
