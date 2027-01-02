// Tela de resolver questões: bloco de citação, alternativa riscada, termo em destaque, menu recolhido e largura da leitura, no computador e no celular.
import { abrir, URL_, TELAS } from './base.mjs';
let ok = 0, falhas = 0; const t = (n, c, x = '') => { c ? ok++ : falhas++; console.log((c ? 'ok     ' : 'FALHA  ') + n + (c ? '' : '  -> ' + JSON.stringify(x))); };
const est = (p, fn, a) => p.evaluate(`(async()=>{ const {Q,C}=await import('./js/dados/conteudo.js'); const st=await import('./js/estado.js'); return (${fn})({Q,C,E:st.E,st}, ${JSON.stringify(a ?? null)}); })()`);
const abrirQuestoes = async (p, ids, tipo = 'treino') => { const id = await est(p, `async ({st},[ids,tipo])=>(await st.abrirSessao({tipo,concurso:'comum',formato:'AE',questoes:ids})).id`, [ids, tipo]); await p.goto(URL_ + '#/sessao/' + id); await p.waitForSelector('#questao'); await p.waitForTimeout(250); return id; };
const css = (p, sel, ...props) => p.locator(sel).first().evaluate((e, props) => { const c = getComputedStyle(e); return Object.fromEntries(props.map(x => [x, c[x]])); }, props);
const luz = cor => { const n = cor.match(/[\d.]+/g).map(Number), f = /srgb/.test(cor) ? 255 : 1; return Math.round((n[0] + n[1] + n[2]) / 3 * f); };
const larg = p => p.locator('#leitura').evaluate(e => Math.round(e.getBoundingClientRect().width)), alt = L => `.alt:has([data-letra="${L}"])`, apertada = (p, sel) => p.locator(sel).getAttribute('aria-pressed');
const sobra = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// ---------- escolhe no banco uma questão de cada jeito, sem citar o texto delas aqui ----------
let { b, c, p, erros } = await abrir({ escuro: true }); await p.goto(URL_); await p.waitForSelector('.semana');
const quais = await est(p, `async ({Q})=>{ const {formatar}=await import('./js/texto.js'), ae=Q.lista.filter(q=>q.formato==='AE'), bloco=q=>/<blockquote/.test(formatar(q.enunciado,{citar:true}).s);
  return { citacao: ae.find(q=>bloco(q)&&!q.apoio).id, fonte: ae.find(q=>/class="fonte"/.test(formatar(q.enunciado,{citar:true}).s)).id, apoio: ae.find(q=>q.apoio&&Q.lista.filter(x=>x.apoio===q.apoio).length>1).id, termo: Q.lista.find(q=>/\\*\\*/.test(q.enunciado)).id, sub: ae.find(q=>q.topico.startsWith('portugues/')&&/__/.test(q.alternativas.join())).id,
    formula: ae.find(q=>q.alternativas.every(a=>/\\$/.test(a)&&!/R\\$/.test(a))).id, codigo: ae.find(q=>/\`\`\`/.test(q.alternativas[0])).id, tabela: ae.find(q=>/\\|---/.test(q.alternativas[0]))?.id, ce: Q.lista.find(q=>q.formato==='CE'&&!q.apoio).id }; }`);
quais.irma = await est(p, `({Q},id)=>{ const a=Q.mapa.get(id).apoio; return Q.lista.find(q=>q.apoio===a&&q.id!==id&&q.formato==='AE')?.id }`, quais.apoio);

// ---------- 1. citação ----------
await abrirQuestoes(p, [quais.citacao, quais.fonte]); let e = await css(p, '.citacao', 'borderLeftWidth', 'borderLeftStyle', 'borderRadius', 'padding', 'backgroundColor', 'color');
t('citação em bloco: fio de 3px, cantos de 8px, respiro de 14/18px', e.borderLeftWidth === '3px' && e.borderLeftStyle === 'solid' && e.borderRadius === '8px' && e.padding === '14px 18px', e);
t('citação: fundo um pouco mais claro e letra mais suave que a da pergunta', e.backgroundColor === 'rgba(255, 255, 255, 0.03)' && luz(e.color) < luz((await css(p, '#questao', 'color')).color), e);
t('a pergunta fica fora do bloco', await p.evaluate(() => { const ps = [...document.querySelectorAll('#questao > div:not(.opcoes):not(.comando) > *')]; return ps.length > 1 && ps.at(-1).tagName !== 'BLOCKQUOTE'; }));
await p.screenshot({ path: TELAS + 'questao-pc.png' });

// ---------- 2. Responder sem escolha ----------
e = await css(p, '[data-acao=responder]', 'backgroundColor', 'color', 'opacity'); t('Responder sem escolha é cinza escuro, com letra discreta', luz(e.backgroundColor) < 50 && luz(e.color) > 90 && luz(e.color) < 150 && e.opacity === '1', e);

