// O que estudar em cada dia: junta cronograma, banco de questões e histórico.
import { E, ajustes, HORAS_PADRAO, abrirSessao, sessaoDoBloco, respostasDa, certezaDa } from './estado.js';
import { C, Q, concurso } from './dados/conteudo.js';
import { ajustarQuantidade, agruparApoio, embaralhar, sortear, minutosDo } from './regras/blocos.js';
import { filaDeRevisao, situacaoDoErro } from './regras/revisao.js';
import { reunirAssuntos } from './regras/assuntos.js';
import { calibrar } from './regras/risco.js';
import { combina, contar, itensDoTopico, notaDiscursiva, pesoDoTopico } from './regras/pontuacao.js';
import { chances, luzDaDiscursiva } from './regras/chance.js';
import { deDecorar, filaFragil, situacaoFragil } from './regras/frageis.js';
import { diaDe, segundaDe, somaDias } from './regras/datas.js';
import { aviso } from './ui.js';

export const hoje = () => diaDe();
export const provas = () => C.concursos.map(c => ({ id: c.id, data: c.data }));

// ---------- mini-simulado de sábado ----------
/** O desta semana: marcado para o sábado e aberto até a sexta seguinte. */
export const miniDe = dia => C.cronograma.minis.find(m => dia >= m.data && dia <= somaDias(m.data, 6)) || null;
function blocoDoMini(m) { const c = concurso(m.concurso); return { id: m.id, tipo: 'mini', mini: m, formato: c.formato, titulo: 'Mini-simulado ' + c.nome, detalhe: `${m.itens} ${c.formato === 'CE' ? 'itens' : 'questões'}, sem correção no meio`, minutos: m.minutos }; }
export const situacaoDoMini = m => situacaoDoBloco(blocoDoMini(m)).estado;
export async function comecarMini(m) {
  const ja = sessaoDoBloco(m.id); if (ja) return '#/sessao/' + ja.id;
  if (!Q.lista.length) { aviso('O banco de questões ainda não está neste aparelho. Veja em Ajustes.'); return null; }
  const c = concurso(m.concurso), { questoes } = montar(c, m.itens, m.id);
  if (questoes.length < m.itens) { aviso('As questões ainda estão chegando a este aparelho. Espere um pouco e tente de novo.', { tempo: 6000 }); return null; }   // a prova vale para os dois aparelhos: não pode nascer encolhida
  const s = await abrirSessao({ tipo: 'simulado', concurso: c.id, formato: c.formato, bloco_id: m.id, questoes });
  return '#/sessao/' + s.id;
}

export function blocosDe(dia) {
  const horas = ajustes().horas, mini = C.cronograma.minis.find(m => m.data === dia);
  return [...(mini ? [blocoDoMini(mini)] : []), ...(C.cronograma.dias[dia] || [])].map(b => ajustarQuantidade(b, dia, horas, HORAS_PADRAO)).filter(b => b.qtd !== 0);
}

export function situacaoDoBloco(b) {
  if (b.tipo === 'discursiva') {
    const d = [...E.discursivas.values()].filter(x => x.tema_id === b.tema && !x.excluido).at(-1);
    return { estado: !d ? 'novo' : d.encerrada_em ? 'pronto' : 'meio', texto: d };
  }
  const s = sessaoDoBloco(b.simulado || b.id);
  if (!s) return { estado: 'novo' };
  const r = respostasDa(s), dadas = r.filter(Boolean), c = contar(dadas);
  return { estado: s.encerrada_em || dadas.length === r.length ? 'pronto' : 'meio', sessao: s, feitas: dadas.length, total: r.length, ...c, parte: dadas.length / r.length };
}

export const minutosDoDia = dia => blocosDe(dia).reduce((s, b) => s + minutosDo(b), 0);

const emAberto = () => new Set([...E.sessoes.values()].filter(s => !s.encerrada_em && s.tipo !== 'revisao').flatMap(s => s.questoes));

