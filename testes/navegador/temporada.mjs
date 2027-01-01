// A temporada inteira, dia a dia, com o código de verdade do app: um aluno fictício faz todos os blocos, mini-simulados, simulados, revisões e acertos frágeis até a última prova.
// Mostra o que só aparece com muito histórico: bloco sem questão, prova que nasce incompleta, conta estranha na tela, lentidão. Leva uns 8 minutos.
// Antes: node ferramentas/servir.mjs. Uso: node testes/navegador/temporada.mjs [acerto, de 0 a 1]
import { abrir, URL_, TELAS } from './base.mjs';
let ok = 0, falhas = 0; const t = (n, c, x = '') => { c ? ok++ : falhas++; console.log((c ? 'ok     ' : 'FALHA  ') + n + (c ? '' : '  -> ' + JSON.stringify(x))); };
const ACERTO = +(process.argv[2] || .72), { b, p, erros } = await abrir({ celular: true, escuro: true });
await p.clock.install({ time: new Date('2027-01-02T09:00:00-03:00') }); await p.goto(URL_); await p.waitForSelector('.semana');
const plano = await p.evaluate(async () => { const { C } = await import('./js/dados/conteudo.js'); return { fim: Object.keys(C.cronograma.dias).sort().at(-1), minis: C.cronograma.minis.map(m => [m.id, m.itens]), grandes: C.cronograma.simulados.map(s => s.id) }; });
const dias = []; for (let d = Date.UTC(2027, 0, 2, 12); new Date(d).toISOString().slice(0, 10) <= plano.fim; d += 864e5) dias.push(new Date(d).toISOString().slice(0, 10));
const T = { blocos: 0, questoes: 0, novas: 0, revisoes: 0, assuntos: 0, previaDiferente: 0, frageis: 0, diasFrageis: 0 }, frageisRuins = [], contas = [], vazios = [], repetidas = [], feitos = new Map(), telasRuins = [], luzes = [];

