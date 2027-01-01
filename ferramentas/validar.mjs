// Validação automática dos textos do app: comentários das questões e explicações passo a passo. Sai com código 1 se achar erro.
//   node ferramentas/validar.mjs                       tudo
//   node ferramentas/validar.mjs comentarios           só as questões (precisa da pasta acervo/)
//   node ferramentas/validar.mjs explicacoes [assunto] só as explicações; com assunto (banco-dados/nosql), só ela
//   --rigor reprova também comentário sem leitura independente em dia; --json sai em JSON
// Regras: a) texto cortado; b) curto ou genérico; c) contradição com o gabarito; d) artigo ou link que não existe; e) forma das explicações.
// Montar o banco e montar as fichas já rodam isto e não gravam nada se houver erro. Falso alarme conferido vai em acervo/validacao/conferidos.json.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { conferirFicha, eFichaNova, ETIQUETAS, partesDaFicha } from './ficha.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), ler = p => readFileSync(join(RAIZ, p), 'utf8'), json = p => JSON.parse(ler(p)), ha = p => existsSync(join(RAIZ, p));
export const resumo = t => createHash('sha256').update(t).digest('hex').slice(0, 12);
/** O que a leitura independente viu. Mudou a questão ou o comentário, a leitura antiga não vale mais. */
export const marcaDaQuestao = q => resumo(JSON.stringify([q.enunciado, q.alternativas || null, q.comentario]));

// ---------- leis ----------
const NOMES = [ // como cada norma do app aparece nos textos
  ['lgpd', /\bLGPD\b|13\.?709/i], ['l12965', /Marco Civil|12\.?965/i], ['l15211', /ECA Digital|15\.?211/i], ['l8112', /8\.?112/], ['l8429', /8\.?429|Improbidade/i], ['l9784', /9\.?784/], ['l12527', /\bLAI\b|12\.?527|Acesso à Informação/i],
  ['l12846', /12\.?846|Lei Anticorrupção/i], ['l12813', /12\.?813/], ['l13848', /13\.?848/], ['l13874', /13\.?874|Liberdade Econômica/i], ['l9986', /9\.?986/], ['lindb', /\bLINDB\b|4\.?657/], ['d10411', /10\.?411/], ['d7724', /7\.?724/], ['d1171', /1\.?171|Código de Ética/i],
  ['d12880', /12\.?880/], ['d12975', /12\.?975/], ['d12976', /12\.?976/], ['r18-2024', /Resolução[^.;)]{0,40}\b18\b/i], ['r36-2026', /Regimento(?: Interno)? da (?:ANPD|Agência Nacional de Proteção)|Resolução[^.;)]{0,40}\b36\b/i]];
const OUTRA = /\bConstituição\b|\bCF(?:\/\d+)?\b|\bCRFB\b|\bADCT\b|\bC[óo]digo (?:Civil|Penal|de Processo|Tributário|de Defesa)|\bC(?:C|P|PC|PP|TN|DC|LT|TB)\b|\bECA\b(?! Digital)|\bLGT\b|\b(?:Lei|Decreto(?:-Lei)?|LC|Lei Complementar|Resolução|Portaria|Instrução Normativa|IN|MP|Medida Provisória|EC|Emenda|Súmula|Regimento|Regulamento)\b[^.;]{0,30}?\d/i;

export function carregarContexto() {
  const leis = new Map(readdirSync(join(RAIZ, 'conteudo/leis')).map(f => [f.slice(0, -5), new Set(json('conteudo/leis/' + f).itens.map(i => i.ancora))]));
  const tax = json('conteudo/taxonomia.json'), topicos = new Map(tax.disciplinas.flatMap(d => d.topicos.map(t => [`${d.id}/${t.id}`, { ...t, disciplina: d.id }])));
  const fichas = new Map(ha('conteudo/fichas') ? readdirSync(join(RAIZ, 'conteudo/fichas')).map(f => ['ficha-' + f.slice(0, -5), new Set(json('conteudo/fichas/' + f).itens.map(i => i.ancora))]) : []);
  return { leis, topicos, fichas, vereditos: ha('acervo/validacao/vereditos.json') ? json('acervo/validacao/vereditos.json') : {}, conferidos: ha('acervo/validacao/conferidos.json') ? json('acervo/validacao/conferidos.json') : {}, repetidos: new Map() };
}