/** Divide `total` na proporção do edital, sem sobrar nem faltar: arredonda para baixo e dá o resto a quem perdeu mais. */
export function repartir(grupos, total) {
  const cheio = grupos.reduce((s, g) => s + g.itens, 0), exato = grupos.map(g => g.itens * total / cheio), n = exato.map(x => Math.max(1, Math.floor(x)));
  const ordem = exato.map((x, i) => i).sort((a, b) => (exato[b] - n[b]) - (exato[a] - n[a]));
  for (let falta = total - n.reduce((a, b) => a + b, 0), i = 0; falta > 0; falta--, i++) n[ordem[i % ordem.length]]++;
  for (let sobra = n.reduce((a, b) => a + b, 0) - total; sobra > 0; sobra--) { const m = n.indexOf(Math.max(...n)); if (n[m] < 2) break; n[m]--; }
  return n;
}
/** Monta a prova na proporção do edital: cada grupo recebe a sua parte, com questões ainda não vistas. */
export function montar(conc, total, semente) {
  const alvos = repartir(conc.partes.flatMap(p => p.grupos), total), usadas = new Set(), saida = [];
  const base = Q.lista.filter(q => q.formato === conc.formato && q.situacao === 'ok' && !q.reservada), aberto = emAberto(), vista = q => E.ultima.has(q.id) || aberto.has(q.id);
  let falta = 0;
  for (const p of conc.partes) {
    const parte = [];
    for (const g of p.grupos) {
      const alvo = alvos.shift();
      const pode = embaralhar(base.filter(q => !usadas.has(q.id) && combina(q.topico, g.topicos)), semente + g.nome).sort((a, b) => vista(a) - vista(b));
      const pega = pode.slice(0, alvo); falta += alvo - pega.length; pega.forEach(q => usadas.add(q.id)); parte.push(...agruparApoio(pega));
    }
    saida.push(...parte);
  }
  return { questoes: saida.map(q => q.id), falta };
}

/** Tópicos em que a pessoa mais perde pontos na prova: peso do tópico x taxa de erro (com poucas respostas, puxa para 50%). */
export function topicosFracos(id, formato, n = 6) {
  const c = concurso(id), feito = new Map();
  for (const t of E.primeira.values()) { const q = Q.mapa.get(t.questao_id); if (!q) continue; const x = feito.get(q.topico) || [0, 0]; x[0]++; if (t.correta) x[1]++; feito.set(q.topico, x); }
  const temQuestao = new Set(Q.lista.filter(q => q.formato === formato && q.situacao === 'ok' && !q.reservada).map(q => q.topico));
  return [...temQuestao].map(t => { const [f, ok] = feito.get(t) || [0, 0]; return { t, v: pesoDoTopico(c, t) * (1 - (ok + 1) / (f + 2)) }; }).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.t);
}

