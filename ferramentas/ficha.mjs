// Ficha em dois níveis. Lê ferramentas/explicacoes/<disciplina>.<assunto>.md no formato novo e devolve as partes que o app monta na tela (js/ficha.js).
// Nível 1 (sempre à vista): Ideia central, Pegadinhas por banca, Regra de bolso ou Fórmulas. Nível 2 (abre quando a pessoa pede): Entenda do zero, Comparativo rápido, Teste-se, Na lei.

export const ETIQUETAS = ['Regra', 'Exceção', 'Prazo', 'Pegadinha'];
export const LIMITES = { ideia: 28, pegadinha: 48, porBanca: 3, topo: 125 };   // ideia e topo em palavras; pegadinha em letras: é uma linha no iPhone

export const eFichaNova = t => /^### Ideia central\s*$/m.test(t);
/** Palavras como a pessoa lê: sem marcação. Uma fórmula conta como uma palavra. */
export const palavras = t => t.replace(/\$[^$]+\$/g, ' x ').replace(/^\|[\s:|-]+\|$/gm, ' ').replace(/[*_`|#>-]/g, ' ').split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length;

/** "### Nome" -> texto da seção. */
function secoes(t, marca) {
  const m = new Map(), partes = t.replace(/\r/g, '').split(new RegExp(`^${marca} `, 'm')).slice(1);
  for (const p of partes) { const i = p.indexOf('\n'); m.set(p.slice(0, i < 0 ? undefined : i).trim(), i < 0 ? '' : p.slice(i + 1).trim()); }
  return m;
}

export function partesDaFicha(t) {
  const s = secoes(t, '###'), bancas = secoes(s.get('Pegadinhas') || '', '####'), zero = secoes(s.get('Entenda do zero') || '', '####'), caixa = ['Regra de bolso', 'Fórmulas'].find(x => s.has(x));
  return {
    ideia: s.get('Ideia central') || '',
    pegadinhas: [...bancas].map(([banca, l]) => ({ banca, itens: l.split('\n').filter(x => /^- /.test(x)).map(x => x.slice(2).trim()) })),
    caixa: { titulo: caixa, texto: s.get(caixa) || '' },
    // "#### Quem é quem {papeis}": o código entre chaves é o trecho para onde a questão aponta
    zero: [...zero].map(([titulo, texto]) => { const [, nome, trecho] = titulo.match(/^(.+?)\s*\{([a-z-]+)\}$/) || [null, titulo, null]; return { trecho, titulo: nome, texto }; }),
    comparativo: s.get('Comparativo rápido') || null,
    teste: s.get('Teste-se') || null,
    // "- lgpd/art-3-i | Quando a lei vale"
    lei: (s.get('Na lei') || '').split('\n').map(x => x.match(/^- ([a-z0-9-]+)\/([a-z0-9-]+) \| (.+)$/)).filter(Boolean).map(([, doc, ancora, rotulo]) => ({ doc, ancora, rotulo })),
  };
}

/** Etiqueta no meio da frase aparece crua na tela: só vale no começo de um item ou parágrafo. */
const etiquetaSolta = new RegExp(`^(?!(?:- )?\\[(?:${ETIQUETAS.join('|')})\\] ).*\\[(?:${ETIQUETAS.join('|')})\\]|\\[(?:${ETIQUETAS.join('|')})\\].*\\[(?:${ETIQUETAS.join('|')})\\]`);
/** O que foge do formato. Devolve frases; vazio quer dizer que passou. */
export function conferirFicha(f) {
  const e = [], topo = [f.ideia, ...f.pegadinhas.flatMap(b => b.itens), f.caixa.texto].join('\n');
  if (!f.ideia) e.push('falta a Ideia central'); else if (palavras(f.ideia) > LIMITES.ideia) e.push(`Ideia central com ${palavras(f.ideia)} palavras (máximo ${LIMITES.ideia})`);
  if (!f.pegadinhas.length) e.push('faltam as pegadinhas');
  for (const b of f.pegadinhas) {
    if (!['Cebraspe', 'FGV'].includes(b.banca)) e.push(`banca desconhecida: ${b.banca}`);
    if (!b.itens.length || b.itens.length > LIMITES.porBanca) e.push(`${b.banca}: ${b.itens.length} pegadinhas (de 1 a ${LIMITES.porBanca})`);
    for (const i of b.itens) { const n = i.replace(/[*`$]/g, '').length; if (n > LIMITES.pegadinha) e.push(`${b.banca}: pegadinha com ${n} letras (máximo ${LIMITES.pegadinha}, para caber em uma linha): ${i}`); }
  }
  if (!f.caixa.texto) e.push('falta a caixa (### Regra de bolso ou ### Fórmulas)');
  if (palavras(topo) > LIMITES.topo) e.push(`o topo tem ${palavras(topo)} palavras (máximo ${LIMITES.topo}: uns 30 segundos)`);
  if (!f.zero.length) e.push('falta "Entenda do zero"'); else if (!/^Exemplo/.test(f.zero[0].titulo)) e.push('"Entenda do zero" começa pelo Exemplo');
  for (const z of f.zero) if (!z.trecho) e.push(`"${z.titulo}" está sem o código do trecho, entre chaves`);
  const codigos = f.zero.map(z => z.trecho); if (new Set(codigos).size !== codigos.length) e.push('código de trecho repetido');
  if (!f.teste) e.push('falta o Teste-se');
  for (const m of JSON.stringify(f).matchAll(/(?:^|- |\\n\\n|")\[([^\]\\"]{3,14})\] /g)) if (!ETIQUETAS.includes(m[1])) e.push(`etiqueta desconhecida: [${m[1]}]`);
  for (const l of [f.ideia, ...f.pegadinhas.flatMap(b => b.itens), f.caixa.texto, ...f.zero.map(z => z.texto), f.comparativo || '', f.teste || ''].join('\n').split('\n')) if (etiquetaSolta.test(l)) e.push(`etiqueta no meio da frase (só no começo do item ou parágrafo): ${l.slice(0, 80)}`);
  return e;
}
