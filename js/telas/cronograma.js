import { h, selo } from '../ui.js';
import { C } from '../dados/conteudo.js';
import { blocosDe, situacaoDoBloco, hoje } from '../plano.js';
import { somaDias, diaMes, SIGLAS_DIA, diaSemana } from '../regras/datas.js';

export const titulo = 'Cronograma';

export function render(el) {
  const agora = hoje();
  el.innerHTML = h`<div class="cab"><div><h1 class="repete">Cronograma</h1><p class="fraco menor">Primeiro o que cai nas duas provas, depois o que é só de cada uma, e no fim simulados e segunda passada.</p></div></div>
    ${C.cronograma.semanas.map(s => {
      const dias = []; for (let d = s.de; d <= s.ate; d = somaDias(d, 1)) dias.push(d);
      const bs = dias.flatMap(blocosDe), prontos = bs.filter(b => situacaoDoBloco(b).estado === 'pronto').length, atual = agora >= s.de && agora <= s.ate;
      const marcos = C.cronograma.marcos.filter(m => m.data >= s.de && m.data <= s.ate);
      return h`<details class="folha" ${atual && 'open'}><summary class="linha" style="cursor:pointer;list-style:none"><span class="cresce"><strong style="font-weight:600">${s.n ? `Semana ${s.n}` : 'Preparação'}${atual ? ' · agora' : ''}</strong><br><span class="fraco menor n">${diaMes(s.de)} a ${diaMes(s.ate)} · ${s.titulo}</span></span><span class="menor fraco n">${prontos}/${bs.length}</span></summary>
        <ul class="menor" style="padding-left:1.1em;list-style:disc;display:grid;gap:3px">${s.foco.map(f => h`<li>${f}</li>`)}</ul>
        ${marcos.length > 0 && h`<p class="menor"><strong>${marcos.map(m => `${diaMes(m.data)}: ${m.texto}`).join(' · ')}</strong></p>`}
        <div class="blocos">${dias.map(d => { const b = blocosDe(d); return h`<a class="bloco" href="#/hoje/${d}"><span class="n" style="min-width:64px">${SIGLAS_DIA[diaSemana(d)]} ${diaMes(d)}</span><span class="cresce menor fraco">${b.length ? b.map(x => x.titulo || C.disciplinas.find(y => y.id === x.topicos?.[0]?.split('/')[0])?.nome).filter((x, i, l) => l.indexOf(x) === i).join(', ') : diaSemana(d) === 0 ? 'Revisão de erros' : 'Livre'}</span>${[...new Set(b.map(x => x.formato).filter(Boolean))].map(selo)}</a>`; })}</div></details>`; })}`.s;
  el.querySelector('details[open]')?.scrollIntoView({ block: 'start' });
}