// ---------- assuntos do dia ----------
/** Em cada assunto: respostas (a primeira de cada questão), quantas certas e quantos erros ainda estão abertos no caderno. */
function historicoPorAssunto() {
  const m = new Map(), de = t => m.get(t) || m.set(t, { n: 0, certas: 0, erros: 0 }).get(t), regra = { provas: provas(), inicioReta: C.cronograma.inicio_reta };
  for (const t of E.primeira.values()) { const topico = Q.mapa.get(t.questao_id)?.topico; if (!topico) continue; const x = de(topico); x.n++; if (t.correta) x.certas++; }
  for (const e of E.erros.values()) if (!e.excluido && e.topico && situacaoDoErro(e, E.revisoesPorErro.get(e.id) || [], regra).etapa) de(e.topico).erros++;
  return m;
}
/** "Seus pontos fracos" só sabe os assuntos na hora: antes de começar, mostra os que entrariam agora. */
const comAssuntos = b => b.adaptativo ? { ...b, concurso: b.adaptativo, topicos: topicosFracos(b.adaptativo, b.formato) } : b;
/** O que o bloco traria se começasse agora. */
const sorteado = b => sortear(b, Q.lista, E.ultima, emAberto());
/** O que o dia cobra, por assunto. Antes de começar, a conta vem do mesmo sorteio que o bloco vai usar. */
export function assuntosDoDia(dia = hoje()) {
  const deQuestoes = [], outros = [];
  for (const bloco of blocosDe(dia)) {
    if (bloco.tipo !== 'questoes') { outros.push(bloco); continue; }
    const s = sessaoDoBloco(bloco.id), b = s && bloco.adaptativo ? bloco : comAssuntos(bloco), r = s && respostasDa(s);
    const ids = s ? s.questoes : Q.lista.length ? sorteado(b) : [], questoes = ids.map((id, i) => ({ topico: Q.mapa.get(id)?.topico, feita: !!r?.[i] })).filter(q => q.topico);
    deQuestoes.push({ ...b, questoes: questoes.length || Q.lista.length ? questoes : null, comecou: !!s, naOrdem: !!b.adaptativo });   // null: o banco ainda não chegou a este aparelho
  }
  const { normais, mistos } = reunirAssuntos(deQuestoes, (b, t) => pesoDoTopico(concurso(b.formato === 'CE' ? 'anpd-2027' : 'bacen-2027'), t)), hist = historicoPorAssunto();
  const completo = x => ({ ...x, ...(hist.get(x.topico) || { n: 0, certas: 0, erros: 0 }) });
  return { normais: normais.map(completo), mistos: mistos.map(m => ({ ...m, principais: m.principais.map(completo), outros: m.outros.map(completo) })), outros };
}
/** Treino livre: até 15 questões da lista (ou qtd), primeiro as que a pessoa nunca viu, depois as que errou. Devolve o endereço da sessão. */
export async function treinar(qs, semNada = 'Ainda não há questões deste assunto no banco.', qtd = 0) {
  if (!qs.length) { aviso(semNada); return null; }
  const semente = String(Date.now()), novas = embaralhar(qs.filter(q => !E.ultima.has(q.id)), semente), vistas = embaralhar(qs.filter(q => E.ultima.has(q.id)), semente).sort((a, b) => (E.ultima.get(a.id).correta === true) - (E.ultima.get(b.id).correta === true));
  const base = (qtd ? [...novas, ...vistas] : novas.length ? novas : vistas).slice(0, qtd || 15), f = new Set(base.map(q => q.formato));
  const s = await abrirSessao({ tipo: 'livre', concurso: 'comum', formato: f.size > 1 ? 'misto' : [...f][0], questoes: agruparApoio(base).map(q => q.id) });
  return '#/sessao/' + s.id;
}
/** Questões de um assunto do dia: as do bloco, começando na primeira dele que falta. Acabou o bloco? Treino livre, no mesmo formato. */
export async function comecarAssunto(dia, topico) {
  if (!Q.lista.length) { aviso('O banco de questões ainda não está neste aparelho. Veja em Ajustes.'); return null; }
  const doTopico = id => Q.mapa.get(id)?.topico === topico, formatos = new Set();
  for (const b of blocosDe(dia)) {
    if (b.tipo !== 'questoes') continue;
    const ja = sessaoDoBloco(b.id), ids = ja ? ja.questoes : sorteado(comAssuntos(b)); if (!ids.some(doTopico)) continue;
    formatos.add(b.formato); if (ja && !ids.some((id, i) => doTopico(id) && !respostasDa(ja)[i])) continue;
    const url = await comecarBloco(b); if (!url) return null;
    const s = sessaoDoBloco(b.id), r = respostasDa(s), i = s.questoes.findIndex((id, k) => doTopico(id) && !r[k]); if (i >= 0) return `${url}/${i + 1}`;
  }
  const aberto = emAberto(), qs = Q.lista.filter(q => q.topico === topico && q.situacao === 'ok' && !q.reservada && (!aberto.has(q.id) || E.ultima.has(q.id))), doDia = qs.filter(q => formatos.has(q.formato));   // só fica de fora a que espera resposta em outra sessão
  return treinar(doDia.length ? doDia : qs, 'Não há outra questão deste assunto por enquanto.');
}
/** O que um simulado mais cobra: grupos do edital (ou disciplinas, no bloco comum) e quantas questões cada um tem, do maior para o menor. */
export function gruposDaProva(b) {
  const c = concurso(b.mini?.concurso || C.cronograma.simulados.find(s => s.id === b.simulado)?.concurso), grupos = c?.partes.flatMap(p => p.grupos); let lista;
  if (b.mini) { const n = repartir(grupos, b.mini.itens); lista = grupos.map((g, i) => ({ nome: g.nome, itens: n[i] })); }
  else { const m = new Map(); for (const q of Q.lista) if (q.reservada === b.simulado) { const nome = c ? grupos.find(g => combina(q.topico, g.topicos))?.nome : C.topicos.get(q.topico)?.disciplina.nome; if (nome) m.set(nome, (m.get(nome) || 0) + 1); } lista = [...m].map(([nome, itens]) => ({ nome, itens })); }
  return lista.sort((a, b) => b.itens - a.itens);
}

