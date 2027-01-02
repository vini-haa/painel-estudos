// Duas versões da mesma discursiva que não se conhecem: uma tela ficou aberta, e o texto mudou no outro aparelho ou na outra janela.
// Elas se juntam frase a frase. Cada registro leva, em checklist._v, o número da última gravação de cada tela que ele já inclui: é assim que se sabe quem viu o quê.

const branco = c => c === undefined || /\s/.test(c);
const ABREVIA = /(?:^|[\s(“"])(?:arts?|incs?|al|n|pp?|ex|cf|dra?|sra?|res|dec|obs)$/i;   // o ponto de "art. 5º" não encerra a frase

/** As frases e linhas do texto, cada uma com o espaço ou a quebra que vem depois. nova: começa em linha própria. */
function frases(t) {
  const l = []; let i = 0, nova = true;
  const corta = fim => { const s = t.slice(i, fim); if (s) l.push({ s, chave: s.trim().replace(/\s+/g, ' '), nova }); i = fim; nova = /\n\s*$/.test(s); };
  for (let k = 0; k < t.length; k++) {
    let f = k;
    if (t[k] !== '\n') {
      if (!'.!?…'.includes(t[k])) continue;
      while ('.!?…"”’\')]'.includes(t[f + 1] || ' ')) f++;
      if (!branco(t[f + 1]) || (t[k] === '.' && ABREVIA.test(t.slice(Math.max(0, k - 8), k)))) { k = f; continue; }
    }
    while (f + 1 < t.length && branco(t[f + 1])) f++;
    corta(f + 1); k = f;
  }
  corta(t.length); return l;
}
/** Junta as frases num texto só. Onde faltar separação, um espaço ou, se a frase vinha em linha própria, uma quebra de linha. */
const costurar = l => l.reduce((t, f) => !t ? f.s : branco(t.at(-1)) ? t + f.s.trimStart() : t + (branco(f.s[0]) ? '' : f.nova ? '\n' : ' ') + f.s, '');

/** Onde `novo` mudou em relação a `base`: de..ate (na base) virou `por`. */
function mudanca(base, novo) {
  const menor = Math.min(base.length, novo.length); let i = 0, j = 0;
  while (i < menor && base[i] === novo[i]) i++;
  while (j < menor - i && base[base.length - 1 - j] === novo[novo.length - 1 - j]) j++;
  return { de: i, ate: base.length - j, por: novo.slice(i, novo.length - j) };
}
const identicas = (f, g) => f.chave === g.chave ? 1 : 0;
const palavras = f => f.palavras ||= (f.s.match(/\S+\s*/g) || []).map(s => ({ s, chave: s.trim() }));
/** A mesma frase corrigida ou continuada: quanto da primeira ficou, de 0,5 a 1, em letras seguidas ou em palavras. Com menos que isso, é outra frase: 0. */
const parecidas = (f, g) => {
  if (g.dosDois) return 0;
  const m = mudanca(f.chave, g.chave), letras = 1 - (m.ate - m.de) / f.chave.length, partida = !branco(f.chave[m.de - 1]) && !branco(m.por[0]); if (letras >= .5) return partida ? letras * .9 : letras;   // "Trech" é mais "Trech e mais" do que "Trecho"
  const p = palavras(f), ficou = p.length > 2 && iguais(p, palavras(g)).length / p.length; return ficou >= .6 ? ficou : 0;
};
/** Emparelha as frases de duas listas, sem trocar a ordem, com a maior soma de pesos: pares [índice em a, índice em b]. */
function alinhar(a, b, peso) {
  const menor = Math.min(a.length, b.length), l = []; let c = 0, f = 0;
  while (c < menor && a[c].chave === b[c].chave) { l.push([c, c]); c++; }
  while (f < menor - c && a[a.length - 1 - f].chave === b[b.length - 1 - f].chave) f++;
  const n = a.length - c - f, m = b.length - c - f, L = m + 1, t = new Float64Array((n + 1) * L), casar = (i, j) => { const p = peso(a[c + i], b[c + j]); return p && p + t[(i + 1) * L + j + 1]; };
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * L + j] = Math.max(t[(i + 1) * L + j], t[i * L + j + 1], casar(i, j));
  for (let i = 0, j = 0; i < n && j < m;) { const p = casar(i, j); if (p && p === t[i * L + j]) l.push([c + i++, c + j++]); else if (t[(i + 1) * L + j] >= t[i * L + j + 1]) i++; else j++; }
  for (; f > 0; f--) l.push([a.length - f, b.length - f]);
  return l;
}
const maior = (f, g) => f.s.length > g.s.length ? f : g;
/** A mesma frase ou palavra nos dois: o espaço ou a quebra de linha depois dela vem de quem a mudou. */
const comEspaco = (o, f, g) => f.s === o.s ? g : g.s === o.s ? f : maior(f, g);
/** O que as duas listas têm entra uma vez; o que só uma tem entra inteiro, x antes. semBase: a última frase de um texto, sem ponto, que o outro continuou não se repete. */
function somar(x, y, semBase = false) {
  const continuada = (f, dela, l) => semBase && f === dela.at(-1) && !/[.!?…]["”’)]*$/.test(f.chave) && l.some(g => g.chave.length > f.chave.length && g.chave.startsWith(f.chave)), l = []; let i = 0, j = 0;
  for (const [a, b] of [...iguais(x, y), [x.length, y.length]]) {
    const dx = x.slice(i, a), dy = y.slice(j, b); l.push(...dx.filter(f => !continuada(f, x, dy)), ...dy.filter(f => !continuada(f, y, dx)));
    if (a < x.length) l.push(maior(x[a], y[b])); i = a + 1; j = b + 1;
  }
  return l;
}
const iguais = (a, b) => alinhar(a, b, identicas);
/** As frases de s que vieram das de o: as idênticas e, entre elas, as corrigidas. */
function correspondentes(o, s) {
  const l = []; let i = 0, j = 0;
  for (const [a, b] of [...iguais(o, s), [o.length, s.length]]) { for (const [p, q] of alinhar(o.slice(i, a), s.slice(j, b), parecidas)) l.push([i + p, j + q]); if (a < o.length) l.push([a, b]); i = a + 1; j = b + 1; }
  return l;
}
/** O que um lado fez com a base: o que ficou de cada frase (igual ou corrigida; sem nada, foi apagada) e as que entraram antes dela. Serve também para as palavras de uma frase, com pares = iguais. */
function feito(o, s, pares = correspondentes) {
  const fica = new Map(), entrou = new Map(); let i = 0, j = 0;
  for (const [a, b] of [...pares(o, s), [o.length, s.length]]) { if (b > j) entrou.set(i, s.slice(j, b)); if (a < o.length) fica.set(a, s[b]); i = a + 1; j = b + 1; }
  return { fica, entrou };
}
/** O que b traz além de a, no mesmo ponto. Começo igual com menos de cinco palavras é coincidência ("e a", "além disso"), e nada sai; daí em diante, é o mesmo trecho, que entra uma vez. */
const alem = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k].chave === b[k].chave) k++; return k === b.length || k === a.length || k >= 5 ? b.slice(k) : b; };
/**
 * Os dois mudaram a frase, e as mudanças se cruzam: palavra a palavra. Na última palavra, que um deles deixou incompleta, entra a continuação de cada um.
 * Os dois trocaram a mesma palavra em outro ponto: devolve null, porque duas frases inteiras se leem melhor do que palavras misturadas. Num texto que corre sem ponto, para não repetir tudo, ficam só as palavras dos dois, lado a lado.
 */
