// Escolhe as questões que ficam trancadas para os simulados do cronograma -> acervo/reservas.json
// Só pega questão real que ninguém respondeu ainda e prefere o que o cronograma não usaria.
// O que já está reservado fica como está; para escolher de novo: --refazer=sim-bacen-1,sim-bacen-2
// Depois rode montar-banco.mjs de novo. Uso: node ferramentas/reservar-simulados.mjs [--refazer=...] [--gravar]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { sortear, embaralhar } from '../js/regras/blocos.js';

const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const destino = new URL('../acervo/reservas.json', import.meta.url), antes = existsSync(destino) ? JSON.parse(readFileSync(destino, 'utf8')) : {};
const banco = ler('acervo/banco/indice.json').arquivos.flatMap(a => ler('acervo/banco/' + a.caminho).questoes);
const refazer = new Set(process.argv.filter(a => a.startsWith('--refazer=')).flatMap(a => a.slice(10).split(',')));
for (const s of refazer) delete antes[s];
// o que vai ser escolhido de novo volta para a roda; prova inteira reservada (provas.json) e simulado mantido continuam de fora
const mantidas = new Set(Object.values(antes).flat().map(x => x.id)), deProva = new Set(ler('ferramentas/provas.json').provas.filter(p => p.reservada).map(p => p.id));
const meus = new Set(banco.filter(q => q.reservada && !mantidas.has(q.id) && !deProva.has(q.id.replace(/-\d{3}$/, ''))).map(q => q.id));
const livres = banco.filter(q => q.situacao === 'ok' && (!q.reservada || meus.has(q.id))).map(({ reservada, parte, ordem, ...q }) => q);
// o lote 1 já estava no app quando os blocos começaram; dali em diante ninguém viu
const provas = ler('ferramentas/provas.json').provas, inteiras = new Map(provas.map(p => [p.id, p.lote]));
const nova = q => q.origem === 'prova' && (inteiras.get(q.id.replace(/-\d{3}$/, '')) ?? 2) > 1;
const anpd = ler('conteudo/concursos/anpd-2027.json'), bacen = ler('conteudo/concursos/bacen-2027.json'), crono = ler('conteudo/cronograma/bacen-anpd-2027.json');

// o que o cronograma usaria até o fim: reservar o resto quase não faz falta
const vistas = new Map();
for (const [d, bs] of Object.entries(crono.dias).sort()) for (const b of bs) if (b.tipo === 'questoes' && !b.adaptativo) sortear(b, livres, vistas).forEach(id => vistas.set(id, { correta: true, respondida_em: d }));
const estoque = {}; for (const q of livres) estoque[q.formato + q.topico] = (estoque[q.formato + q.topico] || 0) + 1;

const combina = (t, ps) => ps.some(p => p.endsWith('/*') ? t.startsWith(p.slice(0, -1)) : p === t), usadas = new Set(), certos = { C: 0, E: 0 };
const usar = (q, saida) => { usadas.add(q.id); certos[q.gabarito]++; saida.push(q); };
/** Prova inteira de Português: as primeiras `n` questões, com o texto junto. */
const texto = (prova, n) => { const s = []; livres.filter(q => q.id.replace(/-\d{3}$/, '') === prova).sort((a, b) => a.id.localeCompare(b.id)).slice(0, n).forEach(q => usar(q, s)); return s; };
/** `n` questões dos tópicos, passando por todos eles, sem repetir muito a mesma prova e com certo e errado equilibrados. */
function tirar(n, topicos, semente, porProva = 4, formato = 'CE') {
  const saida = [], prova = {}, nota = q => (vistas.has(q.id) ? 0 : 3) + q.prova.ano - 2022 - (q.apoio ? 1 : 0);
  const filas = [...new Set(livres.filter(q => combina(q.topico, topicos)).map(q => q.topico))].sort()
    .map(t => ({ t, l: embaralhar(livres.filter(q => q.formato === formato && q.topico === t && nova(q)), semente + t).sort((a, b) => nota(b) - nota(a)) })).filter(f => f.l.length);
  for (const [teto, minimo] of [[porProva, 4], [porProva, 0], [99, 0]]) for (let pegou = true; pegou && saida.length < n;) {
    pegou = false;
    for (const f of filas) {
      if (saida.length >= n) break;
      if ((estoque[formato + f.t] || 0) < minimo) continue; // tópico com pouca questão fica para os blocos
      const pode = f.l.filter(q => !usadas.has(q.id) && (prova[q.prova.orgao] || 0) < teto); if (!pode.length) continue;
      const falta = formato === 'AE' ? '' : certos.C > certos.E ? 'E' : 'C', q = pode.slice(0, 5).find(x => x.gabarito === falta && nota(x) >= nota(pode[0]) - 2) || pode[0];
      usar(q, saida); prova[q.prova.orgao] = (prova[q.prova.orgao] || 0) + 1; estoque[formato + f.t]--; pegou = true;
    }
  }
  if (saida.length < n) console.log(`  faltaram ${n - saida.length} em ${topicos.join(', ')}`);
  return saida.sort((a, b) => a.topico.localeCompare(b.topico) || a.id.localeCompare(b.id));
}