// ---------- semáforo ----------
const primeiras = () => [...E.primeira.values()].map(t => ({ ...t, topico: Q.mapa.get(t.questao_id)?.topico })).filter(t => t.topico);
const notasDe = c => [...E.discursivas.values()].filter(d => d.concurso === c.id && d.encerrada_em && !d.excluido && d.nota_conteudo != null).sort((a, b) => a.encerrada_em.localeCompare(b.encerrada_em)).map(d => notaDiscursiva(c, d));
/** Cada prova que ainda vem: nota estimada, chance de passar de cada mínimo e luz da discursiva. */
export const semaforo = (dia = hoje()) => { const ts = primeiras(); return C.concursos.filter(c => c.data >= dia).map(c => ({ c, ...chances(c, ts, dia), discursiva: luzDaDiscursiva(c.discursiva, notasDe(c)) })); };

// ---------- domingo: onde a semana custou pontos ----------
/** Os assuntos em que a pessoa mais perdeu na semana (segunda até o dia): parte sem acerto x peso na prova. Cada questão conta uma vez, e em branco também é ponto perdido. Um deslize só não diz muito: quem tem dois ou mais vem antes. */
export function perdasDaSemana(dia = hoje(), n = 3) {
  const seg = segundaDe(dia), vistas = new Map(), por = new Map(), todos = [...C.topicos.keys()], futuras = C.concursos.filter(c => c.data >= dia);
  for (const t of E.tentativas.values()) { const d = diaDe(t.respondida_em); if (d >= seg && d <= dia) vistas.set(t.questao_id, (vistas.get(t.questao_id) || false) || t.correta !== true); }
  for (const [id, perdeu] of vistas) { const topico = Q.mapa.get(id)?.topico; if (!topico) continue; const x = por.get(topico) || { n: 0, perdidas: 0 }; x.n++; if (perdeu) x.perdidas++; por.set(topico, x); }
  return [...por].filter(([, x]) => x.perdidas).map(([topico, x]) => { const [peso, c] = futuras.map(c => [itensDoTopico(c, topico, todos), c]).sort((a, b) => b[0] - a[0])[0] || [0, null]; return { topico, ...x, peso, concurso: c, valor: peso * (x.perdidas + 1) / (x.n + 2) }; })
    .filter(x => x.peso > 0).sort((a, b) => (b.perdidas > 1) - (a.perdidas > 1) || b.valor - a.valor || b.perdidas - a.perdidas).slice(0, n);
}
/** Treino rápido de um assunto: 10 questões, no formato da prova em que ele mais pesa. */
export function treinoRapido(topico, formato) { const qs = Q.lista.filter(q => q.topico === topico && q.situacao === 'ok' && !q.reservada), doFormato = qs.filter(q => q.formato === formato); return treinar(doFormato.length >= 5 ? doFormato : qs, undefined, 10); }

