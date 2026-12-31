// Notas e mínimos de cada banca. Tudo vem do arquivo do concurso, nada fixo aqui.
// Resposta: { correta: true | false | null }  (null = em branco)

export function contar(respostas) {
  let certos = 0, errados = 0, brancos = 0;
  for (const r of respostas) r.correta === null ? brancos++ : r.correta ? certos++ : errados++;
  const itens = respostas.length;
  return {
    itens, certos, errados, brancos,
    liquido: certos - errados,
    taxa: itens ? certos / itens : 0,             // em branco conta como não acertado
    taxaBranco: itens ? brancos / itens : 0,
  };
}

export const pontos = (c, regra) => c.certos * regra.certo + c.errados * regra.errado + c.brancos * regra.branco;

/** Resultado de uma prova ou simulado. Cada resposta traz a parte ('basicos', 'gerais'...). */
export function pontuar(concurso, respostas) {
  const partes = concurso.partes.map(p => {
    const c = contar(respostas.filter(r => r.parte === p.id));
    // simulado menor que a prova: o mínimo acompanha a proporção
    const minimo = p.minimo * (c.itens / p.itens);
    const nota = pontos(c, concurso.pontos);
    return { id: p.id, nome: p.nome, ...c, nota, minimo, passou: nota >= minimo };
  });
  const total = partes.reduce((s, p) => s + p.nota, 0);
  const itens = partes.reduce((s, p) => s + p.itens, 0);
  const cheio = concurso.partes.reduce((s, p) => s + p.itens, 0);
  const minimoTotal = (concurso.minimo_total || 0) * (itens / cheio);
  return { partes, total, itens, minimoTotal, passou: partes.every(p => p.passou) && total >= minimoTotal };
}

const combina = (topico, padroes) => padroes.some(p => p.endsWith('/*') ? topico.startsWith(p.slice(0, -1)) : p === topico);

/**
 * Projeção da nota com as primeiras tentativas de cada questão.
 * Grupo com menos de `minAmostra` respostas não entra: a parte é estimada pelos outros grupos.
 */
export function projetar(concurso, tentativas, minAmostra = 8) {
  const partes = concurso.partes.map(p => {
    let nota = 0, coberto = 0;
    const grupos = p.grupos.map(g => {
      const c = contar(tentativas.filter(t => t.formato === concurso.formato && combina(t.topico, g.topicos)));
      const ok = c.itens >= minAmostra;
      const porItem = c.itens ? pontos(c, concurso.pontos) / c.itens : 0;
      if (ok) { nota += porItem * g.itens; coberto += g.itens; }
      return { nome: g.nome, itens: g.itens, amostra: c.itens, taxa: c.taxa, taxaBranco: c.taxaBranco, porItem, ok };
    });
    const cobertura = coberto / p.itens;
    return { id: p.id, nome: p.nome, itens: p.itens, minimo: p.minimo, grupos, cobertura, nota: coberto ? nota / cobertura : null };
  });
  const completa = partes.every(p => p.nota !== null);
  const total = completa ? partes.reduce((s, p) => s + p.nota, 0) : null;
  return { partes, total, minimoTotal: concurso.minimo_total || null, cobertura: partes.reduce((s, p) => s + p.cobertura * p.itens, 0) / partes.reduce((s, p) => s + p.itens, 0) };
}

/** Parte da prova em que um tópico cai (a primeira que combinar). */
export function parteDoTopico(concurso, topico) {
  const p = concurso.partes.find(x => x.grupos.some(g => combina(topico, g.topicos)));
  return p ? p.id : null;
}

/**
 * Parte de cada questão de um simulado, na ordem em que foi feito.
 * Regulação cai nos básicos e nos específicos: nesse caso vale a posição, porque as partes vêm uma depois da outra.
 */
export function partesDaProva(concurso, questoes) {
  const podem = questoes.map(q => q?.parte ? [q.parte] : concurso.partes.filter(p => p.grupos.some(g => combina(q?.topico || '', g.topicos))).map(p => p.id));
  const fim = {}; podem.forEach((ps, i) => { if (ps.length === 1) fim[ps[0]] = i; });
  return podem.map((ps, i) => ps.length < 2 ? ps[0] ?? null : ps.find(p => i < (fim[p] ?? -1)) || ps.at(-1));
}

/** Peso do tópico na prova: itens do grupo dividido pelos tópicos do grupo. Serve para priorizar revisão. */
export function pesoDoTopico(concurso, topico) {
  let peso = 0;
  for (const p of concurso.partes) for (const g of p.grupos) if (combina(topico, g.topicos)) peso += g.itens / g.topicos.length;
  return peso;
}

/** Discursiva. ANPD: NC − 4 × erros ÷ linhas (edital, itens 9.7.4 e 9.7.5). BACEN: só a nota de conteúdo. */
export function notaDiscursiva(concurso, { nota_conteudo, erros_lingua, linhas }) {
  if (nota_conteudo == null) return null;
  const desconto = concurso.discursiva.desconto_por_erro && linhas ? concurso.discursiva.desconto_por_erro * (erros_lingua || 0) / linhas : 0;
  return Math.max(0, Math.round((nota_conteudo - desconto) * 100) / 100);
}
