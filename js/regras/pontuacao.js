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

export const combina = (topico, padroes) => padroes.some(p => p.endsWith('/*') ? topico.startsWith(p.slice(0, -1)) : p === topico);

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

/** Itens que um tópico deve ter na prova: os do grupo, divididos por todos os tópicos que o grupo cobre. todos: ids de todos os tópicos. */
export const itensDoTopico = (concurso, topico, todos) => concurso.partes.flatMap(p => p.grupos).filter(g => combina(topico, g.topicos)).reduce((s, g) => s + g.itens / todos.filter(t => combina(t, g.topicos)).length, 0);

/** Discursiva. ANPD: NC − 4 × erros ÷ linhas (edital, itens 9.7.4 e 9.7.5). BACEN: só a nota de conteúdo. */
export function notaDiscursiva(concurso, { nota_conteudo, erros_lingua, linhas }) {
  if (nota_conteudo == null) return null;
  linhas = Math.min(linhas || 0, concurso.discursiva.linhas);   // o que passa do limite não é corrigido: também não conta como linha escrita
  const desconto = concurso.discursiva.desconto_por_erro && linhas ? concurso.discursiva.desconto_por_erro * (erros_lingua || 0) / linhas : 0;
  return Math.max(0, Math.round((nota_conteudo - desconto) * 100) / 100);
}
