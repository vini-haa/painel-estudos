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
let { b, c, p, erros } = await abrir({ escuro: true }); await p.goto(URL_); await p.waitForSelector('.bloco');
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
await abrirQuestoes(p, [quais.ce]); t('Certo/Errado não tem ×', await p.locator('.trio').count() === 1 && await p.locator('.risca').count() === 0);

// simulado: as riscadas ficam no rascunho deste aparelho
const sim = await abrirQuestoes(p, [quais.citacao, quais.sub], 'simulado'); await p.click(xis('A')); await p.click(op('B')); await p.click(xis('D')); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150);
t('simulado: ao voltar, riscadas e escolha continuam', await p.locator('.alt.fora').count() === 2 && await apertada(p, op('B')) === 'true' && await p.locator('.trilho i.dada').count() === 1);
await p.reload(); await p.waitForSelector('.opcoes'); await p.waitForTimeout(200); t('simulado: depois de recarregar também', await p.locator('.alt.fora').count() === 2 && await apertada(p, op('B')) === 'true');
await p.keyboard.press('ArrowRight'); await p.waitForTimeout(100); await p.click('.acoes [data-acao=entregar]'); await p.click('.acoes [data-acao=entregar]'); await p.waitForSelector('.placar'); const ent = await est(p, `({E},s)=>[...E.tentativas.values()].filter(t=>t.sessao_id===s).map(t=>t.resposta)`, sim); t('entrega só as escolhidas', ent.length === 2 && ent.filter(Boolean).join() === 'B', ent);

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

// ---------- celular: 390 e 360 px, com toque ----------
for (const width of [390, 360]) {
  ({ b, c, p, erros } = await abrir({ celular: true, escuro: true, ctx: { viewport: { width, height: 780 } } })); await p.addInitScript(() => { localStorage.setItem('menu', 'curto'); localStorage.setItem('larg-leitura', '300'); }); await p.goto(URL_); await p.waitForSelector('.bloco');
  const ruins = []; for (const [nome, id] of Object.entries(quais)) { if (!id) continue; await abrirQuestoes(p, [id]); if (await sobra(p) > 0) ruins.push(nome); if (width === 360) await p.screenshot({ path: `${TELAS}questao-cel-${nome}.png` }); } t(`${width}px: nenhuma questão passa da largura da tela`, ruins.length === 0, ruins);
  await abrirQuestoes(p, [quais.citacao]); const cx = await p.locator(xis('A')).boundingBox(); t(`${width}px: área de toque do × com 44px ou mais`, cx.width >= 44 && cx.height >= 44, cx);
  await p.tap(xis('A')); await p.tap(xis('B')); await p.tap(xis('B')); t(`${width}px: tocar no × risca, tocar de novo restaura, sem escolher`, await p.locator('.alt.fora').count() === 1 && await p.locator('.opcao[aria-pressed=true]').count() === 0);
  await p.tap(op('C')); await p.tap('[data-acao=responder]'); await p.waitForSelector('.retorno'); await p.tap('[data-acao=ler]'); await p.waitForSelector('#leitura:not([hidden]) .corpo'); t(`${width}px: leitura em tela cheia e sem borda de arrastar, mesmo com largura guardada`, await larg(p) === width && !(await p.locator('.borda').isVisible()), await larg(p));
  await p.tap('[data-acao=fecha-leitura]'); t(`${width}px: menu recolhido do computador não muda o celular`, !(await p.locator('#lateral').isVisible()) && await p.locator('#barra').isVisible() && await p.locator('#barra a span').first().isVisible()); t(`${width}px: nenhum erro no console`, erros.length === 0, erros); await b.close();
}
console.log(`\n${ok} ok, ${falhas} falha(s)\ntelas em ${TELAS}`); process.exit(falhas ? 1 : 0);