// ---------- 3. riscar, com o mouse ----------
const xis = L => `.risca[data-letra=${L}]`, op = L => `.opcao[data-letra=${L}]`;
await p.click(xis('B')); e = { ...(await css(p, op('B') + ' > span', 'textDecorationLine')), ...(await css(p, op('B'), 'opacity')) };
t('× risca a alternativa: linha no texto e opacidade 0,45', e.textDecorationLine === 'line-through' && e.opacity === '0.45', e);
t('riscar não escolhe', await apertada(p, op('B')) === 'false' && await p.locator('[data-acao=responder]').isDisabled());
await p.click(xis('B')); t('× de novo restaura', (await css(p, op('B'), 'opacity')).opacity === '1' && (await css(p, op('B') + ' > span', 'textDecorationLine')).textDecorationLine === 'none' && await apertada(p, xis('B')) === 'false');
await p.click(op('C')); await p.click(xis('C')); t('riscar a escolhida tira a escolha', await apertada(p, op('C')) === 'false' && await p.locator('[data-acao=responder]').isDisabled());
await p.click(op('C')); t('escolher a riscada restaura e escolhe', await apertada(p, op('C')) === 'true' && await apertada(p, xis('C')) === 'false' && await p.locator('[data-acao=responder]').isEnabled());
await p.keyboard.press('Shift+A'); await p.keyboard.press('Shift+D'); t('Shift+letra risca pelo teclado', await p.locator('.alt.fora').count() === 2 && await apertada(p, op('C')) === 'true');
await p.click(xis('E')); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); t('Enter depois de riscar com o mouse responde a escolhida', await p.locator(op('C') + '.minha').count() === 1);
t('depois de responder não há × nem riscadas', await p.locator('.risca').count() === 0 && await p.locator('.fora').count() === 0);
const t1 = await est(p, `({E})=>[...E.tentativas.values()].map(t=>Object.keys(t).concat(t.resposta))`); t('a resposta salva é só a escolhida, sem nada das riscadas', t1.length === 1 && t1[0].includes('C') && !t1[0].some(k => /risc/i.test(k)), t1);
await p.keyboard.press('Enter'); await p.waitForTimeout(150); t('a próxima questão começa sem riscadas', await p.locator('.fora').count() === 0 && await p.locator('.risca').count() === 5); t('a fonte do texto fica em letra menor, dentro do bloco', parseFloat((await css(p, '.citacao .fonte', 'fontSize')).fontSize) === 13);

// o texto de apoio fechado (ou aberto) continua assim ao escolher, riscar e responder
if (quais.irma) {
  await abrirQuestoes(p, [quais.apoio, quais.irma]); const aberto = () => p.locator('.apoio').evaluate(d => d.open); e = await css(p, '.apoio', 'borderLeftWidth', 'borderRadius', 'padding', 'marginTop'); t('texto de apoio usa o mesmo bloco', e.borderLeftWidth === '3px' && e.borderRadius === '8px' && e.padding === '14px 18px' && e.marginTop === '14px', e);
  await p.click('.apoio summary'); await p.click(op('A')); await p.click(xis('B')); const f1 = await aberto(); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); t('texto de apoio fechado não reabre ao escolher, riscar ou responder', !f1 && !(await aberto()));
  await p.keyboard.press('Enter'); await p.waitForTimeout(150); const f2 = await aberto(); await p.click('.apoio summary'); await p.click(xis('B')); await p.click(op('A')); t('na questão seguinte do mesmo texto começa fechado, e aberto continua aberto', !f2 && await aberto());
}
// texto de apoio longo: o título fica preso no topo e fecha o texto de qualquer ponto
const longo = await est(p, `({Q})=>{ const t=q=>(Q.apoios.get(q.apoio)||'').length, l=Q.lista.filter(q=>q.formato==='AE'&&q.apoio).sort((a,b)=>t(b)-t(a))[0]; return { id:l.id, tam:t(l) }; }`);
const aoMeio = p => p.evaluate(() => { const d = document.querySelector('.apoio').getBoundingClientRect(); scrollTo(0, scrollY + d.top + d.height / 2); });
const apoioAgora = p => p.evaluate(() => { const s = document.querySelector('.apoio summary'), r = s.getBoundingClientRect(), n = document.querySelector('.apoio').nextElementSibling.getBoundingClientRect(); return { aberto: s.parentElement.open, topo: Math.round(r.top), alto: Math.round(r.height), porCima: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === s, opaco: !/rgba|transparent/.test(getComputedStyle(s).backgroundColor), pergunta: Math.round(n.top), janela: innerHeight, foco: document.activeElement.tagName }; });
await abrirQuestoes(p, [longo.id]); await aoMeio(p); await p.waitForTimeout(100); e = await apoioAgora(p); t('texto de apoio longo: no meio da leitura o título está no topo, por cima do texto', longo.tam > 2500 && e.aberto && e.topo === 0 && e.porCima && e.opaco, e);
await p.click('.apoio summary'); await p.waitForTimeout(150); e = await apoioAgora(p); t('fechar dali volta ao título, com a pergunta logo abaixo', !e.aberto && e.topo > 0 && e.pergunta < e.janela / 3, e);
await p.keyboard.press('c'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); t('depois de fechar com o mouse, o Enter responde', !(await apoioAgora(p)).aberto);
await p.goto(URL_ + '#/hoje'); await p.waitForSelector('.semana'); await abrirQuestoes(p, [longo.id]); await aoMeio(p); await p.locator('.apoio summary').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150); e = await apoioAgora(p); t('pelo teclado também fecha, e o foco continua no título', !e.aberto && e.foco === 'SUMMARY' && e.pergunta < e.janela / 3, e);
await abrirQuestoes(p, [quais.ce]); t('Certo/Errado não tem ×', await p.locator('.trio').count() === 1 && await p.locator('.risca').count() === 0);

