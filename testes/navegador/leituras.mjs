// Leitura sob demanda: do erro até a explicação, na ficha e na lei, em tela de computador e de celular.
// Uso: node testes/navegador/leituras.mjs (com node ferramentas/servir.mjs ligado)
import { abrir, URL_, TELAS } from './base.mjs';
let ok = 0, falhas = 0; const t = (n, c, x = '') => { c ? ok++ : falhas++; console.log((c ? 'ok     ' : 'FALHA  ') + n + (c ? '' : '  -> ' + JSON.stringify(x).slice(0, 900))); };
const est = (p, fn, a) => p.evaluate(`(async()=>{ const {Q,C}=await import('./js/dados/conteudo.js'); const st=await import('./js/estado.js'); return (${fn})({Q,C,E:st.E,st}, ${JSON.stringify(a ?? null)}); })()`);
/** Abre um treino com uma questão do tópico e erra de propósito. */
async function errar(p, topico, filtro = 'true') {
  const id = await est(p, `async({Q,st},top)=>{ const q=Q.lista.find(q=>q.topico===top&&q.formato==='CE'&&q.situacao==='ok'&&!q.reservada&&(${filtro})); const s=await st.abrirSessao({tipo:'livre',concurso:'comum',formato:'CE',questoes:[q.id]}); location.hash='#/sessao/'+s.id; return q.id; }`, topico);
  await p.waitForSelector('.trio'); const g = await est(p, '({Q},id)=>Q.mapa.get(id).gabarito', id); await p.click(`.trio [data-letra=${g === 'C' ? 'E' : 'C'}]`); await p.waitForSelector('.retorno.nao'); return id;
}
const larguraOk = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

