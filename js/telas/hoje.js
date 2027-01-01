import { h, chanceEm, icone, luz, num, selo, vazio, plural, pct } from '../ui.js';
import { E } from '../estado.js';
import { C, Q, nomeTopico } from '../dados/conteudo.js';
import { assuntosDaSemana, blocosDe, calibragem, comecarBloco, comecarMini, comecarRevisao, fila, atrasados, miniDe, semaforo, semanaDe, situacaoDoBloco, situacaoDoMini, hoje } from '../plano.js';
import { comFiltro } from './questoes.js';
import { minutosDo } from '../regras/blocos.js';
import { diasEntre, somaDias, segundaDe, SIGLAS_DIA, diaSemana, porExtenso, diaDe, diaMes } from '../regras/datas.js';

export const titulo = 'Hoje';

const rotulo = b => b.titulo || C.disciplinas.find(d => d.id === b.topicos?.[0]?.split('/')[0])?.nome || 'Bloco';
const detalhe = b => b.detalhe || (b.topicos || []).map(nomeTopico).join(' · ');
const duracao = min => min >= 60 ? `${Math.floor(min / 60)}h${String(Math.round(min % 60)).padStart(2, '0')}` : `${Math.round(min)} min`;

function linhaBloco(b) {
  const s = situacaoDoBloco(b), quest = b.tipo === 'questoes';
  const p = s.estado === 'pronto' ? 100 : Math.round((s.parte || 0) * 100);
  const fim = s.estado === 'pronto'
    ? quest ? h`<b class="n">${pct(s.taxa)}</b><span>${s.taxa < .7 ? 'abaixo de 70%' : 'de acerto'}</span>` : h`<span>feito</span>`
    : s.estado === 'meio' && quest ? h`<b class="n">${s.feitas}/${s.total}</b><span>continuar</span>`
      : h`<b class="n">${quest ? b.qtd : ''}</b><span>${duracao(minutosDo(b))}</span>`;
  return h`<button type="button" class="bloco ${s.estado === 'pronto' ? 'pronto' : ''}" data-acao="bloco" data-id="${b.id}" data-dia="${b.dia || ''}">
    <span class="roda" style="--p:${p}">${s.estado === 'pronto' && icone('certo')}</span>
    <span class="cresce"><strong>${rotulo(b)}</strong><small>${b.dia && h`${diaMes(b.dia)} · `}${detalhe(b)}</small></span>
    ${b.formato && selo(b.formato)}<span class="fim">${fim}</span></button>`;
}

