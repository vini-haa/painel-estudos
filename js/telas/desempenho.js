import { h, chanceEm, icone, luz, medidor, num, pct, plural, vazio } from '../ui.js';
import { E, ajustes, salvarAjustes } from '../estado.js';
import { C, Q, nomeTopico } from '../dados/conteudo.js';
import { contar } from '../regras/pontuacao.js';
import { calibragem, semaforo } from '../plano.js';
import { segundaDe, diaDe, diaMes, somaDias } from '../regras/datas.js';
import { comFiltro } from './questoes.js';

export const titulo = 'Desempenho';

export function render(el) {
  // para medir vale a primeira vez que a pessoa viu a questão: refazer sempre sai melhor
  const prim = [...E.primeira.values()].map(t => ({ ...t, topico: Q.mapa.get(t.questao_id)?.topico })).filter(t => t.topico);
  if (prim.length < 5) { el.innerHTML = h`<div class="cab"><h1 class="repete">Desempenho</h1></div>${vazio('Ainda é cedo para medir', 'Responda algumas questões e volte aqui: aparecem a estimativa de nota, a evolução por semana e os pontos fracos.', h`<a class="bt" href="#/hoje">Ir para hoje</a>`)}`.s; return; }
  const metas = ajustes().metas, semanas = porSemana(prim);
  const disc = C.disciplinas.map(d => { const ts = prim.filter(t => t.topico.startsWith(d.id + '/')); return { d, ...contar(ts), ce: contar(ts.filter(t => t.formato === 'CE')) }; }).filter(x => x.itens);
  const top = new Map(); prim.forEach(t => { if (!top.has(t.topico)) top.set(t.topico, []); top.get(t.topico).push(t); });
  const fracos = [...top].map(([id, ts]) => ({ id, ...contar(ts) })).filter(x => x.itens >= 5 && x.taxa < .75).sort((a, b) => a.taxa - b.taxa).slice(0, 6);
  const ce = contar(prim.filter(t => t.formato === 'CE'));

  el.innerHTML = h`<div class="cab"><div><h1 class="repete">Desempenho</h1><p class="fraco menor">Conta só a primeira resposta de cada questão.</p></div></div>
    ${semaforo().map(x => prova(x, metas[x.c.id]))}
    ${semanas.length > 1 && h`<section class="folha"><h2>Acerto por semana</h2><div class="legenda"><span><i style="--c:var(--anpd)"></i>Certo ou Errado (ANPD)</span><span><i style="--c:var(--bacen)"></i>A a E (BACEN)</span></div><div class="grafico" id="g-semana" tabindex="0" role="img" aria-label="Percentual de acerto por semana. Os valores estão na tabela abaixo."></div>
      <details><summary class="menor fraco" style="cursor:pointer">Ver em tabela</summary><div class="rola"><table><thead><tr><th>Semana de</th><th class="n">C/E</th><th class="n">A–E</th><th class="n">Questões</th></tr></thead><tbody>${semanas.map(s => h`<tr><td>${diaMes(s.seg)}</td><td class="n">${s.CE === null ? '–' : pct(s.CE)}</td><td class="n">${s.AE === null ? '–' : pct(s.AE)}</td><td class="n">${s.total}</td></tr>`)}</tbody></table></div></details></section>`}
    ${ce.itens > 0 && marcarOuNao(ce, calibragem())}
    ${fracos.length > 0 && h`<section class="folha"><h2>Onde reforçar</h2><div>${fracos.map(f => h`<div class="faixa" style="grid-template-columns:minmax(0,1fr) 90px 44px auto"><span>${nomeTopico(f.id)}</span><span class="fio"><i style="width:${f.taxa * 100}%"></i></span><span class="n" style="text-align:right">${pct(f.taxa)}</span><button type="button" class="bt pequeno" data-acao="treinar" data-t="${f.id}">Treinar</button></div>`)}</div></section>`}
    <section class="folha"><h2>Por disciplina</h2><div class="rola"><table style="width:100%"><thead><tr><th>Disciplina</th><th class="n">Questões</th><th class="n">Acerto</th><th class="n">Líquida C/E</th><th class="n">Em branco</th></tr></thead><tbody>${disc.map(x => h`<tr><td>${x.d.nome}</td><td class="n">${x.itens}</td><td class="n">${pct(x.taxa)}</td><td class="n">${x.ce.itens ? `${x.ce.liquido > 0 ? '+' : ''}${x.ce.liquido} em ${x.ce.itens}` : '–'}</td><td class="n">${x.ce.itens ? pct(x.ce.taxaBranco) : '–'}</td></tr>`)}</tbody></table></div></section>`.s;
  if (semanas.length > 1) grafico(el.querySelector('#g-semana'), semanas);
}

