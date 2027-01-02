// Ensaio de publicação: um computador e um celular na versão que está no ar (origin/main) recebem a versão desta pasta sem perder resposta.
// Ligue antes o nuvem-de-teste.mjs (recém-aberto: a conta fictícia tem de estar vazia). Uso: node testes/navegador/atualizacao.mjs [pasta com a cópia do banco antigo]
// Sem a cópia do banco antigo, o envio das questões corrigidas não é conferido.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';

const NOVO = resolve(import.meta.dirname, '../..'), TMP = mkdtempSync(join(tmpdir(), 'painel-no-ar-')), VELHO = join(TMP, 'site'), TELAS = mkdtempSync(join(tmpdir(), 'painel-telas-')) + sep;
const BANCO_NOVO = join(NOVO, 'acervo/banco'), BANCO_VELHO = process.argv[2] ? resolve(process.argv[2]) : BANCO_NOVO;
mkdirSync(VELHO); execFileSync('git', ['archive', '--format=tar', '-o', join(TMP, 'site.tar'), 'origin/main'], { cwd: NOVO }); execFileSync('tar', ['-xf', 'site.tar', '-C', 'site'], { cwd: TMP });

// um endereço só, que troca de versão no meio do teste, como o site faz ao publicar
let noAr = { site: VELHO, banco: BANCO_VELHO };
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const servidor = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html', doBanco = /^acervo[\\/]banco[\\/]/.test(p), base = doBanco ? noAr.banco : noAr.site, arq = join(base, doBanco ? p.slice(13) : p);
  let info; try { info = statSync(arq); } catch { /* não existe */ }
  if (!arq.startsWith(base + sep) || !info?.isFile()) { res.writeHead(404); return res.end('não encontrado'); }
  res.writeHead(200, { 'Content-Type': TIPOS[extname(arq)] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': 'no-cache' }); createReadStream(arq).pipe(res);
});
await new Promise(ok => servidor.listen(8322, '127.0.0.1', ok));

const U = 'http://localhost:8322/', NUVEM = 'http://127.0.0.1:54321', pausa = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, falhas = 0; const t = (nome, certo, x = '') => { certo ? ok++ : falhas++; console.log((certo ? 'ok     ' : 'FALHA  ') + nome + (certo ? '' : '  -> ' + JSON.stringify(x))); };
const espera = async (fn, ms = 20000) => { const fim = Date.now() + ms; while (Date.now() < fim) { try { if (await fn()) return true; } catch { /* página recarregando */ } await pausa(200); } return false; };
const est = (p, fn, a) => p.evaluate(`(async()=>{ const {Q,C}=await import('./js/dados/conteudo.js'); const st=await import('./js/estado.js'); return (${fn})({Q,C,E:st.E,st}, ${JSON.stringify(a ?? null)}); })()`);
const avisos = p => p.locator('#avisos').innerText().catch(() => ''), guardado = async p => { let v = ''; await espera(async () => v = await p.evaluate(async () => (await caches.keys()).join(' '))); return v; };
const questoes = dir => { const m = new Map(); for (const d of readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) for (const f of readdirSync(join(dir, d.name))) for (const q of JSON.parse(readFileSync(join(dir, d.name, f), 'utf8')).questoes) m.set(q.id, JSON.stringify(q)); return m; };
const antes = questoes(BANCO_VELHO), depois = questoes(BANCO_NOVO), mudou = [...depois.keys()].filter(id => antes.get(id) !== depois.get(id)), indice = dir => JSON.parse(readFileSync(join(dir, 'indice.json'), 'utf8')), arquivos = dir => indice(dir).arquivos.length + 1, novas = mudou.filter(id => !antes.has(id));
console.log(`${mudou.length} questões diferentes entre os dois bancos, ${novas.length} delas novas`);
const naConta = async () => (await (await fetch(NUVEM + '/teste')).json()).arquivos.filter(x => x.includes('22222222') && x.includes('/banco/')).length;
async function aparelho(ctx, semPasta) {
  const b = await chromium.launch({ channel: 'chrome', args: ['--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] }), c = await b.newContext({ locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', ...ctx });
  if (semPasta) await c.route(U + 'acervo/**', r => r.fulfill({ status: 404 }));
  // guarda todo aviso que aparecer: o do envio das questões sai antes ou depois da atualização do app, conforme o que terminar primeiro
  await c.addInitScript(() => addEventListener('DOMContentLoaded', () => { const el = document.getElementById('avisos'); if (el) new MutationObserver(() => { const x = el.innerText.trim(); if (x) localStorage.setItem('teste-avisos', (localStorage.getItem('teste-avisos') || '') + ' | ' + x); }).observe(el, { childList: true, subtree: true }); }));
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto(U + '#/ajustes'); await p.waitForSelector('[name=url],[name=senha]'); if (!(await p.locator('[name=url]').count())) await p.click('[data-acao=trocar-projeto]');
  await p.fill('[name=url]', NUVEM); await p.fill('[name=chave]', 'sb_publishable_teste'); await p.click('text=Conectar'); await p.waitForSelector('[name=senha]'); await p.fill('[name=email]', 'outro@teste.local'); await p.fill('[name=senha]', 'senha-certa'); await p.click('form[data-envia=entrar] button.cheio'); await p.waitForSelector('[data-acao=sincronizar]');
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); return { b, c, p, erros };
}