for (const dia of dias) {
  await p.clock.setSystemTime(new Date(dia + 'T09:00:00-03:00'));
  const r = await p.evaluate(async ([dia, ACERTO]) => {
    const { Q } = await import('./js/dados/conteudo.js'), st = await import('./js/estado.js'), pl = await import('./js/plano.js'), { E } = st;
    const dado = () => { self.semente = ((self.semente ?? 20270102) * 1103515245 + 12345) & 0x7fffffff; return self.semente / 0x7fffffff; };   // sorteio com semente: sempre o mesmo aluno
    const outra = q => q.formato === 'CE' ? (q.gabarito === 'C' ? 'E' : 'C') : 'ABCDE'.replace(q.gabarito, '')[Math.floor(dado() * 4)];
    /** O que o aluno faz em cada questão: 22% em dúvida, 6% no chute e, em Certo ou Errado, 8% em branco com palpite. */
    const faz = q => { const x = dado(), ce = q.formato === 'CE'; if (ce && x < .08) return { resposta: null, palpite: dado() < .55 ? q.gabarito : outra(q) }; const nivel = x < .3 ? 2 : x < .36 ? 3 : 1; return { resposta: dado() < (nivel === 2 ? .6 : nivel === 3 ? .5 : ACERTO + .06) ? q.gabarito : outra(q), nivel }; };
    const out = { blocos: [], vazios: [], revisoes: 0 };
    /** Assuntos do dia como a tela Hoje mostra: assunto -> [feitas, total]. */
    const assuntos = () => { const a = pl.assuntosDoDia(dia); return new Map([...a.normais, ...a.mistos.flatMap(m => [...m.principais, ...m.outros])].map(x => [x.topico, [x.feitas, x.total]])); }, antes = assuntos();
    const fazer = async (s, nome) => {
      const novas = s.questoes.filter(id => !E.ultima.has(id)).length;
      if (s.tipo === 'simulado') { const r = { respostas: {}, certeza: {}, palpites: {}, gasto: 3000, i: 0, limite: 60 }; for (const id of s.questoes) { const f = faz(Q.mapa.get(id)); r.respostas[id] = f.resposta; if (f.nivel && Q.mapa.get(id).formato === 'CE') r.certeza[id] = f.nivel; if (f.palpite) r.palpites[id] = f.palpite; } await st.entregarSimulado(s, r, Q.mapa); }
      else { for (const id of s.questoes) { const q = Q.mapa.get(id), f = faz(q); await st.responder({ sessao: s, questao: q, resposta: f.resposta, nivel: f.nivel ?? null, palpite: f.palpite ?? null, chute: f.nivel === 3, tempo_seg: 60 }); } await st.encerrarSessao(s); }
      out.blocos.push({ nome, n: s.questoes.length, unicas: new Set(s.questoes).size, novas, assuntos: new Set(s.questoes.map(id => Q.mapa.get(id).topico)).size });
    };
    for (const bl of pl.blocosDe(dia)) {
      if (bl.tipo === 'discursiva') continue;
      if (bl.tipo === 'simulado') await fazer(await st.abrirSessao({ tipo: 'simulado', concurso: bl.concurso || 'comum', formato: 'misto', bloco_id: bl.simulado, questoes: Q.lista.filter(q => q.reservada === bl.simulado).map(q => q.id) }), bl.simulado);
      else { const url = await pl.comecarBloco(bl); if (!url) { out.vazios.push(bl.id); continue; } await fazer(E.sessoes.get(url.split('/')[2]), bl.id); }
      if (pl.situacaoDoBloco(bl).estado !== 'pronto') out.vazios.push(bl.id + ' não ficou pronto');
      if (bl.topicos?.length >= 5 && out.blocos.at(-1).assuntos !== Math.min(bl.topicos.length, bl.qtd)) out.vazios.push(`${bl.id}: ${out.blocos.at(-1).assuntos} assuntos em vez de ${Math.min(bl.topicos.length, bl.qtd)}`);
    }
    // a prévia tem de bater com o que o bloco trouxe, e no fim do dia tudo tem de estar feito
    const depois = assuntos(), soma = (m, i) => [...m.values()].reduce((s, x) => s + x[i], 0), doDia = out.blocos.filter(x => /^s\d\d-/.test(x.nome)).reduce((s, x) => s + x.n, 0); out.assuntos = { previa: soma(antes, 1), feitas: soma(depois, 0), total: soma(depois, 1), doDia, mudou: [...depois].filter(([t, x]) => antes.get(t)?.[1] !== x[1]).length, quantos: depois.size };
    if (pl.fila(dia).hoje.length) { const url = await pl.comecarRevisao(), s = url && E.sessoes.get(url.split('/')[2]); if (s) { out.revisoes = s.questoes.length; for (const id of s.questoes) { const q = Q.mapa.get(id); await st.responder({ sessao: s, questao: q, resposta: dado() < .85 ? q.gabarito : outra(q), nivel: 1, tempo_seg: 40 }); } await st.encerrarSessao(s); } }
    // acertos frágeis do dia: cabem em cinco minutos, nunca repetem questão aberta no caderno, e a sessão fecha
    const fr = pl.frageis(dia); if (fr.hoje.length) { const s = E.sessoes.get((await pl.comecarFrageis(dia)).split('/')[2]), minutos = s.questoes.reduce((m, id) => m + (Q.mapa.get(id).formato === 'CE' ? 1 : 1.7), 0), naFila = new Set(pl.fila(dia).hoje.map(x => x.erro?.questao_id)); out.frageis = s.questoes.length; if (minutos > 5.2 || new Set(s.questoes).size !== s.questoes.length || s.questoes.some(id => naFila.has(id))) out.fragilRuim = [minutos, s.questoes.length]; for (const id of s.questoes) { const q = Q.mapa.get(id), x = dado(); await st.responder({ sessao: s, questao: q, resposta: x < .85 ? q.gabarito : outra(q), nivel: x < .6 ? 1 : 2, tempo_seg: 40 }); } await st.encerrarSessao(s); const resta = pl.frageis(dia); if (resta.hoje.length || resta.emAberto) out.fragilRuim = ['não fechou', resta]; }
    return out;
  }, [dia, ACERTO]);
  for (const x of r.blocos) { T.blocos++; T.questoes += x.n; T.novas += x.novas; if (x.unicas !== x.n || !x.n) repetidas.push(`${dia} ${x.nome}`); feitos.set(x.nome, x); } vazios.push(...r.vazios.map(x => `${dia} ${x}`)); T.revisoes += r.revisoes; if (r.frageis) { T.frageis += r.frageis; T.diasFrageis++; } if (r.fragilRuim) frageisRuins.push([dia, r.fragilRuim]);
  const a = r.assuntos; if (a.previa !== a.doDia || a.feitas !== a.doDia || a.total !== a.doDia) contas.push([dia, a]); T.assuntos += a.quantos; T.previaDiferente += a.mudou;
  // as telas que somam o histórico, nos fins de semana e na reta das provas
  const sem = new Date(dia + 'T12:00Z').getUTCDay(); if ([0, 1, 6].includes(sem) || dia >= '2027-04-10') for (const tela of ['hoje', 'desempenho', 'simulados', 'erros']) {
    await p.evaluate(x => { location.hash = '#/' + x; }, tela); await p.waitForSelector('#tela .cab'); await p.waitForTimeout(60); const tx = await p.locator('#tela').innerText(), sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sobra > 0) telasRuins.push(`${dia} ${tela}: passa da tela em ${sobra}px`); if (/NaN|undefined|null|Infinity|\[object/.test(tx)) telasRuins.push(`${dia} ${tela}: ${tx.match(/.{0,30}(?:NaN|undefined|null|Infinity|\[object).{0,20}/s)[0]}`);
  }
  if (!sem) luzes.push(dia.slice(8) + '/' + dia.slice(5, 7) + '  ' + await p.evaluate(async dia => (await import('./js/plano.js')).semaforo(dia).map(x => x.c.nome + ': ' + [...x.partes, x.total].filter(Boolean).map(q => q.cor + (q.chance === null ? '' : ' ' + Math.floor(q.chance * 100) + '%')).join(', ')).join(' | '), dia));
}

