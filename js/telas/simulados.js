import { h, plural, aviso, num, selo, manterFoco, umaVez } from '../ui.js';
import { E, abrirSessao, respostasDa } from '../estado.js';
import { C, Q, concurso } from '../dados/conteudo.js';
import { comecarMini, miniDe, montar, situacaoDoMini, hoje } from '../plano.js';
import { pontuar, partesDaProva } from '../regras/pontuacao.js';
import { diaDe, diaMes, somaDias } from '../regras/datas.js';
import { minutosPara } from '../regras/ritmo.js';

export const titulo = 'Simulados';
let F = { concurso: 'anpd-2027', itens: '30' };
const TAMANHOS = { 'anpd-2027': [30, 60, 120], 'bacen-2027': [15, 30, 45, 90] };

/** O mini-simulado aberto nesta semana ou, se já foi feito, a data do próximo. */
function daSemana() {
  const agora = hoje(), m = miniDe(agora), texto = m => { const c = concurso(m.concurso); return `${c.nome}, ${m.itens} ${c.formato === 'CE' ? 'itens' : 'questões'}, ${m.minutos} minutos`; }, estado = m && situacaoDoMini(m);
  if (m && estado !== 'pronto') return h`<section class="folha linha solta"><div class="cresce"><h2>Mini-simulado da semana</h2><p class="fraco menor">${texto(m)}. Aberto até ${diaMes(somaDias(m.data, 6))}.</p></div><button type="button" class="bt cheio" data-acao="mini">${estado === 'meio' ? 'Continuar' : 'Começar'}</button></section>`;
  const prox = C.cronograma.minis.find(x => x.data > agora); return prox && h`<section class="folha"><h2>Mini-simulado da semana</h2><p class="fraco menor">O próximo abre no sábado, ${diaMes(prox.data)}: ${texto(prox)}.</p></section>`;
}

export function render(el, { p1 }) {
  const feitos = [...E.sessoes.values()].filter(s => s.tipo === 'simulado').sort((a, b) => b.iniciada_em.localeCompare(a.iniciada_em)), conc = concurso(F.concurso);
  const montado = montar(conc, +F.itens, 'previa'), vistas = montado.questoes.filter(id => E.ultima.has(id)).length;
  el.innerHTML = h`<div class="cab"><div><h1 class="repete">Simulados</h1><p class="fraco menor">Sem correção no meio. O resultado mostra os mínimos do edital.</p></div></div>
    ${daSemana()}
    <section class="folha"><h2>Montar um agora</h2>
      <div class="fichas" role="group" aria-label="Prova">${C.concursos.map(c => h`<button type="button" data-acao="opcao" data-campo="concurso" data-valor="${c.id}" aria-pressed="${F.concurso === c.id}">${c.nome} (${c.formato === 'CE' ? 'C/E' : 'A–E'})</button>`)}</div>
      <div class="fichas" role="group" aria-label="Tamanho">${TAMANHOS[F.concurso].map(n => h`<button type="button" data-acao="opcao" data-campo="itens" data-valor="${n}" aria-pressed="${+F.itens === n}">${n} ${conc.formato === 'CE' ? 'itens' : 'questões'}</button>`)}</div>
      <p class="fraco menor">${plural(montado.questoes.length, 'questão', 'questões')} na proporção do edital${montado.falta > 0 ? `. Faltam ${montado.falta} no banco para completar` : ''}${vistas ? `; ${vistas} você já respondeu antes` : ''}. Tempo: ${minutosPara(montado.questoes.map(() => conc.formato))} minutos.</p>
      <div class="linha"><button type="button" class="bt cheio" data-acao="criar" ${!montado.questoes.length && 'disabled'}>Começar</button></div></section>
    <section><h2 style="margin-bottom:8px">No cronograma</h2><div class="blocos">${C.cronograma.simulados.map(s => { const tem = Q.lista.filter(q => q.reservada === s.id).length, feito = feitos.find(x => x.bloco_id === s.id);
      return h`<button type="button" class="bloco ${feito?.encerrada_em ? 'pronto' : ''}" data-acao="previsto" data-id="${s.id}" ${p1 === s.id && 'style="background:var(--folha-2)"'}><span class="cresce"><strong>${s.titulo}</strong><small>${s.detalhe}</small></span>${s.formato === 'misto' ? h`${selo('CE')}${selo('AE')}` : s.formato && selo(s.formato)}<span class="fim"><b class="n">${diaMes(s.data)}</b><span>${feito ? feito.encerrada_em ? 'feito' : 'continuar' : tem ? plural(tem, 'questão', 'questões') : 'próximo lote'}</span></span></button>`; })}</div></section>
    ${feitos.length > 0 && h`<section><h2 style="margin-bottom:8px">Feitos</h2><div class="blocos">${feitos.map(s => { const c = concurso(s.concurso), r = respostasDa(s), ps = c && partesDaProva(c, s.questoes.map(id => Q.mapa.get(id))), n = s.encerrada_em && c ? pontuar(c, s.questoes.map((id, i) => ({ correta: r[i]?.correta ?? null, parte: ps[i] }))) : null;
      return h`<a class="bloco" href="#/sessao/${s.id}"><span class="cresce"><strong>${s.bloco_id?.startsWith('mini-') ? 'Mini-simulado ' : ''}${c?.nome || 'Simulado'}, ${plural(s.questoes.length, 'questão', 'questões')}</strong><small>${diaMes(diaDe(s.iniciada_em))}</small></span><span class="fim">${n ? h`<b class="n">${num(n.total)}</b><span>${n.passou ? 'acima dos mínimos' : 'abaixo de um mínimo'}</span>` : h`<b>continuar</b>`}</span></a>`; })}</div></section>`}`.s;
}
export const acoes = {
  async mini() { const url = await comecarMini(miniDe(hoje())); if (url) location.hash = url; },
  opcao(b) { F[b.dataset.campo] = b.dataset.valor; if (b.dataset.campo === 'concurso' && !TAMANHOS[F.concurso].includes(+F.itens)) F.itens = String(TAMANHOS[F.concurso][0]); manterFoco(document.getElementById('tela'), () => render(document.getElementById('tela'), {})); },
  criar: umaVez(async () => { const c = concurso(F.concurso), m = montar(c, +F.itens, String(Date.now())); const s = await abrirSessao({ tipo: 'simulado', concurso: c.id, formato: c.formato, questoes: m.questoes }); location.hash = '#/sessao/' + s.id; }),
  async previsto(b) {
    const s = C.cronograma.simulados.find(x => x.id === b.dataset.id), ja = [...E.sessoes.values()].find(x => x.bloco_id === s.id);
    if (ja) { location.hash = '#/sessao/' + ja.id; return; }
    const qs = Q.lista.filter(q => q.reservada === s.id).sort((a, x) => (x.parte === 'basicos' || x.parte === 'gerais') - (a.parte === 'basicos' || a.parte === 'gerais') || a.ordem - x.ordem || a.id.localeCompare(x.id));
    if (!qs.length) return aviso('As questões deste simulado ficam trancadas e entram em um próximo lote. Enquanto isso, monte um acima.', { tempo: 6000 });
    const n = await abrirSessao({ tipo: 'simulado', concurso: s.concurso, formato: s.formato, bloco_id: s.id, questoes: qs.map(q => q.id) }); location.hash = '#/sessao/' + n.id;
  },
};