const ROMANO = /^(?:X{0,3}(?:IX|IV|V?I{1,3}|V)|X{1,3}|X{0,3}L?X{0,3}(?:IX|IV|V?I{0,3}))(?![\p{L}\d])/u;
/** Lê o que vem depois do número do artigo: ", § 1º, II, c" -> [['par','1'],['inc','ii'],['ali','c']]. Devolve também onde parou. */
function lerPartes(t) {
  const partes = []; let k = 0;
  for (;;) {
    const r = t.slice(k), sep = r.match(/^\s*(?:,\s*(?:e\s+)?|e\s+|ou\s+)?/)[0], x = r.slice(sep.length); let m;
    if ((m = x.match(/^§§?\s*(\d{1,2}|único)\s*[ºo°]?(-[A-Z])?/))) partes.push(['par', m[1] === 'único' ? 'unico' : m[1] + (m[2] || '').toLowerCase()]);
    else if (partes.at(-1)?.[0] === 'par' && (m = x.match(/^(\d{1,2})\s*[º°](?=[\s,;.)]|$)/))) partes.push(['par', m[1]]);   // "§§ 3º e 4º"
    else if ((m = x.match(/^par[áa]grafo\s+único/))) partes.push(['par', 'unico']);
    else if ((m = x.match(/^caput\b/))) { /* o próprio artigo */ }
    else if ((m = x.match(/^(?:incisos?|al[íi]neas?)\s+/))) { k += sep.length + m[0].length; continue; }
    else if ((m = x.match(/^["“'‘]([a-z])["”'’]/)) || (m = x.match(/^([a-n])\)/)) || (partes.at(-1)?.[0] === 'inc' && sep.includes(',') && (m = x.match(/^([a-n])(?=[;,.)]|$)/)))) partes.push(['ali', m[1]]);
    else if (sep && x && (m = x.match(ROMANO)) && m[0]) partes.push(['inc', m[0].toLowerCase()]);
    else break;
    k += sep.length + m[0].length;
  }
  return { partes, fim: k };
}
/** Artigos citados no texto. docs: a norma dita na frase; sem isso, a última dita no texto e a do assunto. null: norma que não está no app. */
export function citacoes(texto, padrao = []) {
  const achadas = [], daqui = t => NOMES.filter(([, re]) => re.test(t)).map(([d]) => d), global = [...NOMES, [null, OUTRA]].map(([d, re]) => [d, new RegExp(re.source, [...new Set(re.flags + 'g')].join(''))]);
  /** Normas ditas no trecho, da mais próxima do fim para a mais distante: [['lgpd', 12], [null, 3]]; null é norma que não está no app. */
  const ditas = t => global.map(([d, re]) => [d, [...t.matchAll(re)].at(-1)?.index ?? -1]).filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1]);
  const ligada = t => /^\s*,?\s*(?:d[aeo]s?|\(|n[ao]s?)\s*/i.test(t);
  for (const m of texto.matchAll(/\b[Aa]rt(?:igo)?(s)?\.?\s*(\d{1,3})\s*[ºo°]?(-[A-Z])?(?![\d.,]*\d)/g)) {
    let { partes, fim } = lerPartes(texto.slice(m.index + m[0].length)), k = m.index + m[0].length + fim; const lista = [[m[2] + (m[3] || '').toLowerCase(), partes, texto.slice(m.index, k)]];
    if (m[1]) for (let x; (x = texto.slice(k).match(/^\s*(?:,|e|a|ou|,\s*e)\s+(\d{1,3})\s*[ºo°]?(-[A-Z])?(?=[\s,;.)]|$)/));) { k += x[0].length; const r = lerPartes(texto.slice(k)); lista.push([x[1] + (x[2] || '').toLowerCase(), r.partes, x[0].trim() + texto.slice(k, k + r.fim)]); k += r.fim; }
    const depois = texto.slice(k, k + 60).split(/[;)]|\.\s/)[0], antes = texto.slice(0, m.index).split(/(?<!\b(?:art|arts|n|inc|Lei n|Dec))[.!?]\s+/).at(-1);
    let docs;
    if (ligada(depois) && daqui(depois).length) docs = daqui(depois); else if (ligada(depois) && OUTRA.test(depois)) docs = null;
    else { const nomes = ditas(antes); if (nomes.length) docs = nomes[0][0] === null ? null : nomes.filter(x => x[0]).map(x => x[0]); }
    if (docs === undefined) { const [perto] = ditas(texto.slice(0, m.index)); docs = perto?.[0] === null ? null : [...new Set([...(perto ? [perto[0]] : []), ...padrao])]; }   // nada na frase: vale a última norma dita e a do assunto
    if (docs) for (const [art, ps, t] of lista) achadas.push({ texto: t.trim(), art, partes: ps, docs });
  }
  return achadas;
}
/** O primeiro pedaço da citação que não existe em nenhuma das normas, ou null se tudo existe. */
function falta({ art, partes }, docs, leis) {
  let pior = null;
  for (const d of docs) {
    const a = leis.get(d); if (!a) continue; const base = 'art-' + art; if (!a.has(base)) { pior ||= base; continue; }
    let par = '', inc = '', ruim = null;
    for (const [tipo, x] of partes) {
      if (tipo === 'par') { par = '-par-' + x; inc = ''; if (!a.has(base + par)) ruim ||= base + par; }
      else if (tipo === 'inc') { if (a.has(`${base}${par}-${x}`)) inc = '-' + x; else if (a.has(`${base}-${x}`)) { par = ''; inc = '-' + x; } else ruim ||= `${base}${par}-${x}`; }
      else if (![`${base}${par}${inc}-${x}`, `${base}${inc}-${x}`, `${base}${par}-${x}`, `${base}-${x}`].some(y => a.has(y))) ruim ||= `${base}${par}${inc}-${x}`;
    }
    if (!ruim) return null; pior = ruim;
  }
  return pior;
}