const reservas = { ...antes }, falta = s => !reservas[s];
// ANPD 1 é a ANATEL 2024 inteira (provas.json). Saem inglês e Direito Constitucional; entram ética e proteção de dados até fechar 50 básicos.
if (falta('sim-anpd-1')) { const vagas = 50 - banco.filter(q => q.reservada === 'sim-anpd-1' && q.parte === 'basicos' && !meus.has(q.id)).length, etica = Math.round(vagas * 6 / 20), grupo = n => anpd.partes[0].grupos.find(g => g.nome === n).topicos;
reservas['sim-anpd-1'] = [...tirar(etica, grupo('Ética pública'), 'anpd-1e'), ...tirar(vagas - etica, grupo('Proteção de dados e ambiente digital'), 'anpd-1p')].map((q, i) => ({ id: q.id, parte: 'basicos', ordem: 100 + i })); }
certos.C = certos.E = 0;
// ANPD 2: 120 itens na proporção do edital
if (falta('sim-anpd-2')) reservas['sim-anpd-2'] = anpd.partes.flatMap(p => p.grupos.flatMap(g => (g.nome === 'Língua Portuguesa'
  ? [...texto('ceb-susep25', 10), ...tirar(g.itens - 10, ['portugues/redacao-oficial'], 'anpd-2')]
  : tirar(g.itens, g.topicos, 'anpd-2' + g.nome)).map(q => ({ id: q.id, parte: p.id }))));
certos.C = certos.E = 0;
// Bloco comum: 60 itens C/E e 30 questões A–E das matérias que caem nas duas provas
const lgpd = ['conceitos', 'bases-legais', 'sensiveis-criancas', 'direitos', 'poder-publico', 'agentes', 'seguranca-sancoes'].map(x => 'protecao-de-dados/lgpd-' + x);
if (falta('sim-comum')) reservas['sim-comum'] = [...texto('ceb-ana24', 10),
  ...[[11, ['descritiva', 'probabilidade', 'distribuicoes', 'estimacao', 'testes-hipoteses', 'correlacao-regressao'].map(x => 'estatistica/' + x)], [9, ['banco-dados/*']],
    [6, ['arquitetura-dados/dw-datamart', 'arquitetura-dados/lake-mesh', 'arquitetura-dados/big-data']], [12, ['ia-ml/*']], [4, ['bi-visualizacao/*', 'governanca/*']], [8, lgpd]].flatMap(([n, t]) => tirar(n, t, 'comum' + t[0], 3)),
].map(q => ({ id: q.id, parte: null }));
if (!reservas['sim-comum'].some(x => livres.find(q => q.id === x.id)?.formato === 'AE' || banco.find(q => q.id === x.id)?.formato === 'AE')) reservas['sim-comum'].push(...[[5, ['portugues/*']], [6, ['descritiva', 'probabilidade', 'distribuicoes', 'estimacao', 'testes-hipoteses', 'correlacao-regressao'].map(x => 'estatistica/' + x)], [5, ['banco-dados/*']],
  [3, ['arquitetura-dados/dw-datamart', 'arquitetura-dados/lake-mesh', 'arquitetura-dados/big-data']], [6, ['ia-ml/*']], [2, ['bi-visualizacao/*', 'governanca/*']], [3, lgpd]].flatMap(([n, t]) => tirar(n, t, 'comum-ae' + t[0], 3, 'AE')).map(q => ({ id: q.id, parte: null })));
// BACEN: 90 questões A–E na proporção do edital. Inglês vem de uma prova só, com o texto inteiro.
const INGLES = { 'sim-bacen-1': 'fgv-cgesp25', 'sim-bacen-2': 'fgv-tcego24' };
for (const [s, prova] of Object.entries(INGLES)) if (falta(s)) reservas[s] = bacen.partes.flatMap(p => p.grupos.flatMap(g => (g.nome === 'Língua Inglesa' ? texto(prova, g.itens) : tirar(g.itens, g.topicos, s + g.nome, 3, 'AE')).map(q => ({ id: q.id, parte: p.id }))));

const porId = new Map(banco.map(q => [q.id, q])), soma = (o, k) => { o[k] = (o[k] || 0) + 1; };
for (const [s, l] of Object.entries(reservas)) {
  const c = {}, a = {}; let usa = 0, sim = 0; for (const { id } of l) { const q = porId.get(id); soma(c, q.topico.split('/')[1]); soma(a, q.prova.orgao + ' ' + q.prova.ano); usa += vistas.has(id); sim += q.formato === 'CE' && q.gabarito === 'C'; }
  console.log(`${s}${antes[s] ? ' (mantido)' : ''}: ${l.length} questões, ${l.filter(x => porId.get(x.id).formato === 'AE').length} A–E, ${sim} certos, ${usa} que o cronograma usaria\n  ${Object.entries(c).map(x => x.join(' ')).join(', ')}\n  ${Object.entries(a).sort((x, y) => y[1] - x[1]).map(x => x.join(': ')).join(', ')}`);
}
if (process.argv.includes('--gravar')) { writeFileSync(destino, JSON.stringify(reservas, null, 1)); console.log('gravado em acervo/reservas.json'); }
