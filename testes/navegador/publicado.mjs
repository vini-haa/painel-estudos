// Confere o site publicado como um celular novo o vê, falando com o Supabase de verdade, sem entrar em conta nenhuma.
// Uso: node testes/navegador/publicado.mjs [endereço]. Rode alguns minutos depois do push.
import { abrir, TELAS } from './base.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const U = process.argv[2] || 'https://vini-haa.github.io/painel-estudos/', RAIZ = new URL('../../', import.meta.url);
let ok = 0, falhas = 0; const t = (n, c, x = '') => { c ? ok++ : falhas++; console.log((c ? 'ok     ' : 'FALHA  ') + n + (c ? '' : '  -> ' + JSON.stringify(x).slice(0, 900))); };
const pega = c => fetch(U + c, { cache: 'no-store' });
const espera = async (fn, ms = 30000) => { const f = Date.now() + ms; while (Date.now() < f) { if (await fn()) return true; await new Promise(r => setTimeout(r, 300)); } return false; };

// 1. o que está no ar é o que está nesta pasta
const daqui = readFileSync(new URL('sw-lista.js', RAIZ), 'utf8'), dela = await (await pega('sw-lista.js')).text(); t('a versão publicada é a desta pasta', daqui === dela, [daqui.slice(0, 90), dela.slice(0, 90)]);
const LISTA = JSON.parse(daqui.match(/self\.LISTA = (.*);/)[1]), ruins = [], fila = [...LISTA];
await Promise.all([...Array(8)].map(async () => { while (fila.length) { const [c, h] = fila.pop(), r = await pega(c); if (!r.ok || createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex').slice(0, 12) !== h) ruins.push(c + ' ' + r.status); } }));
t(`os ${LISTA.length} arquivos do app chegam inteiros`, !ruins.length, ruins);

// 2. nada da pasta privada está no ar
const privados = ['acervo/banco/indice.json', 'acervo/banco/portugues/fgv.json', 'acervo/lotes/questoes.json', 'acervo/reservas.json', 'acervo/bruto/ajustes.json', 'acervo/ineditas/conferir.py', 'acervo/fichas/portugues.coesao.json', 'acervo/fichas/oficina/portugues.coesao.json'], vazou = [];
for (const c of privados) { const r = await pega(c); if (r.status !== 404) vazou.push(c + ' ' + r.status); } t('questões e provas não estão no site', !vazou.length, vazou);

// 3. celular novo
const { b, c, p, erros } = await abrir({ celular: true, real: true }); await p.goto(U); await p.waitForSelector('#tela .nota-aviso', { timeout: 30000 });
t('sem login, avisa que falta o banco de questões', /ainda não está neste aparelho/.test(await p.locator('#tela').innerText())); await p.screenshot({ path: TELAS + 'publicado-hoje.png' });
await p.goto(U + '#/ajustes'); await p.waitForSelector('[name=senha]'); t('Ajustes já mostra o login, sem pedir endereço nem chave', await p.locator('[name=url]').count() === 0); await p.screenshot({ path: TELAS + 'publicado-ajustes.png' });
await p.fill('[name=email]', 'ninguem@example.com'); await p.fill('[name=senha]', 'senha-errada'); await p.click('form[data-envia=entrar] button.cheio'); t('o Supabase responde: login errado é recusado com mensagem clara', await espera(async () => /E-mail ou senha não conferem/.test(await p.locator('#avisos').innerText()), 15000), await p.locator('#avisos').innerText());
const n = () => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(), k = (await caches.keys()).filter(x => x.startsWith('painel-')); return r?.active && k.length ? (await (await caches.open(k.at(-1))).keys()).length : 0; });
t('modo offline instalado com todos os arquivos', await espera(async () => await n() === LISTA.length), await n());
await p.reload(); await p.waitForSelector('#tela .cab', { state: 'attached' }); await c.setOffline(true); await p.goto(U + '#/hoje'); await p.reload(); await p.waitForSelector('#tela .cab', { state: 'attached' }); await p.goto(U + '#/ler/lgpd/art-7'); await p.waitForSelector('#doc'); t('abre e mostra a LGPD sem internet', /consentimento/.test(await p.locator('#doc').innerText())); await p.goto(U + '#/ler/ficha-protecao-de-dados/lgpd-conceitos'); await p.waitForSelector('#doc .fx'); t('a ficha em dois níveis abre sem internet, com as pegadinhas à vista', await p.locator('#doc .banca li').count() >= 3 && await p.locator('#doc .dobra[open]').count() === 0); await c.setOffline(false);
const man = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]').href, m = await (await fetch(l)).json(); return { inicio: new URL(m.start_url, l).href, escopo: new URL(m.scope, l).href, icones: (await Promise.all(m.icons.map(i => fetch(new URL(i.src, l))))).every(r => r.ok) }; }); t('instalável: início, escopo e ícones certos', man.inicio === U + '#/hoje' && man.escopo === U && man.icones, man);
const er = erros.filter(e => !/status of 400|ERR_INTERNET_DISCONNECTED/.test(e)); t('nenhum erro no console', !er.length, er);
await b.close(); console.log(`\n${ok} ok, ${falhas} falha(s). Telas em ${TELAS}`); process.exit(falhas ? 1 : 0);
