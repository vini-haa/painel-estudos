// Mostra todas as questões e fichas em tela de celular e procura fórmula quebrada, sobra de marcação e texto que estoura.
// Confere também os simulados trancados do cronograma. Uso: node testes/navegador/varredura.mjs
import { abrir, URL_, TELAS } from './base.mjs';
let ok = 0, falhas = 0; const t = (n, c, x = '') => { c ? ok++ : falhas++; console.log((c ? 'ok     ' : 'FALHA  ') + n + (c ? '' : '  -> ' + JSON.stringify(x).slice(0, 1500))); };
const { b, p, erros } = await abrir({ celular: true, ctx: { viewport: { width: 360, height: 740 } } });
await p.goto(URL_); await p.waitForSelector('.semana');

const r = await p.evaluate(async () => {
  const { Q, C } = await import('./js/dados/conteudo.js'), { formatar, formulas } = await import('./js/texto.js');
  const caixa = document.createElement('div'); caixa.style.cssText = 'position:absolute;left:0;top:0;width:328px;visibility:hidden'; caixa.className = 'questao'; document.body.append(caixa);
  const sai = { questoes: 0, formulas: 0, quebradas: [], sobras: [], largas: [], semApoio: [] };
  const ver = async (id, partes) => {
    caixa.innerHTML = partes.filter(Boolean).map((x, i) => '<div>' + formatar(x, { citar: !i }).s + '</div>').join(''); await formulas(caixa);
    sai.formulas += caixa.querySelectorAll('.katex').length;
    if (caixa.querySelector('.katex-error')) sai.quebradas.push(id);
    const so = caixa.cloneNode(true); so.querySelectorAll('.tex,.katex,pre,code').forEach(x => x.remove()); const txt = so.textContent;
    const resto = txt.replace(/_{3,}/g, ''); // lacuna para preencher não é marcação
    if (/\*\*|__\S|(?<![R\w])\$[^\d\s]|\\(frac|sum|bar|sqrt|le|ge)\b|```/.test(resto)) sai.sobras.push(id + ': ' + (resto.match(/.{0,40}(\*\*|__\S|\$[^\d\s]|\\\w+|```).{0,40}/) || [''])[0]);
    for (const el of caixa.querySelectorAll('p,li,h4')) if (el.scrollWidth > el.clientWidth + 2 && !el.querySelector('.rola,pre')) { sai.largas.push(id); break; }
  };
  for (const q of Q.lista) { sai.questoes++; if (q.apoio && !Q.apoio?.(q) && !Q.apoios?.get?.(q.apoio) && !q.apoioTexto) sai.semApoio.push(q.id); await ver(q.id, [q.enunciado, q.comando, ...(q.alternativas || []), q.comentario]); }
  return sai;
});
console.log(`${r.questoes} questões, ${r.formulas} fórmulas`);
t('as fórmulas foram desenhadas', r.formulas > 500, r.formulas); t('nenhuma fórmula quebrada', !r.quebradas.length, r.quebradas); t('nenhuma sobra de marcação', !r.sobras.length, r.sobras); t('nada estoura em 360 px', !r.largas.length, r.largas);

const apoios = await p.evaluate(async () => {
  const { Q } = await import('./js/dados/conteudo.js'), { formatar, formulas } = await import('./js/texto.js'); const ruins = [], vistos = new Set(); const caixa = document.createElement('div'); document.body.append(caixa);
  const texto = q => typeof Q.apoio === 'function' ? Q.apoio(q) : Q.apoios instanceof Map ? Q.apoios.get(q.apoio) : Q.apoios?.[q.apoio];
  for (const q of Q.lista.filter(q => q.apoio && !vistos.has(q.apoio))) { vistos.add(q.apoio); const x = texto(q); if (!x) { ruins.push(q.id + ' sem texto'); continue; } caixa.innerHTML = formatar(x).s ?? formatar(x); await formulas(caixa); if (caixa.querySelector('.katex-error')) ruins.push(q.id + ' fórmula'); }
  caixa.remove(); return { n: vistos.size, ruins };
});
t(`${apoios.n} textos de apoio existem e abrem`, !apoios.ruins.length, apoios.ruins);

