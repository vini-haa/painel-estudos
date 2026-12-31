import { h, icone, selo, vazio, plural, pct } from '../ui.js';
import { E } from '../estado.js';
import { C, Q, nomeTopico } from '../dados/conteudo.js';
import { blocosDe, situacaoDoBloco, comecarBloco, comecarRevisao, fila, atrasados, semanaDe, hoje } from '../plano.js';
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
    ${eHoje && rev.hoje.length > 0 && h`<section class="folha linha solta">
      <div class="cresce"><h2>Revisão de erros</h2><p class="fraco menor">${plural(rev.hoje.length, 'questão', 'questões')} para hoje${rev.depois.length ? h`; mais ${rev.depois.length} nos próximos dias` : ''}</p></div>
      <button type="button" class="bt cheio" data-acao="revisar">Revisar</button></section>`}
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
};