// simulado: as riscadas ficam no rascunho deste aparelho
const sim = await abrirQuestoes(p, [quais.citacao, quais.sub], 'simulado'); await p.click(xis('A')); await p.click(op('B')); await p.click(xis('D')); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150);
t('simulado: ao voltar, riscadas e escolha continuam', await p.locator('.alt.fora').count() === 2 && await apertada(p, op('B')) === 'true' && await p.locator('.trilho i.dada').count() === 1);
await p.reload(); await p.waitForSelector('.opcoes'); await p.waitForTimeout(200); t('simulado: depois de recarregar também', await p.locator('.alt.fora').count() === 2 && await apertada(p, op('B')) === 'true');
await p.keyboard.press('ArrowRight'); await p.waitForTimeout(100); await p.click('.acoes [data-acao=entregar]'); await p.waitForTimeout(650); await p.click('.acoes [data-acao=entregar]'); await p.waitForSelector('.placar'); const ent = await est(p, `({E},s)=>[...E.tentativas.values()].filter(t=>t.sessao_id===s).map(t=>t.resposta)`, sim); t('entrega só as escolhidas', ent.length === 2 && ent.filter(Boolean).join() === 'B', ent);

// ---------- 4. termo em destaque ----------
await abrirQuestoes(p, [quais.termo]); e = await css(p, '#questao strong', 'backgroundColor', 'fontWeight', 'boxShadow'); t('negrito no enunciado vira cápsula discreta', e.fontWeight === '600' && /0\.1\d?\)$/.test(e.backgroundColor) && e.boxShadow.startsWith(e.backgroundColor), e);
await abrirQuestoes(p, [quais.sub]); e = await css(p, '.opcao u', 'textDecorationLine', 'textDecorationThickness'); t('sublinhado da prova aparece com traço colorido de 2px', e.textDecorationLine === 'underline' && e.textDecorationThickness === '2px', e);

// ---------- 5. menu recolhido ----------
const lado = () => p.locator('#lateral').evaluate(x => Math.round(x.getBoundingClientRect().width)), l0 = await lado(); await p.click('#lateral [data-acao=menu]'); const l1 = await lado();
t('botão recolhe o menu para só ícones', l0 === 216 && l1 === 61 && await p.locator('#lateral a svg').first().isVisible() && await p.locator('#lateral a').first().getAttribute('title') === 'Hoje' && await p.locator('#lateral [data-acao=menu]').getAttribute('aria-expanded') === 'false', [l0, l1]);
t('o nome das seções continua para o leitor de tela', await p.getByRole('link', { name: 'Questões' }).first().isVisible());
await p.screenshot({ path: TELAS + 'questao-menu-curto.png' }); await p.reload(); await p.waitForSelector('#questao'); t('recarregar mantém recolhido', await lado() === 61 && await p.evaluate(() => localStorage.getItem('menu')) === 'curto');
await p.keyboard.press('m'); t('M abre e fecha', await lado() === 216); await p.keyboard.press('m'); t('M abre e fecha (de volta)', await lado() === 61);
await p.goto(URL_ + '#/erros'); await p.waitForSelector('[data-acao=novo]'); await p.click('[data-acao=novo]'); await p.fill('textarea[name=anotacao]', ''); await p.type('textarea[name=anotacao]', 'mmm'); t('digitar m num texto não mexe no menu', await lado() === 61 && await p.inputValue('textarea[name=anotacao]') === 'mmm');
t('menu recolhido não deixa a página mais larga que a janela', await sobra(p) <= 0, await sobra(p));