/** Uma prova: nota estimada, uma luz por mínimo do edital e de onde a conta vem. */
function prova(x, meta) {
  const { c } = x, cor = c.id.split('-')[0], minimo = c.minimo_total || c.partes.reduce((s, p) => s + p.minimo, 0), d = x.discursiva, conta = p => p.chance !== null && `Chance de passar do mínimo: ${chanceEm(p.chance)}.`;
  const linha = p => h`<div><div class="linha menor"><strong class="cresce">${p.nome}</strong>${luz(p.cor)}</div><div style="margin:6px 0">${medidor({ valor: p.chance === null ? null : p.nota, maximo: p.itens, minimo: p.minimo, cor })}</div><p class="mini">${p.chance === null ? `Mínimo ${p.minimo} de ${p.itens}. ${p.cobertura ? `Só ${pct(p.cobertura)} desta parte tem respostas suficientes: ainda é pouco para estimar.` : 'Ainda sem respostas suficientes para estimar.'}` : `${num(p.nota)} de ${p.itens}, mínimo ${p.minimo}. ${conta(p)}${p.puxou ? ` Puxou para baixo: ${p.puxou.nome} (${pct(p.puxou.taxa)} de acerto).` : ''}`}</p></div>`;
  return h`<section class="folha"><div class="linha solta"><h2 class="cresce">${c.nome}: se a prova fosse hoje</h2><p class="n">${!x.medida ? h`<span class="fraco menor">faltam dados</span>` : h`<strong style="font-size:1.5rem;letter-spacing:-.02em">${num(x.nota)}</strong> <span class="fraco">de ${x.itens}</span>`}</p></div>
    ${x.medida && medidor({ valor: x.nota, maximo: x.itens, minimo, meta, cor })}
    ${x.total && x.medida && h`<div class="linha menor"><span class="cresce">Total. ${conta(x.total) || ''}</span>${luz(x.total.cor)}</div>`}
    ${x.partes.map(linha)}
    <div class="linha menor"><span class="cresce"><strong>Discursiva</strong> <span class="fraco">(sua avaliação)</span></span>${luz(d.cor)}</div><p class="mini">${d.faltam ? `${d.faltam === 1 ? 'Falta' : 'Faltam'} ${plural(d.faltam, 'texto avaliado', 'textos avaliados')} para ter uma cor.` : `Últimas notas: ${d.notas.map(num).join(' e ')}. ${c.discursiva.minimo_por_texto ? `Mínimo ${c.discursiva.minimo_por_texto} em cada.` : `Mínimo ${c.discursiva.minimo_total} na soma.`}`}</p>
    <div class="legenda"><span><i class="traco"></i>mínimo do edital</span><span><i class="losango"></i>sua meta: <button type="button" class="liga" data-acao="meta" data-id="${c.id}">${num(meta)}</button></span></div>
    <details><summary class="menor fraco" style="cursor:pointer">De onde vem: ${pct(x.cobertura)} da prova já tem amostra</summary><div class="rola"><table><thead><tr><th>Grupo</th><th class="n">Itens na prova</th><th class="n">Respondidas</th><th class="n">Acerto</th></tr></thead><tbody>${x.partes.flatMap(p => p.grupos.map(g => h`<tr class="${g.ok ? '' : 'fraco'}"><td>${g.nome}</td><td class="n">${g.itens}</td><td class="n">${g.amostra}</td><td class="n">${g.amostra ? pct(g.taxa) : '–'}</td></tr>`))}</tbody></table></div>
      <p class="mini" style="margin-top:8px">Verde: 90% de chance ou mais de passar do mínimo. Amarelo: de 60% a 90%. Vermelho: menos de 60%. As respostas mais novas pesam mais, e grupo com menos de 4 respostas em ${c.formato === 'CE' ? 'Certo ou Errado' : 'A–E'} usa a média da parte. Passar do mínimo não é ser aprovado: para isso serve a meta. ${c.divisao_estimada || ''}</p></details></section>`;
}

