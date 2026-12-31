// O que estudar em cada dia: junta cronograma, banco de questões e histórico.
import { E, ajustes, HORAS_PADRAO, abrirSessao, sessaoDoBloco, respostasDa } from './estado.js';
import { C, Q, concurso } from './dados/conteudo.js';
import { ajustarQuantidade, sortear, minutosDo } from './regras/blocos.js';
import { filaDeRevisao } from './regras/revisao.js';
import { pesoDoTopico, contar } from './regras/pontuacao.js';
import { diaDe, somaDias } from './regras/datas.js';
import { aviso } from './ui.js';

export const hoje = () => diaDe();
export const provas = () => C.concursos.map(c => ({ id: c.id, data: c.data }));

export function blocosDe(dia) {
  const horas = ajustes().horas;
  return (C.cronograma.dias[dia] || []).map(b => ajustarQuantidade(b, dia, horas, HORAS_PADRAO)).filter(b => b.qtd !== 0);
}

export function situacaoDoBloco(b) {
  if (b.tipo === 'discursiva') {
    const d = [...E.discursivas.values()].filter(x => x.tema_id === b.tema && !x.excluido).at(-1);
    return { estado: !d ? 'novo' : d.encerrada_em ? 'pronto' : 'meio', texto: d };
  }
  const s = sessaoDoBloco(b.id);
  if (!s) return { estado: 'novo' };
  const r = respostasDa(s), dadas = r.filter(Boolean), c = contar(dadas);
  return { estado: s.encerrada_em || dadas.length === r.length ? 'pronto' : 'meio', sessao: s, feitas: dadas.length, total: r.length, ...c, parte: dadas.length / r.length };
}

export const minutosDoDia = dia => blocosDe(dia).reduce((s, b) => s + minutosDo(b), 0);

const emAberto = () => new Set([...E.sessoes.values()].filter(s => !s.encerrada_em && s.tipo !== 'revisao').flatMap(s => s.questoes));

/** Tópicos em que a pessoa mais perde pontos na prova: peso do tópico x taxa de erro (com poucas respostas, puxa para 50%). */
export function topicosFracos(id, formato, n = 6) {
  const c = concurso(id), feito = new Map();
  for (const t of E.primeira.values()) { const q = Q.mapa.get(t.questao_id); if (!q) continue; const x = feito.get(q.topico) || [0, 0]; x[0]++; if (t.correta) x[1]++; feito.set(q.topico, x); }
  const temQuestao = new Set(Q.lista.filter(q => q.formato === formato && q.situacao === 'ok' && !q.reservada).map(q => q.topico));
  return [...temQuestao].map(t => { const [f, ok] = feito.get(t) || [0, 0]; return { t, v: pesoDoTopico(c, t) * (1 - (ok + 1) / (f + 2)) }; }).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.t);
}

/** Abre (ou retoma) o bloco e devolve o endereço da tela. */
export async function comecarBloco(b) {
  if (b.tipo === 'discursiva') return '#/discursivas/' + b.tema;
  if (b.tipo === 'simulado') return '#/simulados/' + b.simulado;
  const ja = sessaoDoBloco(b.id);
  if (ja) return '#/sessao/' + ja.id;
  if (b.adaptativo) b = { ...b, concurso: b.adaptativo, topicos: topicosFracos(b.adaptativo, b.formato) };
  const ids = sortear(b, Q.lista, E.ultima, emAberto());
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
export const fila = (dia = hoje()) => filaDeRevisao([...E.erros.values()], E.revisoesPorErro, dia, { provas: provas(), inicioReta: C.cronograma.inicio_reta, peso: e => pesoDoErro(e, dia) });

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
  for (let d = somaDias(dia, -10); d < dia; d = somaDias(d, 1)) for (const b of blocosDe(d)) if (situacaoDoBloco(b).estado !== 'pronto') lista.push({ ...b, dia: d });
  return lista;
}

export const semanaDe = dia => C.cronograma.semanas.find(s => dia >= s.de && dia <= s.ate) || null;
export const nomeConcurso = id => concurso(id)?.nome || 'Comum às duas provas';
