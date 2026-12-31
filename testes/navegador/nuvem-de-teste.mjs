// Supabase de teste, só nesta máquina: Postgres real + PostgREST oficial + login e arquivos simulados. Serve ao sincronia.mjs.
// Antes, na raiz do projeto: npm i --no-save --no-package-lock --ignore-scripts embedded-postgres pg playwright-core
// e o PostgREST 16.8 para Windows (github.com/PostgREST/postgrest/releases) descompactado em ./postgrest/bin. Rode da raiz: node testes/navegador/nuvem-de-teste.mjs
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { createServer } from 'node:http';
import { createHmac, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';

const SEG = 'segredo-de-teste-com-mais-de-32-caracteres!!', PROJ = new URL('../../supabase/', import.meta.url);
const UID = '11111111-1111-4111-8111-111111111111', OUTRO = '22222222-2222-4222-8222-222222222222', CHAVE = 'sb_publishable_teste';
rmSync('./dados-pg', { recursive: true, force: true });
const banco = new EmbeddedPostgres({ databaseDir: './dados-pg', user: 'postgres', password: 'postgres', port: 55432, persistent: false, initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog() {}, onError() {} });
await banco.initialise(); await banco.start();
const cli = new pg.Client({ host: '127.0.0.1', port: 55432, user: 'postgres', password: 'postgres', database: 'postgres' }); await cli.connect();
await cli.query(`
 create role anon nologin noinherit; create role authenticated nologin noinherit; create role service_role nologin noinherit bypassrls;
 create role authenticator login password 'x' noinherit; grant anon, authenticated, service_role to authenticator;
 create schema auth; create table auth.users(id uuid primary key); insert into auth.users values ('${UID}'),('${OUTRO}');
 create function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
 grant usage on schema auth, public to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated;
 create schema storage; create table storage.buckets(id text primary key, name text, public boolean); create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner_id text);
 create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
 alter table storage.objects enable row level security;`);
for (const f of ['1-tabelas.sql', '2-arquivos.sql']) await cli.query(readFileSync(new URL(f, PROJ), 'utf8'));
const v = (await cli.query('select version()')).rows[0].version.split(' ').slice(0, 2).join(' ');
const pr = spawn('./postgrest/bin/postgrest.exe', [], { env: { ...process.env, PATH: process.cwd() + '\\node_modules\\@embedded-postgres\\windows-x64\\native\\bin;' + process.env.PATH, PGRST_DB_URI: 'postgres://authenticator:x@127.0.0.1:55432/postgres', PGRST_DB_SCHEMAS: 'public', PGRST_DB_ANON_ROLE: 'anon', PGRST_JWT_SECRET: SEG, PGRST_SERVER_PORT: '55433', PGRST_SERVER_HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let logPr = ''; pr.stdout.on('data', d => logPr += d); pr.stderr.on('data', d => logPr += d);

const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const jwt = (uid, seg) => { const c = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ role: 'authenticated', sub: uid, exp: Math.floor(Date.now() / 1000) + seg }); return c + '.' + createHmac('sha256', SEG).update(c).digest('base64url'); };
const ler = t => { try { const [h, p, s] = t.split('.'); if (createHmac('sha256', SEG).update(h + '.' + p).digest('base64url') !== s) return null; const d = JSON.parse(Buffer.from(p, 'base64url')); return d.exp > Date.now() / 1000 ? d.sub : null; } catch { return null; } };
// cdn: pior caso do cache do Supabase. Um endereço já baixado continua entregando a cópia antiga depois de o arquivo ser trocado.
const renovar = new Map(), arquivos = new Map(), cdn = new Map(); let vida = 3600; const conta = { login: 0, renovacao: 0, rest: 0, recusas: 0, envios: 0 };
const servidor = createServer(async (req, res) => {
  const cors = { 'Access-Control-Allow-Origin': req.headers.origin || '*', 'Access-Control-Allow-Headers': '*, authorization, apikey, content-type, prefer, x-upsert', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS' };
  const fim = (s, o, h = {}) => { res.writeHead(s, { 'Content-Type': 'application/json', ...cors, ...h }); res.end(o === undefined ? '' : Buffer.isBuffer(o) ? o : JSON.stringify(o)); };
  if (req.method === 'OPTIONS') return fim(204);
  const pedacos = []; for await (const c of req) pedacos.push(c); const corpo = Buffer.concat(pedacos), u = new URL(req.url, 'http://x'), token = (req.headers.authorization || '').replace('Bearer ', '');
  if (u.pathname === '/teste') { if (u.searchParams.has('vida')) vida = +u.searchParams.get('vida'); return fim(200, { conta, linhas: Object.fromEntries(await Promise.all(['sessoes', 'tentativas', 'erros', 'revisoes', 'discursivas', 'ajustes'].map(async t => [t, (await cli.query(`select count(*)::int n from public.${t}`)).rows[0].n]))), arquivos: [...arquivos.keys()] }); }
  if (u.pathname === '/teste/sql') { try { return fim(200, (await cli.query(corpo.toString())).rows); } catch (e) { return fim(400, { message: e.message }); } }
  if (req.headers.apikey !== CHAVE) return fim(401, { message: 'Invalid API key' });
  if (u.pathname === '/auth/v1/token') {
    const d = JSON.parse(corpo), tipo = u.searchParams.get('grant_type'); let uid;
    if (tipo === 'password') { conta.login++; uid = { 'pessoa@teste.local:senha-certa': UID, 'outro@teste.local:senha-certa': OUTRO }[d.email + ':' + d.password]; if (!uid) return fim(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' }); }
    else { conta.renovacao++; uid = renovar.get(d.refresh_token); if (!uid) { conta.recusas++; return fim(400, { error_code: 'refresh_token_already_used', msg: 'Invalid Refresh Token: Already Used' }); } renovar.delete(d.refresh_token); }
    const r = randomUUID(); renovar.set(r, uid); return fim(200, { access_token: jwt(uid, vida), token_type: 'bearer', expires_in: vida, refresh_token: r, user: { id: uid, email: uid === UID ? 'pessoa@teste.local' : 'outro@teste.local' } });
  }
  if (u.pathname === '/auth/v1/logout') return fim(204);
  if (u.pathname.startsWith('/rest/v1/')) {
    conta.rest++; const h = { ...(token ? { Authorization: 'Bearer ' + token } : {}) }; for (const k of ['content-type', 'prefer', 'accept']) if (req.headers[k]) h[k] = req.headers[k];
    const r = await fetch('http://127.0.0.1:55433/' + u.pathname.slice(9) + u.search, { method: req.method, headers: h, body: ['GET', 'HEAD'].includes(req.method) ? undefined : corpo }); const x = Buffer.from(await r.arrayBuffer()); if (r.status >= 400) conta.recusas++;
    return fim(r.status, x);
  }
  if (u.pathname.startsWith('/storage/v1/object/')) {
    const uid = ler(token), c = decodeURIComponent(u.pathname.slice(19)); if (!uid) return fim(400, { statusCode: '403', error: 'Unauthorized', message: 'jwt expired' });
    if (c === 'list/acervo') { const { prefix } = JSON.parse(corpo); return fim(200, prefix.startsWith(uid) ? [...arquivos].filter(([k]) => k.startsWith('acervo/' + prefix + '/')).map(([k, v]) => ({ name: k.slice(('acervo/' + prefix + '/').length), metadata: { size: v.length } })) : []); }
    if (!c.startsWith(`acervo/${uid}/`)) return fim(400, { statusCode: '403', message: 'new row violates row-level security policy' });
    if (req.method === 'POST') { conta.envios++; arquivos.set(c, corpo); return fim(200, { Key: c }); } if (req.method === 'DELETE') { arquivos.delete(c); return fim(200, {}); }
    if (arquivos.has(c) && !cdn.has(req.url)) cdn.set(req.url, arquivos.get(c));
    return cdn.has(req.url) ? fim(200, cdn.get(req.url), { 'Content-Type': c.endsWith('.json') ? 'application/json' : 'application/octet-stream' }) : fim(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
  }
  fim(404, { message: 'rota' });
}).listen(54321, '127.0.0.1');
for (let i = 0; i < 60; i++) { try { if ((await fetch('http://127.0.0.1:55433/')).status < 500) break; } catch { /* subindo */ } await new Promise(r => setTimeout(r, 250)); }
pr.on('exit', c => console.log('PostgREST saiu', c, logPr.slice(-1500))); let vivo = false; try { vivo = (await fetch('http://127.0.0.1:55433/')).status < 500; } catch { /* fora do ar */ } if (!vivo) { console.log('PostgREST não respondeu:', pr.exitCode, logPr.slice(-1500)); }
console.log('pronto:', v, '|', (logPr.match(/Starting PostgREST [^\s.]+[\d.]*/) || ['PostgREST'])[0]);
const sair = async () => { pr.kill(); servidor.close(); await cli.end().catch(() => {}); await banco.stop().catch(() => {}); process.exit(0); };
process.on('SIGINT', sair); process.on('SIGTERM', sair); process.stdin.on('data', d => { if (String(d).includes('fim')) sair(); });