// ---------- 6. largura da leitura ----------
await abrirQuestoes(p, [quais.citacao]); await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); await p.keyboard.press('l'); await p.waitForSelector('#leitura:not([hidden]) .borda'); await p.waitForTimeout(250);
const w0 = await larg(p), pad = () => p.evaluate(() => Math.round(parseFloat(getComputedStyle(document.body).paddingRight))); let cx = await p.locator('.borda').boundingBox(); t('borda da leitura: cursor de redimensionar', (await css(p, '.borda', 'cursor')).cursor === 'col-resize' && w0 === 480, w0);
const meio = cx.x + cx.width / 2; await p.mouse.move(meio, 300); await p.waitForTimeout(250); t('a linha acende ao passar o mouse', await p.locator('.borda').evaluate(x => getComputedStyle(x, '::after').opacity) === '1');
await p.mouse.down(); await p.mouse.move(meio - 60, 310, { steps: 4 }); const w1 = await larg(p); await p.mouse.move(meio - 120, 320, { steps: 4 }); const w2 = await larg(p); t('a largura muda enquanto arrasta, e a questão acompanha', w1 === w0 + 60 && w2 === w0 + 120 && await pad() === w2, [w0, w1, w2, await pad()]);
await p.mouse.move(20, 320, { steps: 6 }); const max = await larg(p); t('máximo de 55% da janela', max === Math.round(1366 * .55), max); await p.mouse.move(1360, 320, { steps: 6 }); const min = await larg(p); t('mínimo de 260px', min === 260, min);
await p.mouse.move(meio - 90, 320, { steps: 4 }); await p.mouse.up(); await p.mouse.move(300, 300); const w3 = await larg(p); t('soltou: fica e é guardada', w3 === w0 + 90 && await p.evaluate(() => localStorage.getItem('larg-leitura')) === String(w3), w3);
t('arrastar não seleciona texto nem muda a resposta', await p.evaluate(() => getSelection().toString()) === '' && await p.locator('.retorno').count() === 1);
await p.screenshot({ path: TELAS + 'questao-leitura-larga.png' }); await p.reload(); await p.waitForSelector('.placar, .retorno'); await abrirQuestoes(p, [quais.sub]); await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); await p.keyboard.press('l'); await p.waitForSelector('#leitura:not([hidden]) .borda'); t('recarregar abre a leitura na largura guardada', await larg(p) === w3, await larg(p));
await p.locator('.borda').focus(); await p.keyboard.press('ArrowLeft'); t('seta para a esquerda alarga 32px', await larg(p) === w3 + 32 && await p.locator('.borda').getAttribute('aria-valuenow') === String(w3 + 32)); await p.locator('.borda').dblclick({ position: { x: 5, y: 300 } }); t('dois cliques voltam ao padrão', await larg(p) === w0 && await p.evaluate(() => localStorage.getItem('larg-leitura')) === null, await larg(p));
await p.setViewportSize({ width: 1000, height: 800 }); await p.waitForTimeout(150); t('janela de 1000px com menu recolhido: questão e leitura lado a lado', await pad() === await larg(p) && await p.locator('#tela').evaluate(x => x.getBoundingClientRect().right) <= 1000 - await larg(p) + 1); t('nenhum erro no console (computador)', erros.length === 0, erros); await b.close();