/** O mini-simulado que ficou do sábado: aberto até sexta. */
function miniAberto(agora) {
  const m = miniDe(agora); if (!m || m.data === agora) return ''; const estado = situacaoDoMini(m); if (estado === 'pronto') return '';
  const c = C.concursos.find(x => x.id === m.concurso), fim = somaDias(m.data, 6);
  return h`<section class="folha linha solta"><div class="cresce"><h2>Mini-simulado da semana</h2><p class="fraco menor">${c.nome}, ${m.itens} ${c.formato === 'CE' ? 'itens' : 'questões'}, ${m.minutos} minutos. ${fim === agora ? 'Hoje é o último dia.' : `Fica aberto até sexta, ${diaMes(fim)}.`}</p></div><button type="button" class="bt ${estado === 'meio' ? 'cheio' : ''}" data-acao="mini">${estado === 'meio' ? 'Continuar' : 'Começar'}</button></section>`;
}
/** Domingo e segunda: uma luz por mínimo do edital e o que mais rende na semana. */
function resumoDaSemana(agora) {
  if (![0, 1].includes(diaSemana(agora))) return ''; const s = semaforo(agora); if (!s.some(x => x.partes.some(p => p.chance !== null))) return '';
  const linhas = s.flatMap(x => [...x.partes, x.total].filter(Boolean).map(p => h`<div><strong>${x.c.nome}, ${p.nome.replace('Conhecimentos ', '').toLowerCase()}</strong>${luz(p.cor)}${p.chance !== null && h`<small>${num(p.nota)} de ${p.itens}, mínimo ${p.minimo}. Chance de passar: ${chanceEm(p.chance)}.</small>`}</div>`)), render = assuntosDaSemana(s);
  return h`<section class="folha"><h2>Semáforo da semana</h2><div class="luzes">${linhas}</div>${render.length > 0 && h`<h3>O que mais rende nesta semana</h3><div class="luzes">${render.map(a => h`<div><strong>${nomeTopico(a.topico)}</strong><button type="button" class="bt pequeno" data-acao="treinar" data-t="${a.topico}" data-f="${a.concurso.formato}">Treinar</button><small>${pct(a.taxa)} de acerto em ${a.n}. Cai ${a.concurso.nome === 'ANPD' ? 'na ANPD' : 'no BACEN'}.</small></div>`)}</div>`}<a class="menor" href="#/desempenho">Ver de onde vem</a></section>`;
}
/** Na semana da prova da ANPD: em que matérias marcar na dúvida, numa olhada. */
function planoDeMarcacao(agora) {
  const anpd = C.concursos.find(c => c.id.startsWith('anpd')), falta = diasEntre(agora, anpd.data); if (falta < 0 || falta > 6) return '';
  const c = calibragem(), nomes = v => c.grupos.filter(g => g.veredito === v).map(g => g.nome).join(', '), marque = nomes('marque'), branco = nomes('branco');
  return h`<section class="folha"><h2>Seu plano de marcação na ANPD</h2><div class="luzes">${[['Na dúvida, marque em', marque, 'sim'], ['Na dúvida, deixe em branco em', branco, 'nao']].filter(x => x[1]).map(([t, l]) => h`<div><strong>${t}</strong><small>${l}</small></div>`)}${!marque && !branco && h`<div><strong>Nenhuma matéria pende para um lado</strong><small>${c.duvida.veredito === 'cedo' ? 'Ainda há poucas respostas em dúvida para um conselho.' : `No geral, na dúvida: ${c.duvida.veredito === 'branco' ? 'deixe em branco' : c.duvida.veredito === 'marque' ? 'marque' : 'marcar e deixar em branco valem o mesmo'}.`}</small></div>`}</div><a class="bt pequeno" href="#/desempenho">Ver os números</a></section>`;
}

function semana(dia) {
  const seg = segundaDe(dia), agora = hoje();
  return h`<nav class="semana" aria-label="Dias da semana">${[...Array(7)].map((_, i) => {
    const d = somaDias(seg, i), bs = blocosDe(d), st = bs.map(b => situacaoDoBloco(b).estado);
    const cls = !bs.length ? '' : st.every(x => x === 'pronto') ? 'feito' : st.some(x => x !== 'novo') ? 'meio' : d < agora ? 'falta' : '';
    return h`<a href="#/hoje/${d}" class="${cls} ${d === agora ? 'e-hoje' : ''}" ${d === dia && h`aria-current="date"`} aria-label="${porExtenso(d)}">${SIGLAS_DIA[diaSemana(d)]}<b>${+d.slice(8)}</b><i></i></a>`;
  })}</nav>`;
}

