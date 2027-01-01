// Estado do app em memória. Toda gravação passa por aqui: memória na hora, aparelho em seguida, nuvem quando der.
import './dados/base.js';
import './dados/nuvem.js';
import { diaDe } from './regras/datas.js';

const { Base, Nuvem } = self;

export const HORAS_PADRAO = [2.5, 2, 2, 2, 2, 2, 3.5]; // domingo a sábado
export const MOTIVOS_PADRAO = ['Não sabia', 'Confundi conceitos', 'Não lembrei a letra da lei', 'Errei a conta', 'Li com pressa', 'Caí na pegadinha', 'Chutei'];
const AJUSTES_PADRAO = { horas: HORAS_PADRAO, motivos: MOTIVOS_PADRAO, caracteresPorLinha: 70, metas: { 'bacen-2027': 68, 'anpd-2027': 72 }, palpite: true };

export const E = {
  sessoes: new Map(), tentativas: new Map(), erros: new Map(), revisoes: new Map(), discursivas: new Map(), ajustes: new Map(),
  ultima: new Map(), primeira: new Map(), porSessao: new Map(), revisoesPorErro: new Map(),
  certezas: new Map(),   // 'sessão|questão' -> [nível de certeza, palpite do item em branco]
  pendentes: 0, recusados: 0,
  nuvem: { configurada: false, email: null, estado: 'local', quando: null, erro: null },
};

const ouvintes = new Set();
export const aoMudar = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn); };
export const avisar = oque => ouvintes.forEach(fn => fn(oque));

export const ajustes = () => ({ ...AJUSTES_PADRAO, ...(E.ajustes.get('geral')?.dados || {}) });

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
  if (tabela === 'tentativas' && nova) indexarTentativa(linha);
  if (tabela === 'revisoes' && nova) indexarRevisao(linha);
  if (tabela === 'ajustes' && linha.id.startsWith('certeza:')) { const sessao = linha.id.split(':')[1]; for (const [q, c] of Object.entries(linha.dados || {})) E.certezas.set(sessao + '|' + q, c); }
}

export async function carregar() {
  const listas = await Promise.all(Base.TABELAS.map(t => Base.todos(t)));
  Base.TABELAS.forEach((t, i) => listas[i].forEach(l => aplicar(t, l)));
  await contarFila();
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

/** Grava várias linhas de uma vez. pares = [['erros', {...}], ...] */
async function gravar(pares, oque) {
  for (const [t, l] of pares) aplicar(t, l);
  await Base.salvar(pares);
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
  return ['ajustes', { id, dados: { ...E.ajustes.get(id)?.dados, ...itens }, atualizado_em: agora() }];
}
/** [nível, palpite] da resposta. Antes desta ferramenta só se sabia quando era chute. */
export const certezaDa = t => E.certezas.get(t.sessao_id + '|' + t.questao_id) || [t.chute ? 3 : null, null];

// ---------- ações do estudo ----------
export async function abrirSessao({ tipo, concurso, formato, bloco_id = null, questoes }) {
  const s = { id: uuid(), tipo, concurso, formato, bloco_id, questoes, iniciada_em: agora(), encerrada_em: null, atualizado_em: agora() };
  await gravar([['sessoes', s]]);
  return s;
}
export const encerrarSessao = s => gravar([['sessoes', { ...s, encerrada_em: agora(), atualizado_em: agora() }]]);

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
  return [['erros', { id: questao.id, questao_id: questao.id, disciplina: questao.topico.split('/')[0], topico: questao.topico, motivo, anotacao: null, regra: null, criado_em: agora(), excluido: false, atualizado_em: agora() }]];
}
export const mandarParaCaderno = (questao, motivo = 'Chutei') => gravar(paresDeErro(questao, motivo));
export const editarErro = (id, dados) => gravar([['erros', { ...E.erros.get(id), ...dados, atualizado_em: agora() }]]);
export const criarErroManual = d => gravar([['erros', { id: 'manual-' + uuid(), questao_id: null, motivo: null, anotacao: null, regra: null, ...d, criado_em: agora(), excluido: false, atualizado_em: agora() }]]);
export const revisarManual = (id, acertou) => gravar([['revisoes', { id: uuid(), erro_id: id, tentativa_id: null, acertou, feita_em: agora() }]]);
export const salvarAjustes = dados => gravar([['ajustes', { id: 'geral', dados: { ...(E.ajustes.get('geral')?.dados || {}), ...dados }, atualizado_em: agora() }]]);
export const salvarDiscursiva = d => gravar([['discursivas', { id: uuid(), meio: 'digitado', texto: null, linhas: null, tempo_seg: 0, nota_conteudo: null, erros_lingua: null, checklist: {}, iniciada_em: agora(), encerrada_em: null, excluido: false, ...d, atualizado_em: agora() }]]).then(() => null);
export const novoId = uuid;

