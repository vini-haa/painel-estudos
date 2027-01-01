import { h, plural, aviso, num, selo, manterFoco } from '../ui.js';
import { E, abrirSessao, respostasDa } from '../estado.js';
import { C, Q, concurso } from '../dados/conteudo.js';
import { embaralhar, agruparApoio } from '../regras/blocos.js';
import { pontuar, partesDaProva } from '../regras/pontuacao.js';
import { diaDe, diaMes } from '../regras/datas.js';

export const titulo = 'Simulados';
let F = { concurso: 'anpd-2027', itens: '30' };
const TAMANHOS = { 'anpd-2027': [30, 60, 120], 'bacen-2027': [15, 30, 45, 90] };

/** Divide `total` na proporção do edital, sem sobrar nem faltar: arredonda para baixo e dá o resto a quem perdeu mais. */
export function repartir(grupos, total) {
  const cheio = grupos.reduce((s, g) => s + g.itens, 0), exato = grupos.map(g => g.itens * total / cheio), n = exato.map(x => Math.max(1, Math.floor(x)));
  const ordem = exato.map((x, i) => i).sort((a, b) => (exato[b] - n[b]) - (exato[a] - n[a]));
  for (let falta = total - n.reduce((a, b) => a + b, 0), i = 0; falta > 0; falta--, i++) n[ordem[i % ordem.length]]++;
  for (let sobra = n.reduce((a, b) => a + b, 0) - total; sobra > 0; sobra--) { const m = n.indexOf(Math.max(...n)); if (n[m] < 2) break; n[m]--; }
  return n;
}
/** Monta a prova na proporção do edital: cada grupo recebe a sua parte, com questões ainda não vistas. */
export function montar(conc, total, semente) {
  const alvos = repartir(conc.partes.flatMap(p => p.grupos), total), usadas = new Set(), saida = [];
  const base = Q.lista.filter(q => q.formato === conc.formato && q.situacao === 'ok' && !q.reservada);
  const combina = (t, ps) => ps.some(p => p.endsWith('/*') ? t.startsWith(p.slice(0, -1)) : p === t);
  let falta = 0;
  for (const p of conc.partes) {
    const parte = [];
    for (const g of p.grupos) {
      const alvo = alvos.shift();
      const pode = embaralhar(base.filter(q => !usadas.has(q.id) && combina(q.topico, g.topicos)), semente + g.nome).sort((a, b) => E.ultima.has(a.id) - E.ultima.has(b.id));
      const pega = pode.slice(0, alvo); falta += alvo - pega.length; pega.forEach(q => usadas.add(q.id)); parte.push(...agruparApoio(pega));
    }
    saida.push(...parte);
  }
  return { questoes: saida.map(q => q.id), falta };
}