// ---------- acertos frágeis ----------
/** O que a pessoa acertou em dúvida ou no chute e já é hora de rever, até 5 minutos por dia. O que está aberto no caderno de erros segue só por lá. */
export function frageis(dia = hoje()) {
  const ja = sessaoDoBloco('frageis-' + dia); if (ja) { const r = respostasDa(ja), falta = ja.questoes.filter((id, i) => !r[i] && Q.mapa.has(id)).length; return { hoje: [], emAberto: falta, minutos: 0 }; }
  const quais = new Set([...E.ultima.values()].filter(t => t.correta === true && certezaDa(t)[0] >= 2).map(t => t.questao_id)); if (!quais.size) return { hoje: [], emAberto: 0, minutos: 0 };
  const por = new Map(); for (const t of E.tentativas.values()) if (quais.has(t.questao_id)) { const l = por.get(t.questao_id); l ? l.push(t) : por.set(t.questao_id, [t]); }
  const futuras = C.concursos.filter(c => c.data >= dia), regra = { provas: provas(), inicioReta: C.cronograma.inicio_reta }, todos = [...C.topicos.keys()], itens = [];
  for (const [id, ts] of por) {
    const q = Q.mapa.get(id), e = E.erros.get(id); if (!q || q.situacao !== 'ok' || e && !e.excluido && situacaoDoErro(e, E.revisoesPorErro.get(id) || [], regra).etapa) continue;
    const s = situacaoFragil(ts.sort((a, b) => a.respondida_em.localeCompare(b.respondida_em)).map(t => ({ correta: t.correta, nivel: certezaDa(t)[0], respondida_em: t.respondida_em }))), peso = Math.max(0, ...futuras.map(c => itensDoTopico(c, q.topico, todos)));
    if (s && peso) itens.push({ q, ...s, peso, decorar: deDecorar(q) });
  }
  return { ...filaFragil(itens, dia), emAberto: 0 };
}
/** Uma sessão por dia, a mesma nos dois aparelhos. Errou? A resposta entra no caderno de erros, como qualquer outra. */
export async function comecarFrageis(dia = hoje()) {
  const id = 'frageis-' + dia, ja = sessaoDoBloco(id); if (ja) return '#/sessao/' + ja.id;
  const qs = frageis(dia).hoje.map(x => x.q).sort((a, b) => b.formato.localeCompare(a.formato)); if (!qs.length) { aviso('Nenhum acerto para rever agora.'); return null; }
  const f = new Set(qs.map(q => q.formato)), s = await abrirSessao({ tipo: 'livre', concurso: 'comum', formato: f.size > 1 ? 'misto' : qs[0].formato, bloco_id: id, questoes: qs.map(q => q.id) });
  return '#/sessao/' + s.id;
}

/** Abre (ou retoma) o bloco e devolve o endereço da tela. */
export async function comecarBloco(b) {
  if (b.tipo === 'discursiva') return '#/discursivas/' + b.tema;
  if (b.tipo === 'simulado') return '#/simulados/' + b.simulado;
  if (b.tipo === 'mini') return comecarMini(b.mini);
  const ja = sessaoDoBloco(b.id);
  if (ja) return '#/sessao/' + ja.id;
  b = comAssuntos(b);
  const ids = sorteado(b);
  if (!Q.lista.length) { aviso('O banco de questões ainda não está neste aparelho. Veja em Ajustes.'); return null; }
  if (!ids.length) { aviso('Ainda não há questões destes tópicos no banco. Elas entram no próximo lote.'); return null; }
  const outras = ids.filter(id => Q.mapa.get(id).formato !== b.formato).length;
  if (ids.length < b.qtd) aviso(`O banco tem ${ids.length} das ${b.qtd} questões previstas para este bloco.`);
  else if (outras) aviso(`Faltam questões A–E novas deste assunto: ${outras === 1 ? '1 é' : outras + ' são'} de Certo ou Errado.`);
  const s = await abrirSessao({ tipo: 'bloco', concurso: b.concurso || 'comum', formato: outras ? 'misto' : b.formato, bloco_id: b.id, questoes: ids });
  return '#/sessao/' + s.id;
}