function porPalavras(o, x, y) {
  const w = palavras(o), n = w.length, a = feito(w, palavras(x), iguais), b = feito(w, palavras(y), iguais), l = [], resto = [];
  for (let g = 0; g <= n; g++) {
    const ea = a.entrou.get(g) || [], eb = b.entrou.get(g) || [], so = alem(ea, eb), nele = a.fica.has(g), nela = b.fica.has(g), fica = nele && nela, continua = g === n - 1 && [ea, eb].some(e => e[0]?.chave.startsWith(w[g].chave));
    if (ea.length && so.length && g < n && !nele && !nela && !continua && n <= 60) return null;
    if (nela && !nele) l.push(...so, ...ea);   // um trocou a palavra, e o outro escreveu antes dela
    else { l.push(...ea); (ea.length && g >= n - 1 && !fica ? resto : l).push(...so); }
    if (fica) l.push(comEspaco(w[g], a.fica.get(g), b.fica.get(g)));
  }
  return [{ ...x, s: costurar(l), palavras: null }, resto.length ? { s: costurar(resto) } : null];
}
/**
 * A mesma frase mudou dos dois lados (x, o mais antigo; y, o mais novo). Devolve [frase, resto]. Cada um mexeu em pontos diferentes: uma frase só, com todas as mudanças.
 * Os dois a continuaram: a do mais antigo e, no resto, o que o mais novo escreveu.
 */
