// Passa por todas as questões do banco na tela de verdade, em 360 e 1366 px, e mede o que um olho cansado deixa passar. Leva uns 3 minutos.
import { abrir, URL_ } from './base.mjs';
let ok = 0, falhas = 0; const t = (n, c, x = '') => { c ? ok++ : falhas++; console.log((c ? 'ok     ' : 'FALHA  ') + n + (c ? '' : '  -> ' + JSON.stringify(x).slice(0, 900))); };
for (const largura of [360, 1366]) {
  const { b, p, erros } = await abrir({ celular: largura < 900, escuro: true, ctx: { viewport: { width: largura, height: 800 } } }); await p.goto(URL_); await p.waitForSelector('.semana');
  const r = await p.evaluate(async () => {
    const { Q } = await import('./js/dados/conteudo.js'), st = await import('./js/estado.js'), ids = Q.lista.map(q => q.id), dorme = ms => new Promise(k => setTimeout(k, ms)), sai = { vistas: 0, larga: [], coberta: [], vazio: [], sobra: [], semTexto: [] };
    location.hash = '#/sessao/' + (await st.abrirSessao({ tipo: 'simulado', concurso: 'comum', formato: 'misto', questoes: ids })).id; for (let k = 0; k < 100 && !document.querySelector('#questao'); k++) await dorme(50);   // simulado: dá para avançar sem responder
    for (let i = 0; i < ids.length; i++) {
      const el = document.querySelector('#questao'), id = el.dataset.id; if (id === ids[i]) sai.vistas++; for (let k = 0; k < 20 && el.querySelector('.tex:not(.ok)'); k++) await dorme(30);
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth) sai.larga.push(id);
      for (const x of el.querySelectorAll('.risca')) { const a = x.querySelector('svg').getBoundingClientRect(); if ([...x.parentElement.querySelectorAll('.opcao p, .opcao .codigo, .opcao .rola, .opcao .tex')].some(e => { const c = e.getBoundingClientRect(); return c.right > a.left && c.top < a.bottom && c.bottom > a.top; })) { sai.coberta.push(id); break; } }
      for (const c of el.querySelectorAll('.citacao, .apoio > div')) if (c.textContent.trim().length < 12) sai.vazio.push(id);
      const copia = el.cloneNode(true); copia.querySelectorAll('pre, code, .tex').forEach(x => x.remove()); const txt = copia.textContent.replace(/_{3,}/g, ''); if (/\*\*|__\S|^> /m.test(txt)) sai.sobra.push(id);   // ___ é lacuna para preencher
      if ([...el.querySelectorAll('u, strong')].some(x => /^(init|main|name|str|len|repr)$/.test(x.textContent))) sai.sobra.push(id + ' (nome do Python entre __ vira sublinhado: use crases)');
      if (el.querySelectorAll('.opcao').length && [...el.querySelectorAll('.opcao > span')].some(x => !x.textContent.trim())) sai.semTexto.push(id);
      if (i < ids.length - 1) { document.querySelector('.acoes [data-acao=proxima]').click(); await new Promise(k => requestAnimationFrame(() => setTimeout(k, 0))); }
    }
    return { ...sai, total: ids.length };
  });
  t(`${largura}px: as ${r.total} questões abriram`, r.vistas === r.total, r.vistas); t(`${largura}px: nenhuma passa da largura da tela`, !r.larga.length, r.larga); t(`${largura}px: × nunca fica em cima do texto`, !r.coberta.length, r.coberta); t(`${largura}px: nenhum bloco de texto vazio`, !r.vazio.length, r.vazio);
  t(`${largura}px: nenhuma marca de formatação sobrando`, !r.sobra.length, r.sobra); t(`${largura}px: nenhuma alternativa vazia`, !r.semTexto.length, r.semTexto); t(`${largura}px: nenhum erro no console`, !erros.length, erros); await b.close();
}
console.log(`\n${ok} ok, ${falhas} falha(s)`); process.exit(falhas ? 1 : 0);