export const respostasDa = s => { const m = E.porSessao.get(s.id) || new Map(); return s.questoes.map(q => m.get(q) || null); };
export const sessaoDoBloco = id => [...E.sessoes.values()].filter(s => s.bloco_id === id).sort((a, b) => a.iniciada_em.localeCompare(b.iniciada_em))[0] || null;
export const feitasNoDia = dia => [...E.tentativas.values()].filter(t => diaDe(t.respondida_em) === dia);

// ---------- simulado: as respostas só viram tentativas na entrega ----------
export const guardarRascunho = (id, r) => Base.gravar('meta', r, 'rascunho:' + id);
export const lerRascunho = id => Base.ler('meta', 'rascunho:' + id);
export async function entregarSimulado(s, rascunho, mapa) {
  const pares = [], certezas = {}, fim = agora(), media = Math.round(rascunho.gasto / Math.max(1, s.questoes.length));
  for (const id of s.questoes) {
    const q = mapa.get(id); if (!q) continue;
    const resposta = rascunho.respostas[id] || null, correta = resposta === null ? null : resposta === q.gabarito;
    pares.push(['tentativas', { id: uuid(), sessao_id: s.id, questao_id: id, concurso: s.concurso, formato: q.formato, resposta, correta, chute: !!resposta && rascunho.certeza?.[id] === 3, tempo_seg: media, respondida_em: fim }]);
    if (q.formato === 'CE') { const nivel = resposta ? rascunho.certeza?.[id] || 1 : null, palpite = resposta ? null : rascunho.palpites?.[id] || null; if (nivel || palpite) certezas[id] = [nivel, palpite]; }
    if (correta !== true) pares.push(...paresDeErro(q, resposta === null ? 'Não sabia' : rascunho.certeza?.[id] === 3 ? 'Chutei' : null));
  }
  if (Object.keys(certezas).length) pares.push(await parDeCerteza(s, certezas));
  pares.push(['sessoes', { ...s, encerrada_em: fim, atualizado_em: fim }]);
  await gravar(pares, 'resposta');
  await Base.apagar('meta', 'rascunho:' + s.id);
}

// ---------- sincronização ----------
let relogio = null, rodando = null, deNovo = false;
export function agendarSync(ms = 1500) {
  if (!E.nuvem.configurada || !E.nuvem.email) return;
  clearTimeout(relogio);
  relogio = setTimeout(() => sincronizar(), ms);
  // Android e computador (Chrome/Edge): o navegador termina o envio mesmo com o app fechado
  navigator.serviceWorker?.ready.then(r => r.sync?.register('enviar-fila')).catch(() => {});
}
export function sincronizar() {
  if (!E.nuvem.configurada || !E.nuvem.email) return Promise.resolve();
  if (rodando) { deNovo = true; return rodando; }
  rodando = (async () => {
    E.nuvem.estado = 'enviando'; avisar('nuvem');
    try {
      await Nuvem.enviarFila();
      const m = await Nuvem.buscarNovidades();
      for (const [t, linhas] of Object.entries(m)) linhas.forEach(l => aplicar(t, l));
      E.nuvem.estado = 'ok'; E.nuvem.erro = null; E.nuvem.quando = agora();
      await Base.gravar('meta', E.nuvem.quando, 'sincronizado_em');
      await contarFila();
      if (Object.keys(m).length) avisar('remoto');
    } catch (e) {
      await contarFila();
      if (e instanceof Nuvem.SemRede) E.nuvem.estado = 'offline';
      else if (e instanceof Nuvem.SemLogin) { E.nuvem.estado = 'local'; E.nuvem.email = null; E.nuvem.erro = 'Entre de novo para sincronizar.'; }
      else { E.nuvem.estado = 'erro'; E.nuvem.erro = e.message; }
    } finally { rodando = null; avisar('nuvem'); }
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
  let n = 0; const pares = [];
  for (const t of Base.TABELAS) for (const l of d.tabelas[t] || []) {
    const local = E[t].get(l.id);
    if (local && (!l.atualizado_em || local.atualizado_em >= l.atualizado_em)) continue;
    pares.push([t, l]); n++;
  }
  if (pares.length) await gravar(pares, 'remoto');
  return n;
}
export async function apagarTudo() {
  for (const t of [...Base.TABELAS, 'fila', 'meta', 'banco', 'arquivos']) await Base.limpar(t);
}