function naMesmaFrase(f, x, y) {
  const o = f.s, a = mudanca(o, x.s), b = mudanca(o, y.s), antes = (p, q) => p.ate < q.de && /\s/.test(o.slice(p.ate, q.de)), troca = (p, q) => [{ ...x, s: o.slice(0, p.de) + p.por + o.slice(p.ate, q.de) + q.por + o.slice(q.ate), palavras: null }];
  if (antes(a, b)) return troca(a, b); if (antes(b, a)) return troca(b, a);   // em palavras diferentes: dois prazos corrigidos não podem virar um terceiro
  if (a.de === a.ate && b.de === b.ate && a.de === b.de) { if (a.por.startsWith(b.por)) return [x]; if (b.por.startsWith(a.por)) return [y]; }   // um já tem o que o outro escreveu
  return porPalavras(f, x, y) || [x, y];
}

/**
 * meu: o mais novo; outro: o mais antigo; base: a última versão que os dois conheciam.
 * Com ela, vale o que cada lado fez: o que um apagou sai, o que um escreveu entra, o que ninguém tocou fica. Sem ela não dá para saber o que foi apagado: fica tudo o que os dois têm.
 */
export function juntarTexto(meu, outro, base = null) {
  meu ||= ''; outro ||= ''; if (meu === outro) return meu;
  const limpa = l => { const t = costurar(l); return [meu, outro].some(s => s && branco(s.at(-1))) ? t : t.trimEnd(); };
  if (base === null) return !outro ? meu : !meu ? outro : limpa(somar(frases(outro), frases(meu), true));
  base ||= ''; if (meu === base) return outro; if (outro === base) return meu;
  const o = frases(base), fx = frases(outro), fy = frases(meu), tem = l => new Set(l.map(f => f.chave)), [na, nx, ny] = [tem(o), tem(fx), tem(fy)];
  for (const f of [...fx, ...fy]) f.dosDois = nx.has(f.chave) && ny.has(f.chave) && !na.has(f.chave);   // igual nos dois e fora da base: é acréscimo que os dois já conhecem, e não correção de outra frase
  const x = feito(o, fx), y = feito(o, fy), l = []; let resto = null;   // resto: o que o mais novo escreveu na frase anterior. Vem depois do que o mais antigo acrescentou, para o cursor de quem digita ficar no fim
  for (let g = 0; g <= o.length; g++) {
    const ex = x.entrou.get(g) || [], ey = y.entrou.get(g) || [], nosDois = resto && new Set(iguais(ex, ey).map(([, j]) => j));
    l.push(...(resto ? [...ex, resto, ...ey.filter((_, j) => !nosDois.has(j))] : somar(ex, ey))); resto = null;
    const a = x.fica.get(g), b = y.fica.get(g), mudou = f => !!f && f.chave !== o[g].chave;
    if (!a || !b) {   // um apagou: a frase só continua se o outro tinha escrito nela. Se ele só começou outra na frente, fica o que ele começou
      const f = a || b, n = f && mudou(f) && f.s.endsWith(o[g].s) ? f.s.length - o[g].s.length : 0; if (n) l.push({ ...f, s: f.s.slice(0, n), palavras: null }); else if (mudou(f)) l.push(f); continue;
    }
    if (a.chave === b.chave) l.push(comEspaco(o[g], a, b)); else if (!mudou(a)) l.push(b); else if (!mudou(b)) l.push(a);
    else { const [f, r] = naMesmaFrase(o[g], a, b); l.push(f); resto = r || null; }
  }
  return limpa(l);
}

