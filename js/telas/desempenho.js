import { h, medidor, num, pct, plural, vazio } from '../ui.js';
import { E, ajustes, salvarAjustes } from '../estado.js';
import { C, Q, nomeTopico } from '../dados/conteudo.js';
import { contar, projetar } from '../regras/pontuacao.js';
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
  const ce = contar(prim.filter(t => t.formato === 'CE')), chutes = contar([...E.tentativas.values()].filter(t => t.chute && t.formato === 'CE'));

  el.innerHTML = h`<div class="cab"><div><h1 class="repete">Desempenho</h1><p class="fraco menor">Conta só a primeira resposta de cada questão.</p></div></div>
    ${C.concursos.map(c => { const p = projetar(c, prim), cor = c.id.split('-')[0], meta = metas[c.id];
      return h`<section class="folha"><div class="linha solta"><h2 class="cresce">${c.nome}: estimativa de nota</h2><p class="n">${p.total === null ? h`<span class="fraco menor">faltam dados</span>` : h`<strong style="font-size:1.5rem;letter-spacing:-.02em">${num(p.total)}</strong> <span class="fraco">de ${c.partes.reduce((s, x) => s + x.itens, 0)}</span>`}</p></div>
        ${p.total !== null && h`${medidor({ valor: p.total, maximo: c.partes.reduce((s, x) => s + x.itens, 0), minimo: c.minimo_total || c.partes.reduce((s, x) => s + x.minimo, 0), meta, cor })}`}
        ${p.partes.map(x => h`<div><div class="linha menor"><span class="cresce">${x.nome}</span><span class="n">${x.nota === null ? 'sem dados' : num(x.nota)} <span class="fraco">/ mínimo ${x.minimo}</span></span></div><div style="margin-top:6px">${medidor({ valor: x.nota, maximo: x.itens, minimo: x.minimo, cor })}</div></div>`)}
        <div class="legenda"><span><i class="traco"></i>mínimo do edital</span><span><i class="losango"></i>sua meta: <button type="button" class="liga" data-acao="meta" data-id="${c.id}">${num(meta)}</button></span></div>
        <details><summary class="menor fraco" style="cursor:pointer">De onde vem: ${pct(p.cobertura)} da prova já tem amostra</summary><div class="rola"><table><thead><tr><th>Grupo</th><th class="n">Itens na prova</th><th class="n">Respondidas</th><th class="n">Acerto</th></tr></thead><tbody>${p.partes.flatMap(x => x.grupos.map(g => h`<tr class="${g.ok ? '' : 'fraco'}"><td>${g.nome}</td><td class="n">${g.itens}</td><td class="n">${g.amostra}</td><td class="n">${g.amostra ? pct(g.taxa) : '–'}</td></tr>`))}</tbody></table></div>
          <p class="mini" style="margin-top:8px">Grupo com menos de 8 respostas em ${c.formato === 'CE' ? 'Certo ou Errado' : 'A–E'} fica de fora, e a nota é estimada pelos demais. ${c.divisao_estimada || ''}</p></details></section>`; })}
    ${semanas.length > 1 && h`<section class="folha"><h2>Acerto por semana</h2><div class="legenda"><span><i style="--c:var(--anpd)"></i>Certo ou Errado (ANPD)</span><span><i style="--c:var(--bacen)"></i>A a E (BACEN)</span></div><div class="grafico" id="g-semana" tabindex="0" role="img" aria-label="Percentual de acerto por semana. Os valores estão na tabela abaixo."></div>
      <details><summary class="menor fraco" style="cursor:pointer">Ver em tabela</summary><div class="rola"><table><thead><tr><th>Semana de</th><th class="n">C/E</th><th class="n">A–E</th><th class="n">Questões</th></tr></thead><tbody>${semanas.map(s => h`<tr><td>${diaMes(s.seg)}</td><td class="n">${s.CE === null ? '–' : pct(s.CE)}</td><td class="n">${s.AE === null ? '–' : pct(s.AE)}</td><td class="n">${s.total}</td></tr>`)}</tbody></table></div></details></section>`}
    ${ce.itens > 0 && h`<section class="folha"><h2>Certo ou Errado: marcar ou deixar em branco?</h2><div class="placar"><div><b class="n">${ce.liquido > 0 ? '+' : ''}${ce.liquido}</b><span>nota líquida em ${plural(ce.itens, 'item', 'itens')}</span></div><div><b class="n">${pct(ce.taxaBranco)}</b><span>em branco</span></div><div><b class="n">${chutes.itens ? (chutes.liquido > 0 ? '+' : '') + chutes.liquido : '–'}</b><span>saldo dos ${plural(chutes.itens, 'chute', 'chutes')}</span></div></div>
      <p class="fraco menor">${chutes.itens < 20 ? 'Marque “Estou chutando” quando não tiver certeza. Com uns 20 chutes dá para saber se vale marcar.' : chutes.liquido > 0 ? 'Seus chutes estão rendendo: na dúvida, marque.' : 'Seus chutes estão tirando pontos: na dúvida, deixe em branco.'}</p></section>`}
    ${fracos.length > 0 && h`<section class="folha"><h2>Onde reforçar</h2><div>${fracos.map(f => h`<div class="faixa" style="grid-template-columns:minmax(0,1fr) 90px 44px auto"><span>${nomeTopico(f.id)}</span><span class="fio"><i style="width:${f.taxa * 100}%"></i></span><span class="n" style="text-align:right">${pct(f.taxa)}</span><button type="button" class="bt pequeno" data-acao="treinar" data-t="${f.id}">Treinar</button></div>`)}</div></section>`}
    <section class="folha"><h2>Por disciplina</h2><div class="rola"><table style="width:100%"><thead><tr><th>Disciplina</th><th class="n">Questões</th><th class="n">Acerto</th><th class="n">Líquida C/E</th><th class="n">Em branco</th></tr></thead><tbody>${disc.map(x => h`<tr><td>${x.d.nome}</td><td class="n">${x.itens}</td><td class="n">${pct(x.taxa)}</td><td class="n">${x.ce.itens ? `${x.ce.liquido > 0 ? '+' : ''}${x.ce.liquido} em ${x.ce.itens}` : '–'}</td><td class="n">${x.ce.itens ? pct(x.ce.taxaBranco) : '–'}</td></tr>`)}</tbody></table></div></section>`.s;
  if (semanas.length > 1) grafico(el.querySelector('#g-semana'), semanas);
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
