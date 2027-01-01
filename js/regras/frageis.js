// Acertos frágeis: a pessoa acertou, mas em dúvida ou no chute. Sem volta, some da memória antes da prova e não aparece no caderno de erros.
// Nada é guardado à parte: a fila sai do histórico de respostas, e por isso é a mesma nos dois aparelhos.
import { diaDe, diasEntre, somaDias } from './datas.js';

const PRAZOS = [3, 7, 15];                 // dias até voltar: 1ª, 2ª e 3ª vez seguida que acerta sem certeza
const MINUTOS = { CE: 1, AE: 1.7 };        // rever uma questão já vista
export const LIMITE_MIN = 5;

/**
 * respostas: todas as da questão, da mais antiga para a mais nova: [{ correta, nivel, respondida_em }]. nivel: 1 certeza, 2 dúvida, 3 chute.
 * Devolve { data, vezes } enquanto o último acerto for frágil; null quando não for (errou, acertou com certeza ou nunca disse).
 */
export function situacaoFragil(respostas) {
  let vezes = 0; for (const r of respostas) vezes = r.correta === true && r.nivel >= 2 ? vezes + 1 : 0;
  return vezes ? { vezes, data: somaDias(diaDe(respostas.at(-1).respondida_em), PRAZOS[Math.min(vezes, PRAZOS.length) - 1]) } : null;
}

/** itens: [{ q, data, peso, decorar }]. peso: pontos do assunto na prova; decorar: prazo, artigo ou fórmula. Devolve os de hoje, até 5 minutos, e quantos sobram. */
export function filaFragil(itens, hoje, limite = LIMITE_MIN) {
  const valor = x => (x.peso || .1) * (x.decorar ? 2 : 1) * (1 + Math.min(14, diasEntre(x.data, hoje)) / 14);
  const vencidos = itens.filter(x => x.data <= hoje).sort((a, b) => valor(b) - valor(a) || a.q.id.localeCompare(b.q.id)), lista = []; let min = 0;
  for (const x of vencidos) { const m = MINUTOS[x.q.formato]; if (lista.length && min + m > limite + .1) continue; min += m; lista.push(x); }
  return { hoje: lista, minutos: Math.max(1, Math.round(min)), sobram: vencidos.length - lista.length, futuros: itens.length - vencidos.length };
}

const PRAZO = /\b(?:\d+|um|dois|três|cinco|dez|quinze|trinta|sessenta)\s*(?:\([^)]{1,20}\)\s*)?(?:dias?|meses|mês|anos?|horas)\b/i;
/** Prazo, artigo da LGPD ou do Regimento e fórmula: o que mais se perde sem repetir. */
export const deDecorar = q => (q.refs || []).some(r => ['lgpd', 'r36-2026'].includes(r.doc)) || PRAZO.test(q.comentario || '') || /^estatistica\/|^programacao\/r-/.test(q.topico);