const MARCA = '\u0001';
/** Onde fica, no texto já junto, o cursor que estava na posição c do meu: refaz a junção com uma marca no lugar dele. -1 se assim não der para saber. */
export function ondeFica(meu, c, outro, base, junto) { const r = juntarTexto(meu.slice(0, c) + MARCA + meu.slice(c), outro, base); return r.split(MARCA).join('') === junto ? r.indexOf(MARCA) : -1; }

const conta = (r, quem) => r?.checklist?._v?.[quem] || 0, contas = r => Object.entries(r?.checklist?._v || {});
/** `esta` já conhece tudo o que cada tela tinha gravado em `outra`? Só então pode tomar o lugar dela. */
export const sabeTudo = (esta, outra) => contas(outra).every(([quem, n]) => conta(esta, quem) >= n);
/** As duas têm a mesma conta? */
export const mesmaConta = (a, b) => sabeTudo(a, b) && sabeTudo(b, a);
/** As gravações que um texto inclui, com mais esta, a de número n da tela. */
export const proximaVersao = (r, quem, n) => ({ ...r?.checklist?._v, [quem]: n });
/** Das versões que a e b já incluem, a que sabe mais. */
export const melhorBase = (a, b, l) => l.filter(x => x && sabeTudo(a, x) && sabeTudo(b, x)).reduce((m, x) => m && soma(m) > soma(x) ? m : x, null);
const soma = r => contas(r).reduce((s, [, n]) => s + n, 0);
const somarContas = (a, b) => { const v = { ...a?.checklist?._v }; for (const [quem, n] of contas(b)) v[quem] = Math.max(v[quem] || 0, n); return v; };
const emOrdem = o => JSON.stringify(o, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
/** As duas dizem a mesma coisa? O servidor devolve as chaves em outra ordem e as horas com outro fuso escrito. */
export const mesmoConteudo = (a, b) => { const c = r => emOrdem([r.texto || '', r.nota_conteudo == null ? null : +r.nota_conteudo, r.erros_lingua ?? null, Date.parse(r.encerrada_em) || 0, r.linhas ?? null, { ...r.checklist, _v: 0 }]); return c(a) === c(b); };

const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null), hora = r => Date.parse(r.atualizado_em) || 0;
/**
 * Junta dois registros, em qualquer ordem: as duas telas chegam ao mesmo resultado. base: a última versão que os dois conheciam, quando existe.
 * Nos textos, juntarTexto. No resto, vale quem mudou; se os dois mudaram, o mais novo. Terminado em um lado continua terminado, com a nota.
 */
export function juntarVersoes(um, dois, base = null) {
  const [velha, nova] = hora(um) < hora(dois) || (hora(um) === hora(dois) && emOrdem(um) < emOrdem(dois)) ? [um, dois] : [dois, um];
  const g = r => r?.checklist?._guia, campo = (pega, vazio = null) => { const v = pega(velha) ?? vazio, n = pega(nova) ?? vazio; return igual(n, base ? pega(base) ?? vazio : vazio) ? v : n; };
  const texto = pega => juntarTexto(pega(nova), pega(velha), base && (pega(base) || ''));
  const itens = {}; for (const k of new Set([...Object.keys(velha.checklist || {}), ...Object.keys(nova.checklist || {})])) if (!k.startsWith('_')) itens[k] = campo(r => r?.checklist?.[k]);
  const guia = (g(velha) || g(nova)) && { ...g(velha), ...g(nova), roteiro: texto(r => g(r)?.roteiro || ''), paragrafo: texto(r => g(r)?.paragrafo || ''), etapa: campo(r => g(r)?.etapa, 1), cobre: campo(r => g(r)?.cobre, []), item: campo(r => g(r)?.item, 0) };
  return {
    ...nova, texto: texto(r => r?.texto || '') || null, tempo_seg: Math.max(velha.tempo_seg || 0, nova.tempo_seg || 0), checklist: { ...itens, ...(guia ? { _guia: guia } : {}), _v: somarContas(velha, nova) },
    ...Object.fromEntries(['encerrada_em', 'nota_conteudo', 'erros_lingua', 'linhas'].map(k => [k, campo(r => r?.[k])])),
  };
}