// ---------- 7. ficha, teclado e filtros (computador) ----------
({ b, c, p, erros } = await abrir({ escuro: true })); await p.goto(URL_); await p.waitForSelector('.semana');
const par = await est(p, `({Q})=>{ const ae=Q.lista.filter(q=>q.formato==='AE'&&q.situacao==='ok'&&!q.reservada), a=ae.find(q=>!q.apoio), b=ae.find(q=>q.topico===a.topico&&q.id!==a.id&&!q.apoio); return { a:a.id, b:b.id, outro:ae.find(q=>q.topico!==a.topico&&!q.apoio).id, gab:a.gabarito, apoioTitulo:ae.find(q=>q.apoio&&/\\*\\*/.test(Q.apoios.get(q.apoio))).id } }`);
const menuLargo = () => p.locator('#lateral').evaluate(x => Math.round(x.getBoundingClientRect().width)), guardado = () => p.evaluate(() => localStorage.getItem('menu')), aberta = () => p.locator('#leitura').evaluate(x => !x.hidden);
const comFicha = async ids => { await abrirQuestoes(p, ids); await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); await p.keyboard.press('l'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); await p.waitForTimeout(250); };
const quem = () => p.locator('#questao').getAttribute('data-id');
// menu x ficha entre 900 e 1099px
await p.setViewportSize({ width: 1000, height: 768 }); await comFicha([par.a, par.b]);
t('1000px com menu largo: a ficha recolhe o menu sozinha, sem cobrir a questão e sem guardar a escolha', await menuLargo() === 61 && await guardado() === null && await pad() === await larg(p) && await p.locator('#tela').evaluate(x => x.getBoundingClientRect().right) <= 1000 - await larg(p) + 1);
await p.keyboard.press('m'); t('M com a ficha aberta não abre o menu nem grava', await menuLargo() === 61 && await guardado() === null); await p.locator('#lateral [data-acao=menu]').click(); t('o botão do menu também não', await menuLargo() === 61 && await guardado() === null);
await p.keyboard.press('Escape'); t('fechar a ficha devolve o menu largo', await menuLargo() === 216 && await guardado() === null && await p.locator('#lateral [data-acao=menu]').getAttribute('aria-expanded') === 'true');
await p.keyboard.press('l'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); await p.setViewportSize({ width: 1200, height: 768 }); await p.waitForTimeout(150); const a1200 = await menuLargo(); await p.setViewportSize({ width: 1000, height: 768 }); await p.waitForTimeout(150); const a1000 = await menuLargo(); await p.setViewportSize({ width: 1099, height: 768 }); await p.waitForTimeout(150); const a1099 = await menuLargo();
t('redimensionar com a ficha aberta: largo a 1200, recolhido entre 900 e 1099', a1200 === 216 && a1000 === 61 && a1099 === 61, [a1200, a1000, a1099]); await p.keyboard.press('Escape'); await p.setViewportSize({ width: 1000, height: 768 });
await p.evaluate(() => localStorage.setItem('menu', 'curto')); await p.reload(); await p.waitForSelector('#questao'); await comFicha([par.a, par.b]); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
t('menu recolhido pela pessoa: abrir e fechar a ficha não o abre', await menuLargo() === 61 && await guardado() === 'curto'); await p.evaluate(() => localStorage.removeItem('menu')); await p.setViewportSize({ width: 1366, height: 860 });
// largura máxima da ficha: 55% da janela, ou menos para sobrarem 360px para a questão
await p.evaluate(() => localStorage.setItem('larg-leitura', '1000')); await p.setViewportSize({ width: 1100, height: 768 }); await p.reload(); await p.waitForSelector('#tela'); await comFicha([par.a, par.b]);
const folga = () => p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return { area: Math.round(r('#leitura').left - r('#lateral').right), passa: Math.round(r('.acoes [data-acao=seguir]').right - r('#leitura').left) }; });
e = await folga(); t('1100px, menu aberto: sobram 360px para a questão e o botão Próxima não fica embaixo da ficha', e.area === 360 && e.passa < 0 && await larg(p) === 524, e);
await p.keyboard.press('m'); await p.waitForTimeout(150); await p.locator('.borda').focus(); t('com o menu recolhido volta a valer 55%, também para o leitor de tela', await larg(p) === 605 && await p.locator('.borda').getAttribute('aria-valuemax') === '605', await larg(p)); await p.keyboard.press('m');
const ls = []; for (const width of [900, 1000, 1200, 1280, 1366]) { await p.setViewportSize({ width, height: 768 }); await p.waitForTimeout(120); ls.push([width, await larg(p), (await folga()).area]); } t('de 900 a 1366px a questão nunca fica com menos de 360px, e a partir de 1280 nada muda', ls.every(x => x[2] >= 360) && ls[3][1] === 704 && ls[4][1] === 751, ls);
await p.keyboard.press('Escape'); await p.evaluate(() => { localStorage.removeItem('larg-leitura'); localStorage.removeItem('menu'); }); await p.setViewportSize({ width: 1366, height: 860 }); await p.reload(); await p.waitForSelector('#tela');
// errou: o texto da alternativa certa aparece junto do gabarito
const certaDe = () => p.evaluate(() => { const c = document.querySelector('.retorno .certa'), g = document.querySelector('.opcao.gabarito'); return c ? { letra: c.querySelector('b').textContent, igual: c.querySelector('div').textContent === g.querySelector('span').textContent, daQuestao: g.dataset.letra } : null; }), errada = 'ABCDE'.replace(par.gab, '')[0].toLowerCase();
await abrirQuestoes(p, [par.a]); await p.keyboard.press(errada); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno.nao'); e = await certaDe(); t('errou: a alternativa certa aparece inteira junto do gabarito', e?.letra === par.gab && e.daQuestao === par.gab && e.igual, e);
await abrirQuestoes(p, [par.a]); await p.keyboard.press(par.gab.toLowerCase()); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno.sim'); t('acertou: não repete a alternativa', await certaDe() === null);
await abrirQuestoes(p, [quais.ce]); await p.keyboard.press(await est(p, `({Q},id)=>Q.mapa.get(id).gabarito==='C'?'e':'c'`, quais.ce)); await p.waitForSelector('.retorno.nao'); t('Certo ou Errado: o gabarito continua só com a palavra', await p.locator('.certa').count() === 0);
// Enter e letras dentro da ficha; Esc devolve o foco
await comFicha([par.a, par.b]); const q0 = await quem(); await p.keyboard.press('Enter'); await p.keyboard.press('b'); await p.waitForTimeout(150);
t('com o foco na ficha, Enter e as letras da questão não agem', await quem() === q0 && await p.locator('.retorno').count() === 1 && await aberta());
const l00 = await menuLargo(); await p.keyboard.press('m'); t('M continua valendo com o foco na ficha', await menuLargo() !== l00, l00); await p.keyboard.press('m'); await p.keyboard.press('Escape'); await p.waitForTimeout(100); t('Esc fecha a ficha', !(await aberta()));
await p.keyboard.press('Enter'); await p.waitForTimeout(200); t('depois do Esc, o Enter vai para a próxima questão', await quem() === par.b);
// aberta com o mouse: ao fechar, o Enter segue para a próxima; aberta pelo teclado: o foco volta ao botão
for (const [nome, fechar] of [['Esc', () => p.keyboard.press('Escape')], ['o ×', () => p.click('#leitura [data-acao=fecha-leitura]')]]) {
  await abrirQuestoes(p, [par.a, par.b]); await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); await p.click('[data-acao=ler]'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); await p.waitForTimeout(250);
  await fechar(); await p.waitForTimeout(100); await p.keyboard.press('Enter'); await p.waitForTimeout(250); t(`ficha aberta com o mouse e fechada com ${nome}: o Enter vai para a próxima questão`, await quem() === par.b && !(await aberta()));
}
await abrirQuestoes(p, [par.a, par.b]); await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); await p.locator('[data-acao=ler]').focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); await p.waitForTimeout(250); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
t('ficha aberta pelo teclado: Esc devolve o foco ao botão', await p.evaluate(() => document.activeElement.dataset.acao) === 'ler' && await quem() === par.a);
// ficha acompanha o assunto
await abrirQuestoes(p, [par.a, par.b, par.outro]); await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); await p.keyboard.press('l'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); await p.evaluate(() => document.getElementById('tela').focus()); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
t('mesmo assunto: a ficha continua aberta na questão seguinte', await quem() === par.b && await aberta());
await p.keyboard.press('Escape'); await p.keyboard.press('a'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); await p.keyboard.press('l'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); await p.evaluate(() => document.getElementById('tela').focus()); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
t('outro assunto: a ficha fecha e o foco vai para a tela', await quem() === par.outro && !(await aberta()) && await p.evaluate(() => document.activeElement.id) === 'tela');
// Enter no × conforme o jeito de chegar nele
const marcas = () => p.evaluate(() => ({ dada: !!document.querySelector('.retorno'), fora: document.querySelectorAll('.alt.fora').length }));
await abrirQuestoes(p, [par.a]); await p.keyboard.press('2'); await p.locator(xis('C')).focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); e = await marcas(); t('Enter no × com o foco vindo do Tab risca, mesmo com escolha feita', !e.dada && e.fora === 1, e);
await abrirQuestoes(p, [par.a]); await p.click(xis('D')); await p.keyboard.press('3'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); t('clique no ×, número, Enter: responde a escolhida', await p.locator(op('C') + '.minha, ' + op('C') + '.gabarito').count() === 1);
await abrirQuestoes(p, [par.a]); await p.click(xis('D')); await p.keyboard.press('c'); await p.keyboard.press('Enter'); await p.waitForSelector('.retorno'); t('clique no ×, letra, Enter: responde a escolhida', await p.locator(op('C') + '.minha, ' + op('C') + '.gabarito').count() === 1);
// filtros mantêm o foco
await p.goto(URL_ + '#/questoes'); await p.waitForSelector('[data-acao=filtro]'); const foco = () => p.evaluate(() => { const a = document.activeElement; return a.tagName + ':' + (a.dataset.campo ? a.dataset.campo + '=' + a.dataset.valor : a.name || a.dataset.acao); });
await p.locator('[data-acao=filtro][data-campo=formato][data-valor=CE]').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150); t('Questões: o chip continua com o foco depois de trocar o filtro', await foco() === 'BUTTON:formato=CE', await foco());
await p.locator('select[name=disciplina]').focus(); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150); t('Questões: o campo continua com o foco e a segunda seta ainda muda o valor', await foco() === 'SELECT:disciplina' && await p.locator('select[name=disciplina]').evaluate(x => x.selectedIndex) === 2, await foco());
await p.goto(URL_ + '#/simulados'); await p.waitForSelector('[data-acao=opcao]'); await p.locator('[data-acao=opcao][data-campo=concurso]').last().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150); t('Simulados: o chip continua com o foco', (await foco()).startsWith('BUTTON:concurso='), await foco());
await p.goto(URL_ + '#/erros'); await p.waitForSelector('[data-acao=novo]'); await est(p, `async({st,Q},id)=>{ const x=Q.mapa.get(id), s=await st.abrirSessao({tipo:'livre',concurso:'comum',formato:'AE',questoes:[id]}); await st.responder({sessao:s,questao:x,resposta:'ABCDE'.replace(x.gabarito,'').charAt(0),chute:false,tempo_seg:5}); }`, par.a); await p.reload(); await p.waitForSelector('select[name=estado]');
await p.locator('select[name=estado]').focus(); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150); t('Erros: o campo continua com o foco', await foco() === 'SELECT:estado', await foco());
// apoio com título em negrito: sem cápsula
await abrirQuestoes(p, [par.apoioTitulo]); e = await css(p, '.apoio strong', 'backgroundColor', 'boxShadow', 'fontWeight', 'marginLeft'); t('negrito dentro do texto de apoio é título: sem cápsula, mantém o peso', /0\)$/.test(e.backgroundColor) && e.boxShadow === 'none' && e.fontWeight === '600' && e.marginLeft === '0px', e);
t('nenhum erro no console (ficha e filtros)', erros.length === 0, erros); await b.close();

