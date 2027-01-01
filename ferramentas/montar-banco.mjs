// Monta o banco de questões: provas inteiras (acervo/bruto) + itens avulsos (acervo/avulsos) + inéditas (acervo/ineditas) -> acervo/banco/<disciplina>/<banca>.json
// Também gera acervo/banco/indice.json e um lote único para importar pelo app.
// Uso: node ferramentas/montar-banco.mjs            (falha se houver erro)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carregar } from './conferir-bruto.mjs';
import { carregarLote, lotes, refsDe } from './conferir-avulsas.mjs';
import { carregarContexto, marcaDaQuestao, validarComentario } from './validar.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = p => JSON.parse(readFileSync(join(RAIZ, p), 'utf8'));
const taxonomia = json('conteudo/taxonomia.json'), provas = json('ferramentas/provas.json');
const topicos = new Map(taxonomia.disciplinas.flatMap(d => d.topicos.map(t => [`${d.id}/${t.id}`, { ...t, disciplina: d.id }])));

// âncoras que existem de verdade nas leis e nas fichas
const ancoras = new Map();
for (const f of readdirSync(join(RAIZ, 'conteudo/leis'))) ancoras.set(f.replace('.json', ''), new Set(json('conteudo/leis/' + f).itens.filter(i => !i.citado || !/-v\d/.test(i.ancora)).map(i => i.ancora)));
for (const f of existsSync(join(RAIZ, 'conteudo/fichas')) ? readdirSync(join(RAIZ, 'conteudo/fichas')) : []) ancoras.set('ficha-' + f.replace('.json', ''), new Set(json('conteudo/fichas/' + f).itens.map(i => i.ancora)));

const erros = [], avisos = [];
// correções feitas à mão depois da conferência: { id: { comentario?, situacao?, duvida?, apoio?, comando?, topico?, refs?, fora? } }
const ajustes = existsSync(join(RAIZ, "acervo/bruto/ajustes.json")) ? json("acervo/bruto/ajustes.json") : {};
function acertarRefs(q) {
  const boas = [];
  for (const r of q.refs || []) {
    const doc = ancoras.get(r.doc);
    if (!doc) { avisos.push(`${q.id}: norma "${r.doc}" não está no app; referência retirada`); continue; }
    let a = r.ancora;
    while (a && !doc.has(a)) a = a.includes('-') ? a.slice(0, a.lastIndexOf('-')) : '';
    if (!a || a === 'art') { avisos.push(`${q.id}: ${r.doc} ${r.ancora} não existe; referência retirada`); continue; }
    if (a !== r.ancora) avisos.push(`${q.id}: ${r.doc} ${r.ancora} -> ${a}`);
    if (!boas.some(b => b.doc === r.doc && b.ancora === a)) boas.push({ doc: r.doc, ancora: a });
  }
  return boas;
}
function leituraPadrao(q) {
  const t = topicos.get(q.topico); if (!t) return erros.push(`${q.id}: tópico ${q.topico} não existe`);
  const l = t.leitura || { doc: 'ficha-' + t.disciplina, ancora: t.id };
  if (!q.refs.length && !ancoras.get(l.doc)?.has(l.ancora)) erros.push(`${q.id}: sem leitura (${l.doc}#${l.ancora} não existe)`);
}