const CONSELHO = { marque: ['sim', 'marque'], branco: ['nao', 'deixe em branco'], tanto: ['', 'tanto faz'], cedo: ['', 'cedo para dizer'] };
const sinal = n => (n > 0 ? '+' : '') + n, respostas = n => plural(n, 'resposta', 'respostas');
/** Uma linha: nome, conselho e de onde ele vem. */
function conselho(nome, x, verbo = 'Acerta') {
  const [cls, texto] = CONSELHO[x.veredito];
  return h`<div><strong>${nome}</strong><span class="luz ${cls}">${texto}</span><small>${`${verbo} ${pct(x.taxa)} de ${x.n}.`}${x.veredito === 'cedo' ? x.faltam === 1 ? ' Falta 1 resposta.' : ` Faltam umas ${respostas(x.faltam)}.` : x.veredito === 'tanto' ? x.taxa < .47 ? ' Um pouco abaixo da metade: o branco tem leve vantagem.' : x.taxa > .53 ? ' Um pouco acima da metade: marcar tem leve vantagem.' : ' Perto da metade: marcar não ganha nem perde.' : ''}</small></div>`;
}
/** Certo ou Errado: em que situação e em que matérias vale marcar. Cada erro tira um ponto, então só compensa acertando mais da metade. */
function marcarOuNao(ce, c) {
  const certeza = c.niveis[0], b = c.brancos, com = l => l.filter(x => x.n), niveis = com(c.niveis), grupos = com(c.grupos), sem = c.grupos.filter(x => !x.n).map(x => x.nome);
  return h`<section class="folha"><h2>Certo ou Errado: marcar ou deixar em branco?</h2>
    <div class="placar"><div><b class="n">${sinal(ce.liquido)}</b><span>nota líquida em ${plural(ce.itens, 'item', 'itens')}</span></div><div><b class="n">${pct(ce.taxaBranco)}</b><span>em branco</span></div>${b.n > 0 && h`<div><b class="n">${sinal(b.saldo)}</b><span>${b.n === 1 ? 'se marcasse o seu palpite' : `se marcasse os seus ${b.n} palpites`}</span></div>`}</div>
    ${niveis.length ? h`<div class="luzes">${niveis.map(x => conselho(x.nome, x))}</div>` : h`<p class="fraco menor">A partir da próxima questão de Certo ou Errado, diga se você tem certeza, dúvida ou se é chute. Com umas 20 respostas em dúvida já dá para saber se vale marcar.</p>`}
    ${certeza.n >= 20 && certeza.taxa < .75 && h`<p class="nota-aviso">${icone('alerta')}<span>Você erra ${pct(1 - certeza.taxa)} do que marca com certeza. São conceitos trocados: eles vêm na frente na revisão.</span></p>`}
    ${grupos.length > 0 && h`<div><h3>Na dúvida, por matéria</h3><p class="fraco menor">Junta o que você respondeu em dúvida e os palpites do que deixou em branco.</p></div>
    <div class="luzes">${grupos.map(x => conselho(x.nome, x))}</div>${sem.length > 0 && h`<p class="mini">Ainda sem respostas em dúvida: ${sem.join(', ')}.</p>`}`}
    <details><summary class="menor fraco" style="cursor:pointer">Como ler</summary><p class="menor fraco" style="margin-top:8px">Na Cebraspe, cada erro tira um ponto. Por isso só vale marcar quando você acerta mais da metade. O conselho aparece com 90% de segurança: 14 certas em 20, por exemplo. Conta só a primeira resposta de cada questão.</p></details></section>`;
}

function porSemana(ts) {
  const m = new Map();
  for (const t of ts) { const s = segundaDe(diaDe(t.respondida_em)); if (!m.has(s)) m.set(s, []); m.get(s).push(t); }
  const taxa = l => l.length >= 5 ? contar(l).taxa : null, segs = [...m.keys()].sort(), saida = [];
  for (let s = segs[0]; s && s <= segs.at(-1); s = somaDias(s, 7)) { const l = m.get(s) || []; saida.push({ seg: s, total: l.length, CE: taxa(l.filter(t => t.formato === 'CE')), AE: taxa(l.filter(t => t.formato === 'AE')) }); }
  return saida.slice(-16);
}