export function render(el, { p1 }) {
  const feitos = [...E.sessoes.values()].filter(s => s.tipo === 'simulado').sort((a, b) => b.iniciada_em.localeCompare(a.iniciada_em)), conc = concurso(F.concurso);
  const montado = montar(conc, +F.itens, 'previa'), vistas = montado.questoes.filter(id => E.ultima.has(id)).length;
  el.innerHTML = h`<div class="cab"><div><h1 class="repete">Simulados</h1><p class="fraco menor">Sem correção no meio. O resultado mostra os mínimos do edital.</p></div></div>
    <section class="folha"><h2>Montar um agora</h2>
      <div class="fichas" role="group" aria-label="Prova">${C.concursos.map(c => h`<button type="button" data-acao="opcao" data-campo="concurso" data-valor="${c.id}" aria-pressed="${F.concurso === c.id}">${c.nome} (${c.formato === 'CE' ? 'C/E' : 'A–E'})</button>`)}</div>
      <div class="fichas" role="group" aria-label="Tamanho">${TAMANHOS[F.concurso].map(n => h`<button type="button" data-acao="opcao" data-campo="itens" data-valor="${n}" aria-pressed="${+F.itens === n}">${n} ${conc.formato === 'CE' ? 'itens' : 'questões'}</button>`)}</div>
      <p class="fraco menor">${plural(montado.questoes.length, 'questão', 'questões')} na proporção do edital${montado.falta > 0 ? `. Faltam ${montado.falta} no banco para completar` : ''}${vistas ? `; ${vistas} você já respondeu antes` : ''}. Tempo: ${Math.round(montado.questoes.length * (conc.formato === 'CE' ? 1.9 : 3.3))} minutos.</p>
      <div class="linha"><button type="button" class="bt cheio" data-acao="criar" ${!montado.questoes.length && 'disabled'}>Começar</button></div></section>
    <section><h2 style="margin-bottom:8px">No cronograma</h2><div class="blocos">${C.cronograma.simulados.map(s => { const tem = Q.lista.filter(q => q.reservada === s.id).length, feito = feitos.find(x => x.bloco_id === s.id);
      return h`<button type="button" class="bloco ${feito?.encerrada_em ? 'pronto' : ''}" data-acao="previsto" data-id="${s.id}" ${p1 === s.id && 'style="background:var(--folha-2)"'}><span class="cresce"><strong>${s.titulo}</strong><small>${s.detalhe}</small></span>${s.formato === 'misto' ? h`${selo('CE')}${selo('AE')}` : s.formato && selo(s.formato)}<span class="fim"><b class="n">${diaMes(s.data)}</b><span>${feito ? feito.encerrada_em ? 'feito' : 'continuar' : tem ? plural(tem, 'questão', 'questões') : 'próximo lote'}</span></span></button>`; })}</div></section>
    ${feitos.length > 0 && h`<section><h2 style="margin-bottom:8px">Feitos</h2><div class="blocos">${feitos.map(s => { const c = concurso(s.concurso), r = respostasDa(s), ps = c && partesDaProva(c, s.questoes.map(id => Q.mapa.get(id))), n = s.encerrada_em && c ? pontuar(c, s.questoes.map((id, i) => ({ correta: r[i]?.correta ?? null, parte: ps[i] }))) : null;
      return h`<a class="bloco" href="#/sessao/${s.id}"><span class="cresce"><strong>${c?.nome || 'Simulado'}, ${plural(s.questoes.length, 'questão', 'questões')}</strong><small>${diaMes(diaDe(s.iniciada_em))}</small></span><span class="fim">${n ? h`<b class="n">${num(n.total)}</b><span>${n.passou ? 'acima dos mínimos' : 'abaixo de um mínimo'}</span>` : h`<b>continuar</b>`}</span></a>`; })}</div></section>`}`.s;
}
export const acoes = {
  opcao(b) { F[b.dataset.campo] = b.dataset.valor; if (b.dataset.campo === 'concurso' && !TAMANHOS[F.concurso].includes(+F.itens)) F.itens = String(TAMANHOS[F.concurso][0]); manterFoco(document.getElementById('tela'), () => render(document.getElementById('tela'), {})); },
  async criar() { const c = concurso(F.concurso), m = montar(c, +F.itens, String(Date.now())); const s = await abrirSessao({ tipo: 'simulado', concurso: c.id, formato: c.formato, questoes: m.questoes }); location.hash = '#/sessao/' + s.id; },
  async previsto(b) {
    const s = C.cronograma.simulados.find(x => x.id === b.dataset.id), ja = [...E.sessoes.values()].find(x => x.bloco_id === s.id);
    if (ja) { location.hash = '#/sessao/' + ja.id; return; }
    const qs = Q.lista.filter(q => q.reservada === s.id).sort((a, x) => (x.parte === 'basicos' || x.parte === 'gerais') - (a.parte === 'basicos' || a.parte === 'gerais') || a.ordem - x.ordem || a.id.localeCompare(x.id));
    if (!qs.length) return aviso('As questões deste simulado ficam trancadas e entram em um próximo lote. Enquanto isso, monte um acima.', { tempo: 6000 });
    const n = await abrirSessao({ tipo: 'simulado', concurso: s.concurso, formato: s.formato, bloco_id: s.id, questoes: qs.map(q => q.id) }); location.hash = '#/sessao/' + n.id;
  },
};