// o app já mostra o gabarito: tira o "Item certo." do fim, mas só quando é uma frase inteira ("… é o que torna o item errado" fica); aspas no padrão daqui
const arrumar = t => t.replace(/«\s*/g, "“").replace(/\s*»/g, "”").replace(/(?<=[.!?”")])\s+(?:por isso,? |logo,? |portanto,? )?(?:o )?item (?:está |é )?(?:certo|errado)\.?\s*$/i, "")
  .replace(/\s*[;,]\s*(?:por isso,? |logo,? |portanto,? |então,? )?o item (?:está|é) (?:certo|errado)\.?\s*$/i, ".");

const saida = new Map(); // 'disciplina/arquivo' -> { apoios, questoes }
const por = { banca: {}, disciplina: {}, formato: {}, fora: {}, situacao: {} };
const soma = (o, k) => { o[k] = (o[k] || 0) + 1; };
function guardar(arquivo, q, apoio) {
  if (!q.reservada) { delete q.reservada; delete q.parte; delete q.ordem; }
  q.comentario = arrumar(q.comentario);
  leituraPadrao(q);
  const d = q.topico.split('/')[0], chave = `${d}/${arquivo}`;
  if (!saida.has(chave)) saida.set(chave, { apoios: {}, questoes: [] });
  const s = saida.get(chave);
  if (s.questoes.some(x => x.id === q.id)) erros.push(`${q.id}: id repetido`);
  if (q.apoio) s.apoios[q.apoio] = apoio;
  s.questoes.push(q); soma(por.banca, arquivo); soma(por.disciplina, d); soma(por.formato, q.formato); soma(por.situacao, q.situacao);
}

for (const p of provas.provas) {
  const { partes, apoios, questoes } = carregar(p.id);
  if (!partes.length) { avisos.push(`${p.id}: ainda não convertida`); continue; }
  const gab = json(`acervo/bruto/${p.id}.gabarito.json`);
  for (const b of questoes) {
    if (b.util === false || ajustes[`${p.id}-${String(b.n).padStart(3, "0")}`]?.fora) { soma(por.fora, p.id); continue; }
    const q = {
      id: `${p.id}-${String(b.n).padStart(3, '0')}`, formato: p.banca === 'cebraspe' ? 'CE' : 'AE', banca: p.banca, origem: 'prova',
      prova: { orgao: p.orgao, ano: p.ano, cargo: p.cargo, numero: b.n },
      topico: b.topico, apoio: b.apoio ? `${p.id}-${b.apoio}` : null, comando: b.comando || null, enunciado: b.enunciado, alternativas: b.alternativas || null,
      gabarito: gab[b.n], comentario: b.comentario, refs: [], nivel: b.nivel,
      situacao: b.conferir ? 'conferir' : b.situacao, ...(b.conferir ? { duvida: b.conferir } : {}), ...(p.reservada ? { reservada: p.reservada, parte: p.parte, ordem: b.n } : {}),
    };
    if (ajustes[q.id]) { Object.assign(q, ajustes[q.id]); if (q.situacao === "ok") delete q.duvida; }
    q.refs = acertarRefs({ refs: refsDe(ajustes[q.id]?.refs ?? b.refs), id: q.id });
    guardar(p.banca, q, apoios[b.apoio]);
  }
}
// questões avulsas (C/E da Cebraspe, A–E da FGV): entrada (texto e gabarito oficiais) + saída (tópico e comentário)
const comandos = existsSync(join(RAIZ, "acervo/avulsos/comandos.json")) ? json("acervo/avulsos/comandos.json") : {};
for (const lote of lotes()) {
  const { entrada, saida: feitos } = carregarLote(lote);
  for (const s of feitos) {
    const e = entrada[s.i - 1], a = ajustes[e.id] || {};
    if (s.fora || a.fora) { soma(por.fora, "avulsas"); continue; }
    const texto = a.apoio !== undefined ? a.apoio : s.apoio || null, apoio = texto ? "av-" + createHash("sha256").update(texto).digest("hex").slice(0, 10) : null;
    const q = {
      id: e.id, formato: e.alternativas ? "AE" : "CE", banca: e.banca || "cebraspe", origem: "prova", prova: { orgao: e.orgao, ano: e.ano, cargo: e.cargo, numero: e.numero },
      topico: s.topico, comando: comandos[e.id] || s.comando || e.comando || null, enunciado: s.enunciado || e.enunciado, alternativas: s.alternativas || e.alternativas || null,
      gabarito: e.gabarito, comentario: s.comentario, nivel: s.nivel, situacao: s.situacao === "desatualizada" ? "desatualizada" : s.conferir ? "conferir" : "ok", ...(s.conferir ? { duvida: s.conferir } : {}),
      ...a, apoio, refs: [],
    };
    if (q.situacao === "ok") delete q.duvida;
    q.refs = acertarRefs({ refs: refsDe(a.refs ?? s.refs), id: q.id });
    guardar(q.banca, q, texto);
  }
}
const pastaIneditas = join(RAIZ, 'acervo/ineditas');
for (const f of existsSync(pastaIneditas) ? readdirSync(pastaIneditas).filter(f => f.endsWith('.json')) : []) {
  const d = json('acervo/ineditas/' + f);
  for (const b of d.questoes) {
    const q = { id: b.id, formato: b.formato, banca: b.formato === 'CE' ? 'cebraspe' : 'fgv', origem: 'inedita', prova: null, topico: b.topico, apoio: b.apoio ? `${b.id.split('-').slice(0, 2).join('-')}-${b.apoio}` : null,
      comando: b.comando || null, enunciado: b.enunciado, alternativas: b.alternativas || null, gabarito: b.gabarito, comentario: b.comentario, refs: [], nivel: b.nivel || 2, situacao: 'ok' };
    if (q.formato === 'CE' ? !['C', 'E'].includes(q.gabarito) : !(q.alternativas?.length === 5 && 'ABCDE'.includes(q.gabarito))) erros.push(`${b.id}: gabarito ou alternativas inválidos`);
    const antes = avisos.length;
    q.refs = acertarRefs({ ...b });
    if (avisos.length > antes) erros.push(`${b.id}: referência errada em questão inédita (${avisos.at(-1)})`);
    guardar('ineditas-' + (q.formato === 'CE' ? 'ce' : 'ae'), q, d.apoios?.[b.apoio]);
  }
}

// simulados do cronograma montados com itens de várias provas: ficam fora dos blocos até o dia
const reservas = existsSync(join(RAIZ, "acervo/reservas.json")) ? json("acervo/reservas.json") : {};
const porId = new Map([...saida.values()].flatMap(s => s.questoes.map(q => [q.id, q])));
for (const [simulado, itens] of Object.entries(reservas)) itens.forEach(({ id, parte, ordem }, i) => {
  const q = porId.get(id);
  if (!q) erros.push(`${simulado}: ${id} não está no banco`); else if (q.reservada) erros.push(`${simulado}: ${id} já é do ${q.reservada}`); else if (q.situacao !== "ok") erros.push(`${simulado}: ${id} está como ${q.situacao}`);
  else Object.assign(q, { reservada: simulado, parte, ordem: ordem ?? i + 1 });
});

// o trecho da ficha que explica cada questão (ferramentas/guia-ficha.md): a leitura abre nele
const pastaFichas = join(RAIZ, 'acervo/fichas');
for (const f of existsSync(pastaFichas) ? readdirSync(pastaFichas).filter(f => f.endsWith('.json')) : []) for (const [id, trecho] of Object.entries(json('acervo/fichas/' + f).trechos || {})) { const q = porId.get(id); if (q && trecho !== 'topo' && q.topico.replace('/', '.') + '.json' === f) q.trecho = trecho; }

// nenhum comentário cortado, genérico, contraditório ou com artigo inexistente chega aos aparelhos
const ctx = carregarContexto(), todas = [...saida.values()].flatMap(s => s.questoes); for (const q of todas) for (const e of validarComentario(q, ctx)) erros.push(`${q.id}: ${e.regra}: ${e.msg}`);
const semLeitura = todas.filter(q => ctx.vereditos[q.id]?.marca !== marcaDaQuestao(q)).length;

if (erros.length) { console.log(erros.slice(0, 60).map(e => 'ERRO  ' + e).join('\n')); console.log(`${erros.length} erro(s): nada foi gravado`); process.exit(1); }

const destino = join(RAIZ, 'acervo/banco');
rmSync(destino, { recursive: true, force: true });
const arquivos = {}, lista = [];
for (const [chave, d] of [...saida].sort()) {
  const caminho = chave + '.json', texto = JSON.stringify(d);
  mkdirSync(join(destino, dirname(caminho)), { recursive: true });
  writeFileSync(join(destino, caminho), texto);
  arquivos[caminho] = d;
  lista.push({ caminho, hash: createHash('sha256').update(texto).digest('hex').slice(0, 16), questoes: d.questoes.length });
}
const total = lista.reduce((s, a) => s + a.questoes, 0);
const indice = { versao: createHash('sha256').update(lista.map(a => a.hash).join()).digest('hex').slice(0, 12), gerado_em: new Date().toISOString(), questoes: total, arquivos: lista };
writeFileSync(join(destino, 'indice.json'), JSON.stringify(indice, null, 1));
mkdirSync(join(RAIZ, 'acervo/lotes'), { recursive: true });
writeFileSync(join(RAIZ, 'acervo/lotes/questoes.json'), JSON.stringify({ tipo: 'lote-questoes', indice, arquivos }));

console.log(`${total} questões em ${lista.length} arquivos (versão ${indice.versao})`);
if (semLeitura) console.log(`  ATENÇÃO: ${semLeitura} comentários novos ou mudados sem leitura independente. Rode ferramentas/leitura-independente.mjs antes de abrir o painel com login.`);
for (const [k, v] of Object.entries(por)) console.log(`  ${k}: ` + Object.entries(v).sort((a, b) => b[1] - a[1]).map(([n, q]) => `${n} ${q}`).join(', '));
if (process.argv.includes('--avisos')) avisos.forEach(a => console.log('  aviso ' + a)); else console.log(`  ${avisos.length} avisos (use --avisos para ver)`);
const semQuestao = [...topicos.keys()].filter(t => ![...saida.values()].some(s => s.questoes.some(q => q.topico === t && q.situacao === 'ok')));
console.log('  tópicos ainda sem questão: ' + (semQuestao.join(', ') || 'nenhum'));
