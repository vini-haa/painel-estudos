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
  return { b,c,p,erros };
}