// ---------- celular: 390 e 360 px, com toque ----------
for (const width of [390, 360]) {
  ({ b, c, p, erros } = await abrir({ celular: true, escuro: true, ctx: { viewport: { width, height: 780 } } })); await p.addInitScript(() => { localStorage.setItem('menu', 'curto'); localStorage.setItem('larg-leitura', '300'); }); await p.goto(URL_); await p.waitForSelector('.semana');
  const ruins = []; for (const [nome, id] of Object.entries(quais)) { if (!id) continue; await abrirQuestoes(p, [id]); if (await sobra(p) > 0) ruins.push(nome); if (width === 360) await p.screenshot({ path: `${TELAS}questao-cel-${nome}.png` }); } t(`${width}px: nenhuma questão passa da largura da tela`, ruins.length === 0, ruins);
  await abrirQuestoes(p, [quais.citacao]); const cx = await p.locator(xis('A')).boundingBox(); t(`${width}px: área de toque do × com 44px ou mais`, cx.width >= 44 && cx.height >= 44, cx);
  await p.tap(xis('A')); await p.tap(xis('B')); await p.tap(xis('B')); t(`${width}px: tocar no × risca, tocar de novo restaura, sem escolher`, await p.locator('.alt.fora').count() === 1 && await p.locator('.opcao[aria-pressed=true]').count() === 0);
  await p.tap(op('C')); await p.tap('[data-acao=responder]'); await p.waitForSelector('.retorno'); await p.tap('[data-acao=ler]'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); t(`${width}px: leitura em tela cheia e sem borda de arrastar, mesmo com largura guardada`, await larg(p) === width && !(await p.locator('.borda').isVisible()), await larg(p));
  await p.tap('[data-acao=fecha-leitura]'); t(`${width}px: menu recolhido do computador não muda o celular`, !(await p.locator('#lateral').isVisible()) && await p.locator('#barra').isVisible() && await p.locator('#barra a span').first().isVisible()); t(`${width}px: nenhum erro no console`, erros.length === 0, erros); await b.close();
}
// celular: título do texto de apoio preso e alternativa certa de cada formato
for (const width of [390, 360]) {
  ({ b, c, p, erros } = await abrir({ celular: true, escuro: width === 390, ctx: { viewport: { width, height: 780 } } })); await p.goto(URL_); await p.waitForSelector('.semana');
  await abrirQuestoes(p, [longo.id]); await aoMeio(p); await p.waitForTimeout(100); const m = await apoioAgora(p); if (width === 390) await p.screenshot({ path: TELAS + 'questao-cel-apoio-preso.png' }); await p.tap('.apoio summary'); await p.waitForTimeout(200); e = await apoioAgora(p);
  t(width + 'px: título do texto de apoio preso no topo, com 44px ou mais, e um toque fecha e mostra a pergunta', m.topo === 0 && m.porCima && m.opaco && m.alto >= 44 && !e.aberto && e.topo > 0 && e.pergunta < e.janela / 2, [m, e]);
  const tipos = await est(p, `({Q})=>{ const ae=Q.lista.filter(q=>q.formato==='AE'), c=q=>q.alternativas['ABCDE'.indexOf(q.gabarito)], cod=q=>c(q).includes('\`\`\`'); return { codigo:ae.find(cod).id, formula:ae.find(q=>!cod(q)&&q.alternativas.every(a=>/^\\$.*\\$/.test(a))).id, tabela:ae.find(q=>c(q).includes('|---'))?.id, longa:ae.filter(q=>!cod(q)).sort((a,b)=>c(b).length-c(a).length)[0].id }; }`), ruins = [];
  for (const [nome, id] of Object.entries(tipos)) { if (!id) continue; await abrirQuestoes(p, [id]); const g = await est(p, `({Q},id)=>Q.mapa.get(id).gabarito`, id); await p.evaluate(l => document.querySelector('.opcao[data-letra=' + l + ']').click(), 'ABCDE'.replace(g, '')[0]); await p.evaluate(() => document.querySelector('[data-acao=responder]').click()); await p.waitForSelector('.retorno .certa'); await p.waitForTimeout(250);
    const d = await p.evaluate(() => { const a = document.querySelector('.certa'), r = a.getBoundingClientRect(), pai = a.parentElement.getBoundingClientRect(); return { cabe: r.left >= pai.left && r.right <= pai.right, desenho: a.querySelectorAll('pre, table, .katex').length, texto: a.textContent.length }; }); if (await sobra(p) > 0 || !d.cabe || (nome !== 'longa' && !d.desenho) || d.texto < 3) ruins.push([nome, id, d]); if (width === 390) await p.screenshot({ path: `${TELAS}questao-cel-certa-${nome}.png` }); }
  t(width + 'px: a alternativa certa cabe no retorno com código, fórmula, tabela e texto longo', ruins.length === 0, ruins); t(width + 'px: nenhum erro no console (apoio e alternativa certa)', erros.length === 0, erros); await b.close();
}
// ---------- 8. celular: mapa do simulado, contagem, alvos de toque e paisagem ----------
for (const width of [390, 320]) {
  ({ b, c, p, erros } = await abrir({ celular: true, escuro: true, ctx: { viewport: { width, height: 780 } } })); await p.goto(URL_); await p.waitForSelector('.semana');
  const ids = await est(p, `({Q})=>Q.lista.filter(q=>q.formato==='AE'&&q.situacao==='ok'&&!q.reservada).slice(0,40).map(q=>q.id)`); await abrirQuestoes(p, ids, 'simulado');
  const clica = sel => p.evaluate(s => document.querySelector(s).click(), sel); for (let i = 0; i < 3; i++) { await clica(op('B')); await clica('.acoes [data-acao=proxima]'); await p.waitForTimeout(60); }
  const m = await p.locator('.acoes [data-acao=mapa]').evaluate(x => ({ texto: x.textContent, rotulo: x.getAttribute('aria-label'), h: Math.round(x.getBoundingClientRect().height) }));
  t(width + 'px: botão do mapa diz "Mapa · 3/40", numa linha só, com nome acessível, sem passar da tela', m.texto === 'Mapa · 3/40' && m.h <= 56 && /^Mapa/.test(m.rotulo) && await sobra(p) <= 0, [m, await sobra(p)]);
  if (width === 390) {
    await p.goto(URL_ + '#/questoes'); await p.waitForSelector('[data-acao=filtro]'); const cont = await p.locator('.linha.solta > p.cresce').evaluate(x => Math.round(x.getBoundingClientRect().height)); t('390px: a contagem de Questões fica em uma linha só', cont <= 30, cont);
    const chip = await p.locator('.fichas button').first().evaluate(x => Math.round(x.getBoundingClientRect().height)); t('os filtros de Questões continuam com 36px', chip === 36, chip);
    const sid = await abrirQuestoes(p, [par.a, par.b]); await p.evaluate(l => document.querySelector('.opcao[data-letra=' + l + ']').click(), par.gab === 'A' ? 'B' : 'A'); await p.evaluate(() => document.querySelector('[data-acao=responder]').click()); await p.waitForSelector('.retorno.nao');
    const alvos = await p.evaluate(() => ({ chips: [...document.querySelectorAll('.retorno .fichas button')].map(x => Math.round(x.getBoundingClientRect().height)), resumo: Math.round(document.querySelector('.retorno summary').getBoundingClientRect().height) }));
    t('pós-erro: chips de motivo e "Anotar a regra certa" com 44px ou mais', alvos.chips.length > 0 && alvos.chips.every(x => x >= 44) && alvos.resumo >= 44, alvos);
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(250); await p.goto(URL_ + '#/hoje'); await p.goto(URL_ + '#/sessao/' + sid); await p.waitForSelector('#questao'); await p.waitForTimeout(200);
    const pa = await p.evaluate(() => ({ barra: getComputedStyle(document.querySelector('.barra')).display, sair: Math.round(document.querySelector('.sessao-topo .icone').getBoundingClientRect().height), pad: getComputedStyle(document.getElementById('tela')).paddingBottom, acoesFim: Math.round(document.querySelector('.acoes').getBoundingClientRect().bottom - innerHeight) }));
    t('paisagem (844x390): sem barra inferior durante a questão, × de sair no topo, ações coladas embaixo', pa.barra === 'none' && pa.sair >= 44 && pa.acoesFim <= 0 && parseFloat(pa.pad) < 60, pa);
    await p.goto(URL_ + '#/hoje'); await p.waitForSelector('.semana'); t('paisagem: as outras telas mantêm a barra', await p.locator('#barra').isVisible());
  }
  t(width + 'px: nenhum erro no console (mapa e alvos)', erros.length === 0, erros); await b.close();
}

console.log(`\n${ok} ok, ${falhas} falha(s)\ntelas em ${TELAS}`); process.exit(falhas ? 1 : 0);