// ---------- computador ----------
let { b, c, p, erros } = await abrir({ ctx: { permissions: ['clipboard-read', 'clipboard-write'] } }); await p.goto(URL_); await p.waitForSelector('.semana');
await errar(p, 'banco-dados/sql-consultas'); t('errou SQL: um botão só leva à ficha', await p.locator('[data-acao=explicar]').count() === 0 && await p.locator('[data-acao=ler]').count() === 1);
await p.click('[data-acao=ler]'); await p.waitForSelector('#leitura .alvo details.explica'); await p.waitForTimeout(400);
t('Ler agora abre a ficha com a explicação do assunto já aberta, e só ela', await p.locator('#leitura details.explica[open]').count() === 1 && await p.locator('#leitura .alvo details.explica[open]').count() === 1); t('a explicação tem o exemplo do NULL', /não sei/.test(await p.locator('#leitura .alvo .explica').innerText())); await p.screenshot({ path: TELAS + 'pc-explica.png' });
const per = p.locator('#leitura .alvo .pergunta').first(); t('a resposta do Teste-se começa escondida', !await per.locator('p').isVisible()); await per.locator('summary').click(); t('e aparece ao tocar', await per.locator('p').isVisible()); await p.keyboard.press('Escape');
await p.click('[data-acao=perguntar]'); await p.waitForSelector('.aviso'); const txt = await p.evaluate(() => navigator.clipboard.readText()); t('Perguntar a uma IA copia questão, resposta e gabarito', /Questão/.test(txt) && /Gabarito oficial: (Certo|Errado)/.test(txt) && /Minha resposta: (Certo|Errado)/.test(txt) && /Bancos de dados e SQL/.test(txt) && !/undefined|\*\*|__|\[object/.test(txt), txt);
await errar(p, 'protecao-de-dados/lgpd-bases-legais', "q.refs[0]?.ancora.startsWith('art-8')"); t('errou LGPD: além da lei, há o botão da explicação', await p.locator('[data-acao=explicar]').count() === 1 && await p.locator('[data-acao=ler]').count() === 1);
await p.click('[data-acao=ler]'); await p.waitForSelector('#leitura .norma .alvo'); const idAlvo = await p.locator('#leitura .norma .alvo').getAttribute('id'); t('Ler agora abre a lei no artigo', idAlvo.startsWith('d-art-8'), idAlvo); const at = p.locator('#leitura .atalho a[data-topico="protecao-de-dados/lgpd-bases-legais"]'); t('a lei tem atalho para a explicação', await at.count() === 1); await at.click(); await p.waitForSelector('#leitura .ficha .alvo details.explica[open]'); t('o atalho troca a leitura sem sair da questão', /sessao/.test(await p.evaluate(() => location.hash)) && /com base em quê/.test(await p.locator('#leitura .alvo .explica').innerText())); await p.keyboard.press('Escape');
await p.click('[data-acao=explicar]'); await p.waitForSelector('#leitura .ficha .alvo details.explica[open]'); t('Entender o assunto abre a explicação direto', true); await p.keyboard.press('Escape');
await errar(p, 'banco-dados/transacoes-indices'); t('assunto ainda sem explicação: nada muda', await p.locator('[data-acao=explicar]').count() === 0); await p.click('[data-acao=ler]'); await p.waitForSelector('#leitura .alvo'); t('a ficha abre só com o resumo', await p.locator('#leitura .alvo details.explica').count() === 0); await p.keyboard.press('Escape');
await p.goto(URL_ + '#/ler/lgpd'); await p.waitForSelector('.norma .atalho a'); await p.click('.norma .atalho a[data-topico="protecao-de-dados/lgpd-bases-legais"]'); await p.waitForSelector('.ficha details.explica[open]'); t('na página inteira, o atalho vai para a ficha', /ler\/ficha-protecao-de-dados\/lgpd-bases-legais/.test(await p.evaluate(() => location.hash)));
await p.click('[data-topico="protecao-de-dados/lgpd-bases-legais"][data-acao=treinar]'); await p.waitForSelector('.trio, .opcoes'); t('Questões deste assunto traz só ele', await est(p, `({E,Q})=>{const s=E.sessoes.get(location.hash.split('/')[2]);return s.questoes.length>5&&s.questoes.every(id=>Q.mapa.get(id).topico==='protecao-de-dados/lgpd-bases-legais');}`));
t('nenhum erro no console', !erros.length, erros); await b.close();

// ---------- celular ----------
({ b, c, p, erros } = await abrir({ celular: true, ctx: { viewport: { width: 360, height: 740 } } })); await p.addInitScript(() => { navigator.share = async d => { self.compartilhado = d.text; }; }); await p.goto(URL_); await p.waitForSelector('.semana');
await errar(p, 'banco-dados/modelagem-dimensional'); await p.waitForTimeout(300); await p.screenshot({ path: TELAS + 'cel-errou.png' }); await p.click('[data-acao=perguntar]'); await p.waitForFunction(() => self.compartilhado); t('no celular, abre a lista de apps para compartilhar', /Gabarito oficial/.test(await p.evaluate(() => self.compartilhado)));
await p.click('[data-acao=ler]'); await p.waitForSelector('#leitura .alvo details.explica[open]'); await p.waitForTimeout(400); await p.screenshot({ path: TELAS + 'cel-explica-1.png' }); const corpo = p.locator('#leitura .corpo'); t('a leitura não estoura a largura', await corpo.evaluate(e => e.scrollWidth <= e.clientWidth + 1), await corpo.evaluate(e => [e.scrollWidth, e.clientWidth]));
for (const n of [2, 3, 4]) { await corpo.evaluate(e => { e.scrollTop += e.clientHeight - 60; }); await p.waitForTimeout(150); await p.screenshot({ path: TELAS + `cel-explica-${n}.png` }); } await p.click('[data-acao=fecha-leitura]');
await p.goto(URL_ + '#/ler/ficha-banco-dados/sql-consultas'); await p.waitForSelector('#doc details.explica[open]'); t('página inteira cabe em 360 px', await larguraOk(p)); await p.waitForTimeout(300); await p.screenshot({ path: TELAS + 'cel-ficha.png' });
// tabela que pede rolagem lateral esconde coluna: nas explicações, todas têm de caber
const explicadas = await est(p, `({C})=>C.catalogo.documentos.filter(d=>d.tipo==='ficha').flatMap(d=>(d.explicadas||[]).map(a=>[d.id,a]))`), largas = [];
for (const [d, a] of explicadas) { await p.goto(`${URL_}#/ler/${d}/${a}`); await p.waitForSelector(`#d-${a} details.explica[open]`); await p.waitForTimeout(120); largas.push(...(await p.evaluate(id => [...document.querySelectorAll(`#d-${id} details.explica .rola, #d-${id} details.explica pre`)].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => `${x.innerText.trim().slice(0, 45).replace(/\s+/g, ' ')} (${x.scrollWidth - x.clientWidth} px)`), a)).map(x => `${a}: ${x}`)); }
t(`tabelas e códigos das ${explicadas.length} explicações cabem em 360 px`, !largas.length, largas);
t('nenhum erro no console no celular', !erros.length, erros); await b.close();
console.log(`\n${ok} ok, ${falhas} falha(s). Telas em ${TELAS}`); process.exit(falhas ? 1 : 0);