// fichas: todas as seções, com tabela rolando dentro da caixa
const fichas = await p.evaluate(async () => {
  const cat = await (await fetch('conteudo/catalogo.json')).json(), { formatar, formulas } = await import('./js/texto.js'), { htmlFicha } = await import('./js/ficha.js'), ruins = []; let n = 0; const caixa = document.createElement('div'); caixa.style.width = '328px'; document.body.append(caixa);
  for (const f of cat.documentos.filter(d => d.tipo === 'ficha').map(d => d.id.slice(6))) {
    const d = await (await fetch(`conteudo/fichas/${f}.json`)).json(); for (const i of d.itens.flatMap(i => i.nova ? [i, { ancora: i.ancora + ' (dois níveis)', pronto: htmlFicha(i.nova, { resumo: i.texto }).s }] : i.explica ? [i, { ancora: i.ancora + ' (explicação)', texto: i.explica }] : [i])) { n++; caixa.innerHTML = i.pronto ?? formatar(i.texto).s; await formulas(caixa); const so = caixa.cloneNode(true); so.querySelectorAll('.tex,.katex,pre,code').forEach(x => x.remove()); if (caixa.querySelector('.katex-error')) ruins.push(f + '/' + i.ancora + ' fórmula'); if (/\[(Regra|Exceção|Prazo|Pegadinha)\]|\{[a-z]+\}|undefined/.test(so.textContent)) ruins.push(f + '/' + i.ancora + ' etiqueta: ' + so.textContent.match(/.{0,30}(\[(Regra|Exceção|Prazo|Pegadinha)\]|\{[a-z]+\}|undefined).{0,30}/)[0]); if (/\*\*|\*\S[^*]*\S\*|```/.test(so.textContent)) ruins.push(f + '/' + i.ancora + ' marcação: ' + so.textContent.match(/.{0,30}\*.{0,40}/)?.[0]); }
  }
  caixa.remove(); return { n, ruins, cat: Object.keys(cat).length };
});
t(`${fichas.n} fichas abrem sem erro`, !fichas.ruins.length, fichas.ruins);

// simulados do cronograma: quantidade, ordem das partes e nada deles nos blocos
await p.goto(URL_ + '#/simulados'); await p.waitForSelector('[data-acao=previsto]'); await p.screenshot({ path: TELAS + 'simulados.png', fullPage: true });
const sims = await p.evaluate(async () => {
  const { Q, C } = await import('./js/dados/conteudo.js'), { partesDaProva } = await import('./js/regras/pontuacao.js');
  return C.cronograma.simulados.map(s => { const l = Q.lista.filter(q => q.reservada === s.id); return { id: s.id, n: l.length, basicos: l.filter(q => q.parte === 'basicos').length, gerais: l.filter(q => q.parte === 'gerais').length, especificos: l.filter(q => q.parte === 'especificos').length, ruins: l.filter(q => q.situacao !== 'ok' && !s.id.includes('anpd-1')).length }; });
});
console.log(JSON.stringify(sims));
const de = id => sims.find(s => s.id === id);
t('ANPD 1: 50 básicos e os específicos da ANATEL', de('sim-anpd-1').basicos === 50 && de('sim-anpd-1').especificos >= 60, de('sim-anpd-1'));
t('ANPD 2: 50 + 70', de('sim-anpd-2').basicos === 50 && de('sim-anpd-2').especificos === 70 && !de('sim-anpd-2').ruins, de('sim-anpd-2'));
t('Bloco comum: 60 C/E e 30 A–E', de('sim-comum').n === 90 && !de('sim-comum').ruins, de('sim-comum'));
for (const x of ['sim-bacen-1', 'sim-bacen-2']) t(`${x}: 30 de gerais e 60 de específicos`, de(x).n === 90 && de(x).gerais === 30 && de(x).especificos === 60 && !de(x).ruins, de(x));
await p.click('[data-acao=previsto][data-id=sim-anpd-1]'); await p.waitForSelector('#relogio');
const ordem = await p.evaluate(async () => { const { Q } = await import('./js/dados/conteudo.js'), { E } = await import('./js/estado.js'); return E.sessoes.get(location.hash.split('/')[2]).questoes.map(id => Q.mapa.get(id)).map(q => q.parte); });
t('no simulado, os básicos vêm antes dos específicos', ordem.indexOf('especificos') === 50 && !ordem.slice(50).includes('basicos'), ordem.join().slice(0, 300));
await p.screenshot({ path: TELAS + 'simulado-questao.png' });
for (const [id, minutos, corte] of [['sim-bacen-1', 300, 30], ['sim-comum', 210, 60]]) {
  await p.goto(URL_ + '#/simulados'); await p.waitForSelector('[data-acao=previsto]'); await p.click(`[data-acao=previsto][data-id=${id}]`); await p.waitForSelector('#relogio');
  const r = await p.evaluate(async () => { const { Q } = await import('./js/dados/conteudo.js'), { E } = await import('./js/estado.js'), qs = E.sessoes.get(location.hash.split('/')[2]).questoes.map(i => Q.mapa.get(i)); return { relogio: document.getElementById('relogio').textContent, partes: qs.map(q => q.parte), formatos: qs.map(q => q.formato) }; });
  const seg = r.relogio.split(':').map(Number).reduce((x, y) => x * 60 + y, 0), marca = id === 'sim-comum' ? r.formatos.map(f => f === 'AE') : r.partes.map(x => x === 'especificos');
  t(`${id}: ${minutos} minutos no relógio`, Math.abs(seg - minutos * 60) < 90, r.relogio); t(`${id}: primeiros ${corte} vêm antes`, marca.indexOf(true) === corte && !marca.slice(corte).includes(false), r.partes.join());
  if (id === 'sim-bacen-1') await p.screenshot({ path: TELAS + 'simulado-bacen.png' });
}
t('nenhum erro no console', !erros.length, erros);
await b.close(); console.log(`\n${ok} ok, ${falhas} falha(s). Telas em ${TELAS}`); process.exit(falhas ? 1 : 0);