/** Peso do erro nas provas que ainda vão acontecer. Zero = o assunto não cai mais. */
export function pesoDoErro(e, dia = hoje()) {
  const futuras = C.concursos.filter(c => c.data >= dia);
  if (!futuras.length) return 1;
  if (!e.topico) return 1;
  return Math.max(...futuras.map(c => pesoDoTopico(c, e.topico)));
}
/** Certo ou Errado: a primeira resposta de cada questão, com a certeza e o palpite. É o que a calibragem da ANPD usa. */
export function calibragem() {
  const anpd = concurso('anpd-2027'), respostas = [];
  for (const t of E.primeira.values()) {
    const q = t.formato === 'CE' && Q.mapa.get(t.questao_id); if (!q) continue;
    const [nivel, p] = certezaDa(t); respostas.push({ disciplina: q.topico.split('/')[0], correta: t.correta, nivel, palpite: p === 'C' || p === 'E' ? p === q.gabarito : null });
  }
  return calibrar(respostas, anpd.grupos_de_risco);
}
/** Errou com certeza é conceito errado, não esquecimento: passa na frente na revisão. */
export function erroComCerteza(e) { const t = e.questao_id && E.ultima.get(e.questao_id); return !!t && t.correta === false && certezaDa(t)[0] === 1; }
export const fila = (dia = hoje()) => filaDeRevisao([...E.erros.values()], E.revisoesPorErro, dia, { provas: provas(), inicioReta: C.cronograma.inicio_reta, peso: e => pesoDoErro(e, dia) * (erroComCerteza(e) ? 1.5 : 1) });

export async function comecarRevisao() {
  const aberta = [...E.sessoes.values()].find(s => s.tipo === 'revisao' && !s.encerrada_em && diaDe(s.iniciada_em) === hoje());
  if (aberta && respostasDa(aberta).some(r => !r)) return '#/sessao/' + aberta.id;
  const itens = fila().hoje.filter(x => x.erro.questao_id && Q.mapa.has(x.erro.questao_id)).map(x => Q.mapa.get(x.erro.questao_id));
  if (!itens.length) { aviso('Nenhuma questão para revisar agora.'); return null; }
  // primeiro C/E, depois A–E: não troca de teclado a cada questão
  itens.sort((a, b) => b.formato.localeCompare(a.formato));
  const formatos = new Set(itens.map(q => q.formato));
  const s = await abrirSessao({ tipo: 'revisao', concurso: 'comum', formato: formatos.size > 1 ? 'misto' : itens[0].formato, questoes: itens.map(q => q.id) });
  return '#/sessao/' + s.id;
}

/** Blocos de dias anteriores que ficaram para trás (até 10 dias). */
export function atrasados(dia = hoje()) {
  const lista = [];
  for (let d = somaDias(dia, -10); d < dia; d = somaDias(d, 1)) for (const b of blocosDe(d)) if (b.tipo !== 'mini' && situacaoDoBloco(b).estado !== 'pronto') lista.push({ ...b, dia: d });
  return lista;
}

export const semanaDe = dia => C.cronograma.semanas.find(s => dia >= s.de && dia <= s.ate) || null;
export const nomeConcurso = id => concurso(id)?.nome || 'Comum às duas provas';
