// Semáforo: a nota estimada e a chance de passar de cada mínimo do edital se a prova fosse hoje.
// A conta soma duas incertezas: o pouco que ainda se sabe da pessoa em cada grupo e a sorte da prova, que traz outros itens.
import { combina } from './pontuacao.js';
import { diaDe, diasEntre } from './datas.js';

const MEIA_VIDA = 42;      // resposta de seis semanas atrás vale metade da de hoje
const FORCA = 6;           // grupo com poucas respostas puxa para a média da parte, como se tivesse mais 6 respostas iguais a ela
export const AMOSTRA = 4;  // menos que isto: o grupo ainda não conta como medido
const COBERTURA = .6;      // com menos de 60% dos itens da parte medidos, não há cor

export const corDa = chance => chance === null ? 'cinza' : chance >= .9 ? 'verde' : chance >= .6 ? 'amarelo' : 'vermelho';

/** Área da curva normal até z (Abramowitz e Stegun, 7.1.26: erro menor que 0,0000002). */
export function normal(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + .3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x);
  return z < 0 ? (1 - erf) / 2 : (1 + erf) / 2;
}
const passa = (media, variancia, minimo) => normal((media - minimo + .5) / Math.sqrt(variancia));   // .5: a nota anda de um em um

/** tentativas: a primeira resposta de cada questão, com topico, formato, correta (null = em branco) e respondida_em. */
export function chances(concurso, tentativas, hoje) {
  const { certo, errado, branco } = concurso.pontos;
  const vale = tentativas.filter(t => t.formato === concurso.formato).map(t => ({ topico: t.topico, r: t.correta === null ? 'b' : t.correta ? 'c' : 'e', peso: .5 ** (Math.max(0, diasEntre(diaDe(t.respondida_em), hoje)) / MEIA_VIDA) }));
  const partes = concurso.partes.map(p => {
    const contados = p.grupos.map(g => { const l = vale.filter(t => combina(t.topico, g.topicos)), s = { c: 0, e: 0, b: 0 }; for (const t of l) s[t.r] += t.peso; return { g, s, n: l.length, certas: l.filter(t => t.r === 'c').length }; });
    const soma = k => contados.reduce((x, { s }) => x + s[k], 0), T = soma('c') + soma('e') + soma('b') + 2, base = { c: (soma('c') + 1) / T, e: (soma('e') + 1) / T, b: soma('b') / T };
    let nota = 0, variancia = 0;
    const grupos = contados.map(({ g, s, n, certas }) => {
      const a = { c: s.c + FORCA * base.c, e: s.e + FORCA * base.e, b: s.b + FORCA * base.b }, A = a.c + a.e + a.b;
      const media = (a.c * certo + a.e * errado + a.b * branco) / A, v = (a.c * certo ** 2 + a.e * errado ** 2 + a.b * branco ** 2) / A - media ** 2;
      nota += g.itens * media; variancia += g.itens * v * (g.itens + A) / (A + 1);   // soma de g.itens sorteios com a taxa ainda incerta
      return { nome: g.nome, itens: g.itens, amostra: n, taxa: n ? certas / n : null, porItem: media, ok: n >= AMOSTRA };
    });
    const cobertura = grupos.filter(g => g.ok).reduce((x, g) => x + g.itens, 0) / p.itens, chance = cobertura >= COBERTURA ? passa(nota, variancia, p.minimo) : null;
    const pior = grupos.filter(g => g.ok).map(g => ({ ...g, perda: g.itens * (nota / p.itens - g.porItem) })).sort((a, b) => b.perda - a.perda)[0];
    return { id: p.id, nome: p.nome, itens: p.itens, minimo: p.minimo, nota: vale.length ? nota : null, variancia, grupos, cobertura, chance, cor: corDa(chance), puxou: pior?.perda >= 1 ? pior : null };
  });
  const itens = partes.reduce((x, p) => x + p.itens, 0), medida = partes.every(p => p.chance !== null), nota = vale.length ? partes.reduce((x, p) => x + p.nota, 0) : null;
  const chance = concurso.minimo_total && medida ? passa(nota, partes.reduce((x, p) => x + p.variancia, 0), concurso.minimo_total) : null;
  return { partes, itens, nota, medida, cobertura: partes.reduce((x, p) => x + p.cobertura * p.itens, 0) / itens, total: concurso.minimo_total ? { nome: 'Total', itens, minimo: concurso.minimo_total, nota, chance, cor: corDa(chance) } : null };
}

/** Discursiva: a luz vem dos dois últimos textos avaliados pela própria pessoa. notas: da mais antiga para a mais nova. */
export function luzDaDiscursiva(discursiva, notas) {
  const ult = notas.slice(-2); if (ult.length < 2) return { cor: 'cinza', notas: ult, faltam: 2 - ult.length };
  const porTexto = discursiva.minimo_por_texto, folga = porTexto ? Math.min(...ult) / porTexto : (ult[0] + ult[1]) / discursiva.minimo_total;
  return { cor: folga >= 1.2 ? 'verde' : folga >= 1 ? 'amarelo' : 'vermelho', notas: ult, faltam: 0 };
}