export function render(el, { p1 }) {
  const agora = hoje(), dia = /^\d{4}-\d\d-\d\d$/.test(p1 || '') ? p1 : agora, eHoje = dia === agora;
  const blocos = blocosDe(dia), sem = semanaDe(dia), rev = fila(agora), atras = eHoje ? atrasados(agora) : [];
  const falta = blocos.filter(b => situacaoDoBloco(b).estado !== 'pronto').reduce((s, b) => s + minutosDo(b), 0);
  const marcos = C.cronograma.marcos.filter(m => m.data >= agora && diasEntre(agora, m.data) <= 10);
  const naSemana = [...E.tentativas.values()].filter(t => { const d = diaDe(t.respondida_em); return d >= segundaDe(dia) && d <= somaDias(segundaDe(dia), 6); }).length;

  el.innerHTML = h`
    <div class="prazos">${C.concursos.map(c => { const n = diasEntre(agora, c.data); return h`<div class="prazo ${c.id.split('-')[0]}"><b class="n">${n > 0 ? n : n === 0 ? 'hoje' : '✓'}</b><span>${c.nome}</span><span>${n > 0 ? `${n === 1 ? 'dia' : 'dias'} · ${diaMes(c.data)}` : n === 0 ? 'boa prova' : 'prova feita'}</span></div>`; })}</div>
    ${marcos.map(m => h`<div class="nota-aviso">${icone('alerta')}<span><strong>${diaMes(m.data)}</strong>: ${m.texto}</span></div>`)}
    <div class="cab"><div><h1>${eHoje ? 'Hoje' : porExtenso(dia)}</h1><p class="fraco menor">${sem ? h`${sem.n ? `Semana ${sem.n}` : 'Preparação'} · ${sem.titulo}` : 'Fora do cronograma'}</p></div>
      ${falta > 0 && h`<p class="fraco menor n">Faltam ${duracao(falta)}</p>`}</div>
    ${semana(dia)}
    ${eHoje && planoDeMarcacao(agora)}
    ${eHoje && miniAberto(agora)}
    ${eHoje && rev.hoje.length > 0 && h`<section class="folha linha solta">
      <div class="cresce"><h2>Revisão de erros</h2><p class="fraco menor">${plural(rev.hoje.length, 'questão', 'questões')} para hoje${rev.depois.length ? h`; mais ${rev.depois.length} nos próximos dias` : ''}</p></div>
      <button type="button" class="bt cheio" data-acao="revisar">Revisar</button></section>`}
    ${eHoje && resumoDaSemana(agora)}
    ${!Q.lista.length && h`<div class="nota-aviso">${icone('alerta')}<span>O banco de questões ainda não está neste aparelho. ${E.nuvem.email ? h`Abra o painel no computador e entre com este mesmo e-mail: as questões sobem sozinhas. Depois, toque em Procurar questões novas, em <a href="#/ajustes">Ajustes</a>.` : h`Abra <a href="#/ajustes">Ajustes</a> para entrar na sua conta ou importar o arquivo de questões.`}</span></div>`}
    ${blocos.length ? h`<section class="blocos" aria-label="Blocos do dia">${blocos.map(linhaBloco)}</section>`
      : vazio(dia < C.cronograma.inicio ? 'O cronograma ainda não começou' : 'Nada marcado para este dia', eHoje && rev.hoje.length ? 'Aproveite para revisar os erros.' : 'Use o dia para descansar ou treinar por conta própria.', h`<a class="bt" href="#/questoes">Escolher questões</a>`)}
    ${atras.length > 0 && h`<details class="folha"><summary class="linha" style="cursor:pointer"><h2 class="cresce">Ficou para trás</h2><span class="fraco menor">${plural(atras.length, 'bloco', 'blocos')}</span></summary>
      <div class="blocos" style="margin-top:12px">${atras.slice(-12).reverse().map(linhaBloco)}</div></details>`}
    <p class="mini">Nesta semana: ${plural(naSemana, 'questão respondida', 'questões respondidas')}. A meta do cronograma é de ${C.cronograma.meta_semanal} novas por semana.</p>`.s;
}

export const acoes = {
  async bloco(b) {
    const dia = b.dataset.dia, lista = dia ? blocosDe(dia) : blocosDe(location.hash.split('/')[2] || hoje());
    const url = await comecarBloco(lista.find(x => x.id === b.dataset.id));
    if (url) location.hash = url;
  },
  async revisar() { const url = await comecarRevisao(); if (url) location.hash = url; },
  async mini() { const url = await comecarMini(miniDe(hoje())); if (url) location.hash = url; },
  treinar: b => comFiltro({ disciplina: b.dataset.t.split('/')[0], topico: b.dataset.t, formato: b.dataset.f, situacao: 'todas' }),
};