console.log(`${dias.length} dias, ${T.blocos} blocos, ${T.questoes} questões (${Math.round(100 * T.novas / T.questoes)}% ainda não vistas), ${T.revisoes} revisões, ${T.frageis} acertos frágeis em ${T.diasFrageis} dias. Semáforo a cada domingo:\n` + luzes.join('\n'));
t('todo bloco do cronograma tem questão e fica pronto', !vazios.length, vazios.slice(0, 9)); t('nenhuma sessão vazia ou com questão repetida', !repetidas.length, repetidas.slice(0, 9));
t(`Assuntos do dia: a conta fecha com os blocos todos os dias (${T.assuntos} assuntos; em ${T.previaDiferente} a divisão mudou depois do bloco anterior do mesmo dia)`, !contas.length, contas.slice(0, 6)); t('os mini-simulados saem completos', plano.minis.every(([id, n]) => feitos.get(id)?.n === n), plano.minis.map(([id]) => [id, feitos.get(id)?.n])); t('os simulados grandes só trazem questão nunca vista', plano.grandes.every(id => feitos.get(id) && feitos.get(id).novas === feitos.get(id).n), plano.grandes.map(id => [id, feitos.get(id)]));
t('acertos frágeis: no máximo cinco minutos por dia, sem repetir o caderno de erros, e a sessão do dia fecha', T.diasFrageis > 60 && !frageisRuins.length, [T.diasFrageis, frageisRuins.slice(0, 5)]);
t('nenhuma tela estoura ou mostra conta quebrada', !telasRuins.length, telasRuins.slice(0, 9));
const ms = await p.evaluate(async () => { const pl = await import('./js/plano.js'), i = performance.now(); pl.semaforo(); pl.calibragem(); pl.fila(); pl.assuntosDoDia('2027-04-08'); pl.frageis('2027-04-17'); pl.perdasDaSemana('2027-04-11'); return Math.round(performance.now() - i); }); t(`no fim, semáforo, calibragem, revisão, assuntos do dia, acertos frágeis e resumo de domingo saem em ${ms} ms`, ms < 400, ms); t('nenhum erro no console', !erros.length, erros.slice(0, 5));
await p.evaluate(() => { location.hash = '#/desempenho'; }); await p.waitForTimeout(500); await p.screenshot({ path: TELAS + 'temporada-desempenho.png', fullPage: true }); await b.close();
console.log(`\n${ok} ok, ${falhas} falha(s)\ntelas em ${TELAS}`); process.exit(falhas ? 1 : 0);
