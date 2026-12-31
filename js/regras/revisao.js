// Revisão dos erros: domingo seguinte e, depois do acerto, mais 7 dias.
// Nada disso é gravado: as datas saem do caderno (erros) e do histórico (revisões).
import { diaDe, somaDias, domingoSeguinte, diaSemana, diasEntre } from './datas.js';

export const LIMITES = { domingo: 50, dia: 25 };

// Nada vence na véspera nem no dia de prova: antecipa para 2 dias antes ou, se não der, passa para o dia seguinte à prova.
function foraDaProva(data, base, provas) {
  for (const p of provas) {
    if (data === p.data || data === somaDias(p.data, -1)) {
      const antes = somaDias(p.data, -2);
      return antes > base ? antes : somaDias(p.data, 1);
    }
  }
  return data;
}

/** @returns {{ etapa: 0|1|2, data: string|null, reincidencias: number }} etapa 0 = dominado */
export function situacaoDoErro(erro, revisoes, { provas = [], inicioReta = '9999-12-31' } = {}) {
  let etapa = 1, base = diaDe(erro.criado_em), reincidencias = 0;
  for (const r of [...revisoes].sort((a, b) => a.feita_em.localeCompare(b.feita_em))) {
    base = diaDe(r.feita_em);
    if (r.acertou) etapa++;
    else { etapa = 1; reincidencias++; }
  }
  if (etapa > 2) return { etapa: 0, data: null, reincidencias };
  const reta = base >= inicioReta;
  const data = reta ? somaDias(base, 2) : etapa === 1 ? domingoSeguinte(base) : somaDias(base, 7);
  return { etapa, data: foraDaProva(data, base, provas), reincidencias };
}

/**
 * Fila do dia. Domingo recebe até 50, os outros dias até 25. O que passar do limite fica para amanhã.
 * `peso(erro)` devolve 0 quando o assunto não cai mais em nenhuma prova futura: sai da fila.
 */
export function filaDeRevisao(erros, revisoesPorErro, hoje, { provas, inicioReta, peso = () => 1, limites = LIMITES } = {}) {
  const vencidas = [], futuras = [];
  let feitasHoje = 0;
  for (const e of erros) {
    if (e.excluido) continue;
    const revs = revisoesPorErro.get(e.id) || [];
    if (revs.some(r => diaDe(r.feita_em) === hoje)) feitasHoje++;
    const s = situacaoDoErro(e, revs, { provas, inicioReta });
    if (!s.etapa) continue;
    const p = peso(e); if (!p) continue;
    const item = { erro: e, ...s, atraso: diasEntre(s.data, hoje), prioridade: p * (1 + s.reincidencias / 2) };
    (s.data <= hoje ? vencidas : futuras).push(item);
  }
  vencidas.sort((a, b) => b.prioridade - a.prioridade || b.atraso - a.atraso || a.erro.id.localeCompare(b.erro.id));
  const limite = Math.max(0, (diaSemana(hoje) === 0 ? limites.domingo : limites.dia) - feitasHoje);
  return { hoje: vencidas.slice(0, limite), depois: vencidas.slice(limite), futuras: futuras.sort((a, b) => a.data.localeCompare(b.data)), feitasHoje };
}