// 1. os dois aparelhos como estão hoje
const pc = await aparelho({ viewport: { width: 1366, height: 768 } }); t('hoje: o banco do computador está na conta', await espera(async () => await naConta() === arquivos(BANCO_VELHO)), await naConta());
const cel = await aparelho({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, true); t('hoje: o celular tem o banco inteiro', await espera(() => est(cel.p, `({Q},n)=>Q.lista.length===n`, antes.size))); await pausa(2500);
const emAmbos = [...depois.keys()].filter(id => antes.has(id) && JSON.parse(depois.get(id)).formato === 'AE'), corrigidas = emAmbos.filter(id => antes.get(id) !== depois.get(id)), ids = (corrigidas.length > 2 ? corrigidas : emAmbos).slice(0, 3);
await est(cel.p, `async({st,Q},ids)=>{ const s=await st.abrirSessao({tipo:'treino',concurso:'comum',formato:'AE',questoes:ids}); for(const id of ids.slice(0,2)) await st.responder({sessao:s,questao:Q.mapa.get(id),resposta:'ABCDE'.replace(Q.mapa.get(id).gabarito,'')[0],chute:false,tempo_seg:9}); await st.sincronizar(); }`, ids); t('hoje: duas respostas do celular subiram', await est(cel.p, `({E})=>E.tentativas.size===2&&E.pendentes===0`));
const appPc = await guardado(pc.p), appCel = await guardado(cel.p), sessao = await est(cel.p, `({E})=>[...E.sessoes.keys()][0]`);

// 2. publicou
noAr = { site: NOVO, banco: BANCO_NOVO };
for (const [nome, { p }, app] of [['computador', pc, appPc], ['celular', cel, appCel]]) {
  await p.goto('about:blank'); await p.goto(U); await p.waitForSelector('#tela h1', { state: 'attached' }); t(nome + ': oferece a versão nova', await espera(async () => /versão nova/.test(await avisos(p))), await avisos(p));
  if (nome === 'computador' && mudou.length) { t('computador: as questões novas e corrigidas sobem sozinhas', await espera(async () => (await est(p, `()=>self.Base.ler('meta','banco_enviado')`)).endsWith(indice(BANCO_NOVO).versao)) && await naConta() === arquivos(BANCO_NOVO), await naConta()); await pausa(1200); t('computador: o botão Atualizar continua na tela depois do envio', /versão nova/.test(await avisos(p)), await avisos(p)); }
  await p.screenshot({ path: `${TELAS}${nome}-versao-nova.png` }); let cargas = 0; const conta = () => cargas++; p.on('load', conta); await p.evaluate(() => { self.daAntiga = 1; }); await p.click('#avisos button'); t(nome + ': ficou na versão nova', await espera(async () => { const v = await guardado(p); return v && v !== app && await p.evaluate(() => !self.daAntiga) && await p.locator('.semana').count() === 1; })); await pausa(1500); p.off('load', conta); t(nome + ': a página recarrega uma vez só', cargas === 1, cargas);
  if (nome === 'computador' && mudou.length) { const jaDisse = () => p.evaluate(() => localStorage.getItem('teste-avisos') || ''); t('computador: avisa uma vez que as questões já estão na conta', await espera(async () => /já estão na sua conta/.test(await jaDisse())), await jaDisse()); await p.screenshot({ path: TELAS + 'computador-questoes-na-conta.png' }); }
}
t('celular: as questões ficaram iguais às do computador', await espera(async () => (await est(cel.p, `({Q},ids)=>ids.map(id=>JSON.stringify(Q.mapa.get(id)))`, mudou)).every((x, i) => x === depois.get(mudou[i]))), mudou.length);
t('celular: nenhuma resposta se perdeu', await est(cel.p, `({E,Q},n)=>E.tentativas.size===2&&E.erros.size===2&&E.pendentes===0&&Q.lista.length===n`, depois.size)); await est(pc.p, `({st})=>st.sincronizar()`); t('computador: tem as respostas do celular', await est(pc.p, `({E})=>E.tentativas.size===2`));
await cel.p.goto(U + '#/sessao/' + sessao); await cel.p.waitForSelector('#questao'); await cel.p.evaluate(l => document.querySelector('.opcao[data-letra=' + l + ']').click(), 'ABCDE'.replace(JSON.parse(depois.get(ids[2])).gabarito, '')[0]); await cel.p.tap('[data-acao=responder]'); await cel.p.waitForSelector('.retorno'); t('celular: a sessão começada na versão antiga continua', await est(cel.p, `({E})=>E.tentativas.size===3`));
await cel.c.setOffline(true); await cel.p.reload(); await cel.p.waitForSelector('#questao, .placar'); t('celular: a versão nova abre sem internet', await est(cel.p, `({Q,E},n)=>Q.lista.length===n&&E.tentativas.size===3`, depois.size));
t('nenhuma exceção nos dois', !pc.erros.length && !cel.erros.length, [pc.erros, cel.erros]);
await pc.b.close(); await cel.b.close(); servidor.close(); rmSync(TMP, { recursive: true, force: true }); console.log(`\n${ok} ok, ${falhas} falha(s). Telas em ${TELAS}`); process.exit(falhas ? 1 : 0);
