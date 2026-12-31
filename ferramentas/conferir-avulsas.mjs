// Confere e carrega os itens avulsos: acervo/avulsos/entrada/<lote>.json + saida/<lote>.parteN.json
// Uso: node ferramentas/conferir-avulsas.mjs <lote> [<lote> ...]   |   --topicos (lista os tópicos)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), PASTA = join(RAIZ, 'acervo/avulsos');
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const taxonomia = json(join(RAIZ, 'conteudo/taxonomia.json'));
const TOPICOS = new Map(taxonomia.disciplinas.flatMap(d => d.topicos.map(t => [`${d.id}/${t.id}`, `${d.nome}: ${t.nome}`])));
const ANCORAS = new Map(readdirSync(join(RAIZ, 'conteudo/leis')).map(f => [f.replace('.json', ''), new Set(json(join(RAIZ, 'conteudo/leis', f)).itens.map(i => i.ancora))]));

const palavras = s => (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const temEspecial = s => /\$|```|^\s*\|/m.test(s || '');
/** Parte do texto novo (em grupos de 4 palavras) que existe na fonte. */
function semelhanca(txt, fonte) {
  const p = palavras(txt); if (p.length < 5) return 1;
  let ok = 0; for (let i = 0; i + 4 <= p.length; i++) if (fonte.includes(p.slice(i, i + 4).join(' '))) ok++;
  return ok / (p.length - 3);
}
export const lotes = () => existsSync(join(PASTA, 'entrada')) ? readdirSync(join(PASTA, 'entrada')).filter(f => f.endsWith('.json')).map(f => f.replace('.json', '')) : [];
export const refsDe = s => (Array.isArray(s) ? s : String(s || '').split(/[\s;,]+/).filter(Boolean)).map(r => typeof r === 'string' ? { doc: r.split('#')[0], ancora: r.split('#')[1] || '' } : r);

/** Junta entrada e saída de um lote. */
export function carregarLote(lote) {
  const entrada = json(join(PASTA, 'entrada', lote + '.json')), saida = [];
  const partes = existsSync(join(PASTA, 'saida')) ? readdirSync(join(PASTA, 'saida')).filter(f => f.startsWith(lote + '.parte') && f.endsWith('.json')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : [];
  for (const f of partes) for (const s of json(join(PASTA, 'saida', f))) saida.push({ ...s, _arquivo: f });
  return { entrada, saida, partes };
}

function conferir(lote) {
  const { entrada, saida, partes } = carregarLote(lote), erros = [], avisos = [], vistos = new Set(), por = {}, fora = {};
  if (!partes.length) return { erros: ['nenhum arquivo ' + lote + '.parteN.json em acervo/avulsos/saida'], avisos, resumo: lote };
  const bruto = palavras(readFileSync(join(PASTA, 'entrada', lote + '.txt'), 'utf8').replace(/([a-zà-ú])-\n\s*\|?\s*([a-zà-ú])/g, '$1$2').replace(/\n\s*\|/g, ' ')).join(' ');
  for (const s of saida) {
    const e = entrada[s.i - 1], id = `item ${s.i}`;
    if (!e) { erros.push(`${id}: não existe na entrada`); continue; }
    if (vistos.has(s.i)) erros.push(`${id}: repetido`); vistos.add(s.i);
    if (s.fora) { const m = String(s.fora).slice(0, 60); fora[m] = (fora[m] || 0) + 1; continue; }
    if (!TOPICOS.has(s.topico)) erros.push(`${id}: tópico inexistente "${s.topico}"`); else por[s.topico] = (por[s.topico] || 0) + 1;
    if (!s.comentario || s.comentario.length < 40) erros.push(`${id}: comentário vazio ou curto`);
    if ((s.comentario || '').length > 650) avisos.push(`${id}: comentário longo (${s.comentario.length})`);
    if (/^(o )?(item|assertiva|afirma[çc][ãa]o) (est[áa]|é) (cert|errad|corret|incorret)/i.test(s.comentario || '')) erros.push(`${id}: comece pela regra, não por "o item está…"`);
    if (![1, 2, 3].includes(s.nivel)) erros.push(`${id}: nivel deve ser 1, 2 ou 3`);
    if (s.situacao && !['ok', 'desatualizada'].includes(s.situacao)) erros.push(`${id}: situacao inválida`);
    if (s.situacao === 'desatualizada' && !s.conferir) erros.push(`${id}: desatualizada pede o motivo em "conferir"`);
    const ae = !!e.alternativas, comando = s.comando ?? e.comando ?? '', enunciado = s.enunciado ?? e.enunciado, alts = s.alternativas ?? e.alternativas ?? [];
    if (ae) {
      if (!Array.isArray(alts) || alts.length !== 5 || alts.some(a => !String(a).trim())) erros.push(`${id}: precisa de 5 alternativas`);
      else alts.forEach((a, k) => {
        if (/^\s*\(?[A-E]\)/.test(a)) erros.push(`${id}: tire a letra da alternativa ${'ABCDE'[k]}`);
        if (s.alternativas) { const t = semelhanca(a, bruto); if (t < .8) avisos.push(`${id}: alternativa ${'ABCDE'[k]} bate só ${(t * 100).toFixed(0)}% com o caderno`); }
      });
      if (/^(a )?(alternativa|op[çc][ãa]o|letra|resposta)( correta| certa)?( é| está)?( a)?( letra)? \(?[A-E]\)?\b/.test(s.comentario || '')) erros.push(`${id}: comece pela regra, não pela letra`);
    } else if (!/julgue|assertiva|item|itens/i.test(comando)) erros.push(`${id}: falta o comando "julgue…"`);
    if (comando.length > 520) erros.push(`${id}: comando longo demais; o caso vai em "apoio"`);
    if (/julgue (o|os) (pr[óo]xim|ite|segu)/i.test(enunciado)) erros.push(`${id}: o comando do grupo seguinte ficou no enunciado`);
    if (/\b[A-ZÀ-Ú]{4,}(\s+[A-ZÀ-Ú]{2,}){2,}\s*$/.test(enunciado)) erros.push(`${id}: título de seção grudado no fim do enunciado`);
    if (/(nessa|dessa|essa|d?a) situa[çc][ãa]o hipot[ée]tica|caso (hipot|preced|apresent)|c[óo]digo (a seguir|preced|anterior)|tabela (a seguir|preced|anterior|apresent)/i.test(comando + ' ' + enunciado) && !s.apoio && !/^(considere|suponha|situa|determinad|um |uma )/i.test(enunciado) && enunciado.length < 330 && !ae) avisos.push(`${id}: parece depender de um caso ou código e está sem "apoio"`);
    if (ae && /descrit[oa]s anteriormente|quest[ãa]o anterior|texto (I|1)\b|text (I|1)\b|(tabela|esquema|c[óo]digo|texto|figura) (acima|anterior)/i.test(enunciado) && !s.apoio) avisos.push(`${id}: cita texto ou tabela de outra parte do caderno e está sem "apoio"`);
    for (const [campo, txt] of [['enunciado', s.enunciado], ['comando', s.comando], ['apoio', s.apoio]]) if (txt) { const t = semelhanca(txt, bruto); if (t < .85) (temEspecial(txt) || campo === 'apoio' || ae ? avisos : erros).push(`${id}: ${campo} bate só ${(t * 100).toFixed(0)}% com o caderno`); }
    if (/[\u{1D400}-\u{1D7FF}]/u.test([enunciado, s.apoio || '', ...alts].join(' '))) erros.push(`${id}: letra matemática solta; reescreva a fórmula em $…$`);
    if (/[-ഀ-෿܀-ݿ�]/.test([comando, enunciado, s.apoio || '', ...alts].join(' '))) erros.push(`${id}: símbolo estragado pela extração`);
    if ((String(s.comentario + enunciado + (s.apoio || '')).replace(/```[\s\S]*?```/g, '').replace(/(R|US)\$/g, '').match(/\$/g) || []).length % 2) avisos.push(`${id}: cifrão sem par (fórmula?)`);
    const refs = refsDe(s.refs); if (refs.length > 4) avisos.push(`${id}: refs demais`);
    for (const r of refs) if (!ANCORAS.has(r.doc)) erros.push(`${id}: norma "${r.doc}" não está no app`); else if (!ANCORAS.get(r.doc).has(r.ancora)) erros.push(`${id}: ${r.doc}#${r.ancora} não existe`);
    if (/^(protecao-de-dados|etica-servidor|direito-administrativo\/(lai|processo-9784)|regulacao\/(agencias|lindb-liberdade|impacto-regulatorio))/.test(s.topico || '') && !refs.length) avisos.push(`${id}: ${s.topico} sem referência à lei`);
    if (s.conferir) avisos.push(`${id}: CONFERIR: ${s.conferir}`);
  }
  const faltam = entrada.map(e => e.i).filter(i => !vistos.has(i)); if (faltam.length) erros.push(`faltam os itens ${faltam.join(', ')}`);
  const n = saida.filter(s => !s.fora).length;
  return { erros, avisos, por, fora, resumo: `${lote}: ${n} úteis, ${saida.length - n} fora, de ${entrada.length}` };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const args = process.argv.slice(2); let ruim = 0;
  if (args.includes('--topicos')) { for (const [k, v] of TOPICOS) console.log(k.padEnd(46), v); process.exit(0); }
  for (const l of args.length ? args : lotes()) {
    const r = conferir(l); console.log(r.resumo);
    if (r.por) console.log('  tópicos: ' + Object.entries(r.por).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(', '));
    if (r.fora && Object.keys(r.fora).length) console.log('  fora: ' + Object.entries(r.fora).map(([t, n]) => `${t} (${n})`).join('; '));
    r.erros.forEach(e => console.log('  ERRO  ' + e)); r.avisos.forEach(a => console.log('  aviso ' + a)); ruim += r.erros.length;
    console.log(r.erros.length ? `  ${r.erros.length} erro(s) para corrigir` : '  sem erros');
  }
  process.exit(ruim ? 1 : 0);
}
