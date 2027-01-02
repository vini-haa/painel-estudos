// Abre o painel no Chrome deste computador. Antes: npm i --no-save playwright-core e node ferramentas/servir.mjs
import { chromium } from 'playwright-core';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export const URL_ = process.env.PAINEL || 'http://localhost:8321/', TELAS = mkdtempSync(join(tmpdir(), 'painel-telas-')) + '/';
// O config.js aponta para o Supabase de verdade: nos testes o endereço dele não existe, nem para o service worker. Só publicado.mjs usa real:true.
export async function abrir({ celular=false, escuro=false, real=false, ctx={} }={}) {
  const b=await chromium.launch({channel:'chrome', args: real ? [] : ['--host-resolver-rules=MAP *.supabase.co ~NOTFOUND']});
  const c=await b.newContext({ locale:'pt-BR', timezoneId:'America/Sao_Paulo', colorScheme:escuro?'dark':'light', ...(celular?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1366,height:860}}), ...ctx });
  const p=await c.newPage(); const erros=[]; p.on('console',m=>{ if(['error','warning'].includes(m.type())) erros.push(m.type()+': '+m.text().slice(0,300)); }); p.on('pageerror',e=>erros.push('EXCEÇÃO: '+e.message+' '+(e.stack||'').split('\n')[1])); p.on('requestfailed', r => { const m = r.failure()?.errorText || ''; if (m !== 'net::ERR_ABORTED') erros.push('falhou: ' + r.url() + ' ' + m); });   // ABORTED: a página foi trocada antes de o pedido terminar
  for (const gesto of ['click', 'tap']) { const faz = p[gesto].bind(p); p[gesto] = async (sel, o) => { if (/acao=.?(seguir|ler)(?![a-z])/.test(sel)) await p.waitForTimeout(430); return faz(sel, o); }; }   // entre responder e tocar no botão seguinte, gente leva um instante; o app ignora o toque duplo
  return { b,c,p,erros };
}

export const pausa = ms => new Promise(r => setTimeout(r, ms));
/** Repete até dar certo ou acabar o tempo. */
export const espera = async (fn, ms = 15000) => { const fim = Date.now() + ms; while (Date.now() < fim) { try { if (await fn()) return true; } catch { /* página recarregando */ } await pausa(120); } return false; };
/** Abre o app numa data e numa tela. est: roda com os módulos do app; outra: segunda janela do mesmo navegador; rede: liga ou corta a internet. */
export async function abrirEm({ largura = 1366, quando = '2027-01-09T10:00:00-03:00', rota = '#/hoje' } = {}) {
  const x = await abrir({ celular: largura < 900, ...(largura < 900 ? { ctx: { viewport: { width: largura, height: 844 } } } : {}) }), { c, p } = x; await p.clock.install({ time: new Date(quando) });
  const pronto = q => q.waitForFunction(() => document.querySelector('.semana, #questao, .placar, #tela h1, #tela .vazio') && !/Abrindo|Guardando as quest/.test(document.getElementById('tela')?.innerText || ''), null, { timeout: 60000 }); await p.goto(URL_ + rota); await pronto(p);
  return { ...x, U: URL_, rede: ligada => c.setOffline(!ligada), fechar: () => x.b.close(), outra: async r => { const q = await c.newPage(); await q.goto(URL_ + r); await pronto(q); return q; },
    est: (fn, a) => p.evaluate(`(async()=>{ const {Q,C}=await import('./js/dados/conteudo.js'), st=await import('./js/estado.js'), pl=await import('./js/plano.js'); return (${fn})({Q,C,E:st.E,st,pl}, ${JSON.stringify(a ?? null)}); })()`) };
}