// ---------- regras de texto ----------
const semCodigo = t => t.replace(/```[\s\S]*?```/g, ' CODIGO ').replace(/`[^`\n]*`/g, ' CODIGO ').replace(/\$\$[^$]+\$\$/g, ' FORMULA ').replace(/(?<![RS])\$[^$\n]+\$/g, ' FORMULA ');
const LIGA = 'o|os|as|de|do|da|dos|das|que|e|ou|no|na|nos|nas|ao|à|aos|às|em|por|para|com|pelo|pela|pelos|pelas|torna|deixa|quando|entre|sobre|mas|pois|porque|nem|até|qual|cujo|cuja';
const CORTADA = new RegExp(String.raw`(?<=^|[\s(,])(?:${LIGA})\s*[.!?]+(?=\s|$)`, 'gu');
function cortado(t) {
  const e = [], s = semCodigo(t).trim(), semAspas = s.replace(/["“][^"”\n]{0,80}["”]/g, 'ASPAS');
  if (!t.trim()) return ['vazio'];
  if (!/[.!?)]$/.test(t.trim())) e.push(`termina sem pontuação: "…${t.trim().slice(-40)}"`);
  if (/(?:\.\.\.|…)["”')]?$/.test(t.trim())) e.push(`termina em reticências: "…${t.trim().slice(-40)}"`);
  for (const m of semAspas.matchAll(CORTADA)) e.push(`frase cortada: "…${semAspas.slice(Math.max(0, m.index - 45), m.index + m[0].length)}"`);
  const conta = (re, x = s) => (x.match(re) || []).length, semIntervalo = s.replace(/[([]\s*[-−]?[\w.,∞%$]*\s*[,;]\s*[-−+]?[\w.,∞%$ ]{1,18}[)\]]/g, 'INTERVALO');
  if (conta(/\(/g, semIntervalo) > conta(/\)/g, semIntervalo)) e.push('parêntese aberto e não fechado');
  if (conta(/“/g) !== conta(/”/g) || conta(/(?<!\d)"/g) % 2) e.push('aspas sem fechar');
  if (conta(/`/g, t) % 2) e.push('código (crase) sem fechar'); if (conta(/\*\*/g) % 2) e.push('negrito sem fechar'); if (conta(/(?<![RS\\])\$/g, t.replace(/`[^`\n]*`/g, '')) % 2) e.push('fórmula ($) sem fechar');
  return e;
}
const VAZIAS = new Set('para pela pelo pelas pelos como mais menos muito quando onde porque pois este esta esse essa isso isto aquele aquela seus suas dele dela deles delas entre sobre ainda também mesmo apenas somente item itens certo certa errado errada correto correta correta incorreto incorreta alternativa alternativas gabarito questão questões enunciado afirmativa afirmação assertiva resposta opção letra banca acordo conforme segundo está estão serem sendo deve devem pode podem lei texto'.split(' '));
const palavras = t => semCodigo(t).toLowerCase().match(/[\p{L}\d]{4,}/gu)?.filter(p => !VAZIAS.has(p)) || [];
const PRONTAS = /^(?:o |a )?(?:gabarito|resposta|item|quest[ãa]o|alternativa|afirma[çc][ãa]o|assertiva)?\s*(?:oficial|correta|certa)?\s*[:,-]?\s*(?:est[áa]|[ée]|foi)?\s*(?:certo|errado|correto|incorreto|correta|incorreta|certa|errada|[a-e]|autoexplicativ[oa]|conforme (?:a lei|o texto|o enunciado|a doutrina)|literalidade da lei|sem coment[áa]rios?|vide lei|ver a lei)?\s*[.!]?$/i;

// ---------- c) contradição ----------
const DIZ_CERTO = /\b(?:o )?item (?:est[áa] |[ée] |fica )?(?:certo|correto|verdadeiro)\b|\bo item (?:acerta|descreve corretamente|reproduz corretamente)\b/i;
const DIZ_ERRADO = /\b(?:o )?item (?:est[áa] |[ée] |fica )?(?:errado|incorreto|falso)\b|\btorna(?:m)? (?:o item|a afirma\w+) (?:errad|incorret|fals)[oa]\b|\bo item (?:erra|troca|inverte|confunde|exagera|generaliza)\b|\bo erro (?:do item|est[áa]|[ée]|consiste)\b/i;
const NUMERAIS = ['I', 'II', 'III', 'IV', 'V'];
/** "I e III, apenas." -> [I, III]; sequência "V – F – V" -> VFV; número -> valor. */
const conjunto = t => { const x = t.replace(/\b(?:apenas|somente|só|as|os|afirmativas?|itens?|assertivas?|est[ãa]o?|corret[ao]s?|e|o que se afirma em|é|em)\b/gi, ' ').replace(/[.,;]/g, ' ').trim(); return /^(?:(?:I{1,3}|IV|V)\s*)+$/.test(x) ? x.split(/\s+/).sort().join() : null; };
function contradiz(q, v) {
  const e = [], c = q.comentario, inverso = /\b(?:incorret[ao]|exceto|errad[ao]|fals[ao]|não (?:é|se|corresponde|constitui|está|faz))\b[^?.:]{0,60}[.:?]?\s*$/i.test(q.enunciado.trim());
  if (q.formato === 'CE') {
    if (q.gabarito === 'C' && DIZ_ERRADO.test(c)) e.push(`gabarito Certo, mas o comentário diz que está errado: "${c.match(DIZ_ERRADO)[0]}"`);
    if (q.gabarito === 'E' && DIZ_CERTO.test(c) && !DIZ_ERRADO.test(c)) e.push(`gabarito Errado, mas o comentário diz que está certo: "${c.match(DIZ_CERTO)[0]}"`);
  } else if (!inverso) {
    for (const m of c.matchAll(/\b(?:gabarito|resposta(?: certa| correta)?|(?:alternativa|op[çc][ãa]o|letra)(?: certa| correta))\s*(?:[ée]|:)?\s*(?:a |letra |alternativa )?\(?([A-E])\)?(?![\p{L}\d])/giu)) if (m[1] === m[1].toUpperCase() && m[1] !== q.gabarito) e.push(`gabarito ${q.gabarito}, mas o comentário aponta ${m[1]}: "${m[0]}"`);
    for (const m of c.matchAll(/(?:\b(?:a|em|alternativa|op[çc][ãa]o|letra)\s+|\()([A-E])\)?\s+(?:est[áa]|[ée])\s+(certa|correta|errada|incorreta|falsa)\b/gu)) { const boa = /^c/.test(m[2]); if (boa !== (m[1] === q.gabarito)) e.push(`gabarito ${q.gabarito}, mas o comentário diz "${m[0]}"`); }
    // I, II e III: o que o comentário chama de certo tem de ser o conjunto da alternativa do gabarito
    const alvo = conjunto(q.alternativas['ABCDE'.indexOf(q.gabarito)] || ''); if (alvo) {
      const s = {}; for (const m of semCodigo(c).matchAll(/\b(I{1,3}|IV|V)((?:\s*(?:,|e)\s*(?:I{1,3}|IV|V)\b)*)\s*(?::|\(|est[ãa]o?|[ée]|s[ãa]o)?\s*(cert[ao]s?|corret[ao]s?|verdadeir[ao]s?|errad[ao]s?|incorret[ao]s?|fals[ao]s?)\b/gu)) for (const n of [m[1], ...(m[2].match(/I{1,3}|IV|V/g) || [])]) s[n] = /^[cv]/.test(m[3]);
      const ditos = Object.keys(s), certos = ditos.filter(n => s[n]).sort().join(), nos = NUMERAIS.filter(n => new RegExp(`(?:^|\\n)\\s*(?:\\*\\*)?${n}\\b\\s*[.–-]`).test(q.enunciado)); if (nos.length > 1 && ditos.length === nos.length && certos !== alvo) e.push(`gabarito ${q.gabarito} (${alvo}), mas o comentário dá como certos: ${certos || 'nenhum'}`);
    }
  }
  if (v && v.marca === marcaDaQuestao(q) && v.leitura !== '?' && v.leitura !== q.gabarito) e.push(`gabarito ${q.gabarito}, mas quem leu só o comentário entendeu ${v.leitura}`);
  return e;
}

// ---------- d) links e artigos ----------
function referencias(texto, padrao, ctx) {
  const e = [];
  for (const m of texto.matchAll(/#\/ler\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/g)) { const doc = ctx.leis.get(m[1]) || ctx.fichas.get(m[1]); if (!doc) e.push(`link para texto que não existe: ${m[0]}`); else if (m[2] && !doc.has(m[2])) e.push(`link para trecho que não existe: ${m[0]}`); }
  for (const m of texto.matchAll(/(?<![/\w])([a-z0-9-]+)?#((?:art|cap|anexo)-[a-z0-9-]+)/g)) { const docs = m[1] ? [m[1]] : padrao; if (!docs.some(d => ctx.leis.get(d)?.has(m[2]))) e.push(`âncora que não existe: ${m[0]}`); }
  for (const c of citacoes(semCodigo(texto), padrao)) { const f = c.docs.length && falta(c, c.docs, ctx.leis); if (f) e.push(`"${c.texto}": ${f} não existe em ${c.docs.join(' nem em ')}`); }
  return e;
}

export function validarComentario(q, ctx) {
  const c = (q.comentario || '').trim(), v = ctx.vereditos[q.id], a = [], poe = (regra, l) => l.forEach(msg => a.push({ id: q.id, regra, msg }));
  poe('cortado', cortado(c)); if (v?.defeito && v.marca === marcaDaQuestao(q)) poe('cortado', ['quem leu achou frase cortada ou sem sentido']);
  if (c.length < 25) poe('curto', [`${c.length} caracteres`]);
  if (PRONTAS.test(c) || new Set(palavras(c)).size < 4 && !/CODIGO|FORMULA|\d/.test(semCodigo(c))) poe('generico', ['não explica nada: ' + JSON.stringify(c.slice(0, 80))]);
  const igual = ctx.repetidos.get(c.toLowerCase()); if (igual && igual.enunciado !== q.enunciado) poe('generico', [`mesmo comentário de ${igual.id}`]); else ctx.repetidos.set(c.toLowerCase(), q);
  // gabarito em dúvida ou superado: a questão não é sorteada, e o motivo tem de estar escrito
  if (q.situacao !== 'ok') { if (!q.duvida) poe('contradicao', ['fora do sorteio sem o motivo da dúvida']); }
  else { if (v?.leitura === '?' && v.marca === marcaDaQuestao(q)) poe('generico', ['quem leu só o comentário não conseguiu saber a resposta']); poe('contradicao', contradiz(q, v)); }
  const t = ctx.topicos.get(q.topico), padrao = [...new Set([...(q.refs || []).map(r => r.doc), t?.leitura?.doc].filter(d => ctx.leis.has(d)))];
  poe('referencia', [...(q.refs || []).filter(r => !(ctx.leis.get(r.doc) || ctx.fichas.get(r.doc))?.has(r.ancora)).map(r => `referência ${r.doc}#${r.ancora} não existe`), ...referencias(c, padrao, ctx)]);
  return a.filter(x => !ctx.conferidos[q.id]?.some(k => k.regra === x.regra && k.marca === marcaDaQuestao(q)));
}

// ---------- e) explicações passo a passo: ferramentas/explicacoes/<disciplina>.<assunto>.md ----------
const ENCHE = /(?<!\p{L})(?:é importante (?:ressaltar|destacar|notar|lembrar)|vale (?:ressaltar|destacar|lembrar|a pena)|cabe (?:ressaltar|destacar)|em suma|em resumo|dito isso|nesse sentido|vamos lá|mergulh\w+|desvend\w+|crucial|fundamental para o sucesso|no mundo (?:de hoje|atual))(?!\p{L})/iu;
export const chaves = (t, n = 12) => { const w = semCodigo(t).toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim().split(' '), l = []; for (let i = 0; i + n <= w.length; i++) l.push(w.slice(i, i + n).join(' ')); return l; };
/** Trechos de 12 palavras das questões do banco privado, para não irem parar no site. O que é texto de lei pode. */
export function trechosPrivados() {
  const l = questoes(); if (!l) return null; const leis = new Set(readdirSync(join(RAIZ, 'conteudo/leis')).flatMap(f => json('conteudo/leis/' + f).itens.flatMap(i => chaves(i.texto || ''))));
  const m = new Map(); for (const q of l) if (q.origem === 'prova') for (const t of [q.enunciado, ...(q.alternativas || [])]) for (const c of chaves(t)) if (!leis.has(c)) m.set(c, q.id); return m;
}
/** Separa a explicação do "Resumo para revisar", que só existe quando o assunto não tem ficha. */
export function partesDaExplicacao(t) { const [explica, resumo] = t.replace(/\r/g, '').split(/^### Resumo para revisar\s*$/m); return { explica: explica.trim(), resumo: resumo?.trim() || null }; }

/** Largura mínima estimada de uma tabela, em px: a palavra mais comprida de cada coluna manda. Calibrada com o navegador em tela de 360 px, em que cabem 298. */
export function larguraDaTabela(linhas) {
  const cel = l => l.trim().slice(1, -1).split(/(?<!\\)\|/).map(c => c.trim()), [cab, , ...corpo] = linhas, px = (c, fonte) => Math.max(0, ...c.replace(/\$[^$]*\$/g, m => 'x'.repeat(Math.min(12, Math.ceil(m.replace(/\\[a-z]+|[{}$\\^_ ]/g, '').length * .8)))).split(/\s+/).map(p => { const cod = /`/.test(p), n = p.replace(/[*`]/g, '').length; return cod ? n * 8.6 + 10 : n * fonte * (/\*\*/.test(p) ? 1.05 : 1); }));
  return Math.round(cel(cab).reduce((s, c, i) => s + Math.max(px(c, 6.9), ...corpo.map(l => px(cel(l)[i] || '', 8))) + 12, 0));
}

const ETIQUETA = new RegExp(`^(- )?\\[(?:${ETIQUETAS.join('|')})\\] `);   // "[Regra] texto" na ficha nova
/** O que vale para todo texto de leitura: frase inteira, parágrafo curto, tabela e código que cabem no celular, artigo que existe, nada copiado de prova. */
function regrasDeTexto(explica, resumo, t, ctx, poe, nova = false) {
  // cada parágrafo e item inteiro
  const semBlocos = (explica + '\n\n' + (resumo || '')).replace(/```[\s\S]*?```/g, '').split('\n');
  semBlocos.forEach((l, i) => {
    l = l.trim().replace(ETIQUETA, '$1'); if (!l || /^(###|\||\?>)/.test(l)) return; const item = /^- /.test(l), x = l.replace(/^- /, ''), so = /^\*\*[^*]+\*\*$|^`[^`]+`$/.test(x);   // rótulo sozinho na linha
    if (so) return; const seguinte = semBlocos.slice(i + 1).find(y => y.trim()) || ''; if (/:$/.test(x) && !item) { cortado(x.slice(0, -1) + '.').forEach(y => poe('cortado', y)); return; }
    cortado(/;$/.test(x) && item && /^- /.test(seguinte.trim()) ? x.slice(0, -1) + '.' : x).forEach(y => poe('cortado', y));
  });
  // "\\frac" gravado por um script sem cuidado vira um caractere invisível e "rac" na tela
  for (const m of (explica + (resumo || '')).matchAll(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g)) poe('forma', `caractere invisível no texto: "…${(explica + (resumo || '')).slice(Math.max(0, m.index - 25), m.index)}"`);
  // denso: parágrafo e frase longos cansam no celular; número solto não precisa de fórmula
  for (const l of semBlocos.map(l => l.trim()).filter(l => l && !/^(###|\||\?>)/.test(l))) { const x = semCodigo(l.replace(ETIQUETA, '$1').replace(/^- /, '')).trim(), np = x.split(/\s+/).length; if (np > 55) poe('denso', `parágrafo com ${np} palavras (máximo 55), divida: "${x.slice(0, 50)}…"`); for (const f of x.split(/(?<=[.!?])\s+/)) { const nf = f.split(/\s+/).length; if (nf > 30) poe('denso', `frase com ${nf} palavras (máximo 30): "${f.slice(0, 50)}…"`); } }
  const soltos = (explica + (resumo || '')).match(/(?<![RS])\$-?\d[\d{},.\\%\s]*\$/g) || []; if (soltos.length > 3) poe('denso', `${soltos.length} números soltos em fórmula (${soltos.slice(0, 3).join(', ')}…): escreva como texto comum e use $…$ só em conta com símbolo ou fração`);
  for (const l of semBlocos.filter(l => /^\|/.test(l.trim()) && !/^\|[\s:|-]+\|$/.test(l.trim()))) for (const c of l.trim().slice(1, -1).split(/(?<!\\)\|/)) { const x = c.trim(); if ((x.match(/\*\*/g) || []).length % 2 || (x.match(/`/g) || []).length % 2) poe('cortado', `célula com marcação sem fechar: ${x}`); if (new RegExp(`(?:^|\\s)(?:${LIGA})$`, 'u').test(x) && !/^(?:e|o|ou|que)$/i.test(x)) poe('cortado', `célula cortada: ${x}`); }
  // o que o app não mostra direito
  const fora = explica + '\n' + (resumo || ''), corpo = fora.replace(/```[\s\S]*?```/g, '\n');
  if ((nova ? /^#{1,2} |^#{5,} /m : /^#{1,2} |^#{4,} /m).test(corpo)) poe('forma', nova ? 'títulos só com ### e ####' : 'títulos só com ###'); if (/^\s*\d+[.)] /m.test(corpo)) poe('forma', 'lista numerada não é suportada: use "- " ou títulos "### 1. …"'); if (/<\/?[a-z][^>]*>/i.test(semCodigo(corpo))) poe('forma', 'sem HTML'); if (/!\[|\]\(https?:|https?:\/\//.test(corpo)) poe('forma', 'sem imagem nem link externo'); if (/\p{Extended_Pictographic}/u.test(corpo.replace(/[©®™]/g, ''))) poe('forma', 'sem emoji'); if (/^(?:---|\*\*\*)$/m.test(corpo)) poe('forma', 'sem linha divisória');
  if (/^####? .+\n(?!\n)/m.test(fora)) poe('forma', 'deixe uma linha em branco depois de cada título');
  for (const b of corpo.split(/\n{2,}/).map(b => b.split('\n').filter(l => /^\|/.test(l.trim()))).filter(b => b.length)) { const c = b.map(l => l.trim().split(/(?<!\\)\|/).length - 2); if (new Set(c).size > 1) poe('forma', `tabela com número diferente de colunas: ${b[0].slice(0, 60)}`); if (c[0] > 5) poe('forma', `tabela com ${c[0]} colunas não cabe no celular (máximo 5)`); if (!/^\|[\s:|-]+\|$/.test(b[1]?.trim() || '')) poe('forma', `tabela sem a linha de traços: ${b[0].slice(0, 60)}`); else { const px = larguraDaTabela(b); if (px > 298) poe('forma', `tabela larga demais para o celular (uns ${px} px, cabem 298): "${b[0].slice(0, 50)}". Use palavras mais curtas, menos colunas ou troque linhas por colunas`); } }
  for (const m of fora.matchAll(/```([a-z]*)\n([\s\S]*?)```/g)) { if (!['sql', 'python', 'r', ''].includes(m[1])) poe('forma', `linguagem de código não suportada: ${m[1]}`); const longa = m[2].split('\n').find(l => l.length > 31); if (longa) poe('forma', `linha de código com ${longa.length} caracteres (máximo 31, para caber no celular): ${longa.trim().slice(0, 50)}`); }
  const enche = corpo.match(ENCHE); if (enche) poe('estilo', `frase de enchimento: "${enche[0]}"`);
  if ((fora.match(/```/g) || []).length % 2) poe('cortado', 'bloco de código sem fechar');
  // leis e cópia de questão
  referencias(fora, t.leitura && ctx.leis.has(t.leitura.doc) ? [t.leitura.doc] : [], ctx).forEach(x => poe('referencia', x));
  if (ctx.privados) { const copia = chaves(fora).find(c => ctx.privados.has(c)); if (copia) poe('copia', `trecho igual ao da questão ${ctx.privados.get(copia)}: "${copia}"`); }
}
export function validarExplicacao(assunto, texto, ctx) {
  const a = [], poe = (regra, msg) => a.push({ id: assunto, regra, msg }), t = ctx.topicos.get(assunto); if (!t) return [{ id: assunto, regra: 'forma', msg: 'assunto não existe na taxonomia' }];
  const { explica, resumo } = partesDaExplicacao(texto), temFicha = ha(`ferramentas/fichas/${t.disciplina}.md`) && new RegExp(`^## ${t.id} \\|`, 'm').test(ler(`ferramentas/fichas/${t.disciplina}.md`));
  // seções
  const titulos = [...explica.matchAll(/^### (.+)$/gm)].map(m => m[1].trim()), tem = re => titulos.some(x => re.test(x)), secao = nome => explica.split(/^### /m).find(x => x.startsWith(nome))?.split('\n').slice(1).join('\n').trim() || '';
  if (titulos[0] !== 'A ideia') poe('forma', 'a primeira seção tem de ser "### A ideia"');
  if (!tem(/exemplo/i)) poe('forma', 'falta uma seção de exemplo ("### Um exemplo para acompanhar")');
  for (const n of ['O que a banca troca', 'Teste-se']) if (!titulos.includes(n)) poe('forma', `falta a seção "### ${n}"`);
  if (!temFicha && !resumo) poe('forma', 'este assunto não tem ficha: falta a seção final "### Resumo para revisar", com 4 a 8 itens'); if (temFicha && resumo) poe('forma', 'este assunto já tem ficha: tire o "### Resumo para revisar"');
  if (resumo && !(resumo.split('\n').filter(l => /^- /.test(l)).length >= 4)) poe('forma', 'o resumo precisa de 4 a 8 itens começados por "- "');
  const n = semCodigo(explica).split(/\s+/).length; if (n < 450) poe('curto', `${n} palavras: o mínimo é 450`); if (n > 1000) poe('forma', `${n} palavras: o máximo é 1000; corte o que cai pouco`);
  // pegadinhas e teste
  const banca = secao('O que a banca troca').split('\n').filter(l => /^\|/.test(l)); if (titulos.includes('O que a banca troca')) { if (!/^\| É errado dizer que… \| Na verdade \|$/.test(banca[0] || '')) poe('forma', 'a tabela das pegadinhas começa com "| É errado dizer que… | Na verdade |"'); if (banca.length < 6) poe('forma', `${Math.max(0, banca.length - 2)} pegadinhas: o mínimo é 4`); }
  const teste = secao('Teste-se').split('\n').filter(l => l.startsWith('?>')); if (titulos.includes('Teste-se') && teste.length < 3) poe('forma', `${teste.length} perguntas no Teste-se: o mínimo é 3`);
  for (const l of teste) { const m = l.match(/^\?> (.+) :: (.+)$/); if (!m) { poe('forma', `pergunta fora do formato "?> pergunta :: resposta": ${l.slice(0, 60)}`); continue; } if (!/\?["”]?$/.test(m[1].trim())) poe('cortado', `a pergunta não termina em "?": ${m[1].slice(-50)}`); if (m[2].length < 25) poe('generico', `resposta curta demais: ${m[2]}`); cortado(m[2]).forEach(x => poe('cortado', `resposta do Teste-se: ${x}`)); }
  regrasDeTexto(explica, resumo, t, ctx, poe);
  return a;
}
/** Ficha em dois níveis (ferramentas/guia-ficha.md): limites do topo, partes obrigatórias e as regras de todo texto. */
export function validarFicha(assunto, texto, ctx) {
  const a = [], poe = (regra, msg) => a.push({ id: assunto, regra, msg }), t = ctx.topicos.get(assunto); if (!t) return [{ id: assunto, regra: 'forma', msg: 'assunto não existe na taxonomia' }];
  const { explica, resumo } = partesDaExplicacao(texto), f = partesDaFicha(texto), temFicha = ha(`ferramentas/fichas/${t.disciplina}.md`) && new RegExp(`^## ${t.id} \\|`, 'm').test(ler(`ferramentas/fichas/${t.disciplina}.md`));
  conferirFicha(f).forEach(e => poe('forma', e));
  if (!temFicha && !resumo) poe('forma', 'este assunto não tem resumo em ferramentas/fichas: falta a seção final "### Resumo para revisar", com 4 a 8 itens'); if (temFicha && resumo) poe('forma', 'este assunto já tem resumo em ferramentas/fichas: tire o "### Resumo para revisar"');
  for (const l of f.lei) if (!ctx.leis.get(l.doc)?.has(l.ancora)) poe('referencia', `Na lei: ${l.doc}/${l.ancora} não existe`);
  for (const l of (f.teste || '').split('\n').filter(l => l.startsWith('?>'))) { const m = l.match(/^\?> (.+) :: (.+)$/); if (!m) { poe('forma', `pergunta fora do formato "?> pergunta :: resposta": ${l.slice(0, 60)}`); continue; } if (!/\?["”]?$/.test(m[1].trim())) poe('cortado', `a pergunta não termina em "?": ${m[1].slice(-50)}`); if (m[2].length < 25) poe('generico', `resposta curta demais: ${m[2]}`); cortado(m[2]).forEach(x => poe('cortado', `resposta do Teste-se: ${x}`)); }
  regrasDeTexto(explica.replace(/^### Na lei\s*$[\s\S]*/m, '').trim(), resumo, t, ctx, poe, true);
  return a;
}
/** Confere a explicação no formato em que ela está. */
export const validarLeitura = (assunto, texto, ctx) => (eFichaNova(texto) ? validarFicha : validarExplicacao)(assunto, texto, ctx);
export function explicacoes() { const P = 'ferramentas/explicacoes'; return ha(P) ? readdirSync(join(RAIZ, P)).filter(f => f.endsWith('.md')).map(f => { const [d, t] = f.slice(0, -3).split('.'); return { assunto: `${d}/${t}`, arquivo: `${P}/${f}`, texto: ler(`${P}/${f}`) }; }) : []; }

function questoes() {
  const P = 'acervo/banco', l = []; if (!ha(P)) return null;
  for (const d of readdirSync(join(RAIZ, P), { withFileTypes: true })) if (d.isDirectory()) for (const f of readdirSync(join(RAIZ, P, d.name))) l.push(...json(`${P}/${d.name}/${f}`).questoes);
  return l;
}
export { questoes, cortado, contradiz, palavras, semCodigo, referencias };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [oque, ...assuntos] = process.argv.slice(2).filter(a => !a.startsWith('--')), opcao = o => process.argv.includes('--' + o), ctx = carregarContexto(), erros = [], avisos = [];
  if (!oque || oque === 'comentarios') {
    const l = questoes(); if (!l) console.log('Sem a pasta acervo/: comentários não conferidos.');
    else { for (const q of l) erros.push(...validarComentario(q, ctx)); const sem = l.filter(q => ctx.vereditos[q.id]?.marca !== marcaDaQuestao(q)); if (sem.length) (opcao('rigor') ? erros : avisos).push({ id: '-', regra: 'leitura', msg: `${sem.length} comentários sem leitura independente (ferramentas/leitura-independente.mjs)` }); console.log(`${l.length} comentários conferidos`); }
  }
  if (!oque || oque === 'explicacoes') {
    const l = explicacoes().filter(x => !assuntos.length || assuntos.includes(x.assunto)); ctx.privados = trechosPrivados();
    for (const a of assuntos) if (!l.some(x => x.assunto === a)) erros.push({ id: a, regra: 'forma', msg: `não há ferramentas/explicacoes/${a.replace('/', '.')}.md` });
    for (const x of l) erros.push(...validarLeitura(x.assunto, x.texto, ctx)); const novas = l.filter(x => eFichaNova(x.texto)).length; console.log(`${l.length} explicações conferidas${novas ? `, ${novas} na ficha de dois níveis` : ''}`);
  }
  if (opcao('json')) console.log(JSON.stringify({ erros, avisos })); else { const por = {}; for (const e of erros) (por[e.regra] ||= []).push(e); for (const [r, l] of Object.entries(por)) { console.log(`\n${r}: ${l.length}`); for (const e of l) console.log(`  ${e.id}: ${e.msg}`); } for (const a of avisos) console.log(`aviso: ${a.msg}`); }
  console.log(erros.length ? `\n${erros.length} erro(s)` : '\nsem erros'); process.exit(erros.length ? 1 : 0);
}