const SERIES = [['CE', 'var(--anpd)', 'C/E'], ['AE', 'var(--bacen)', 'A–E']];
function grafico(el, dados) {
  const W = Math.max(300, el.clientWidth), H = 210, m = { e: 34, d: 40, t: 14, b: 26 }, x = i => m.e + (W - m.e - m.d) * (dados.length === 1 ? .5 : i / (dados.length - 1)), y = v => m.t + (H - m.t - m.b) * (1 - v), passo = Math.ceil(dados.length / Math.floor((W - 70) / 48));
  const linhaDe = k => { let d = '', solta = true; dados.forEach((p, i) => { if (p[k] === null) { solta = true; return; } d += `${solta ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`; solta = false; }); return d; };
  const fins = SERIES.map(([k, , n]) => { const i = dados.findLastIndex(p => p[k] !== null); return i < 0 ? null : { k, n, i, v: dados[i][k], y: y(dados[i][k]) }; }).filter(Boolean);
  if (fins.length === 2 && Math.abs(fins[0].y - fins[1].y) < 13) { const [a, b] = fins[0].y <= fins[1].y ? fins : [fins[1], fins[0]], meio = (a.y + b.y) / 2; a.y = meio - 7; b.y = meio + 7; }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">
    ${[0, .25, .5, .75, 1].map(v => `<line class="grade-l" x1="${m.e}" x2="${W - m.d}" y1="${y(v)}" y2="${y(v)}"/><text x="${m.e - 7}" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('')}
    ${dados.map((p, i) => i % passo ? '' : `<text x="${x(i)}" y="${H - 7}" text-anchor="middle">${diaMes(p.seg)}</text>`).join('')}
    <line id="mira" y1="${m.t}" y2="${H - m.b}" stroke="var(--tinta-3)" stroke-width="1" visibility="hidden"/>
    ${SERIES.map(([k, cor]) => `<path d="${linhaDe(k)}" fill="none" stroke="${cor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dados.map((p, i) => p[k] === null ? '' : `<circle cx="${x(i)}" cy="${y(p[k])}" r="4" fill="${cor}" stroke="var(--folha)" stroke-width="2"/>`).join('')}`).join('')}
    ${fins.map(f => `<text class="rot" x="${x(f.i) + 9}" y="${f.y + 4}">${Math.round(f.v * 100)}%</text>`).join('')}</svg><div class="dica" hidden></div>`;
  const dica = el.querySelector('.dica'), mira = el.querySelector('#mira'); let atual = -1;
  const mostrar = i => {
    if (i < 0 || i >= dados.length) return; atual = i; const p = dados[i], esc = el.clientWidth / W, vs = SERIES.map(s => p[s[0]]).filter(v => v !== null);
    mira.setAttribute('x1', x(i)); mira.setAttribute('x2', x(i)); mira.setAttribute('visibility', 'visible');
    dica.innerHTML = h`<span style="opacity:.75">Semana de ${diaMes(p.seg)}, ${plural(p.total, 'questão', 'questões')}</span>${SERIES.map(([k, cor, n]) => p[k] === null ? '' : h`<br><i style="display:inline-block;width:12px;height:2px;margin-right:6px;vertical-align:4px;background:${cor}"></i><strong>${pct(p[k])}</strong> ${n}`)}`.s;
    dica.hidden = false; const larg = dica.offsetWidth / 2; dica.style.left = Math.min(el.clientWidth - larg, Math.max(larg, x(i) * esc)) + 'px'; dica.style.top = Math.max(46, (vs.length ? y(Math.max(...vs)) : H / 2) * esc - 10) + 'px';
  };
  const some = () => { dica.hidden = true; mira.setAttribute('visibility', 'hidden'); atual = -1; };
  el.onpointermove = e => { const r = el.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width; mostrar(Math.max(0, Math.min(dados.length - 1, Math.round((px - m.e) / (W - m.e - m.d) * (dados.length - 1))))); };
  el.onpointerleave = some; el.onblur = some; el.onfocus = () => mostrar(dados.length - 1);
  el.onkeydown = e => { if (e.key === 'ArrowLeft') mostrar(Math.max(0, atual - 1)); if (e.key === 'ArrowRight') mostrar(Math.min(dados.length - 1, atual + 1)); };
}

export const acoes = {
  treinar(b) { const t = b.dataset.t; comFiltro({ disciplina: t.split('/')[0], topico: t, situacao: 'todas' }); },
  meta(b) {
    const id = b.dataset.id, atual = ajustes().metas[id], i = document.createElement('input');
    Object.assign(i, { type: 'number', value: atual, className: 'solto n', step: 1, min: 1, max: 120, ariaLabel: 'Sua meta' }); i.style.cssText = 'width:76px;min-height:36px'; b.replaceWith(i); i.focus(); i.select();
    const fim = async () => { const n = Math.round(+i.value); if (n > 0) await salvarAjustes({ metas: { ...ajustes().metas, [id]: n } }); render(document.getElementById('tela')); };
    i.onblur = fim; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
  },
};
