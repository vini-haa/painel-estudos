import { h, plural, aviso, selo, pct, vazio, manterFoco, umaVez } from '../ui.js';
import { E, abrirSessao, respostasDa } from '../estado.js';
import { C, Q, nomeTopico } from '../dados/conteudo.js';
import { embaralhar, agruparApoio } from '../regras/blocos.js';
import { contar } from '../regras/pontuacao.js';
import { diaDe, diaMes } from '../regras/datas.js';

export const titulo = 'Questões';
const PADRAO = { formato: '', disciplina: '', topico: '', reforco: '', situacao: 'novas', origem: '', qtd: '15' };
let F = { ...PADRAO, ...JSON.parse(localStorage.getItem('filtros') || '{}') };

function filtrar() {
  return Q.lista.filter(q => {
    if (q.situacao !== 'ok' || q.reservada) return false;
    if (F.formato && q.formato !== F.formato) return false;
    if (F.topico ? q.topico !== F.topico : F.disciplina && !q.topico.startsWith(F.disciplina + '/')) return false;
    if (F.reforco && !C.topicos.get(q.topico)?.reforco?.includes(F.reforco)) return false;
    if (F.origem && q.origem !== F.origem) return false;
    const u = E.ultima.get(q.id);
    return { todas: true, novas: !u, erradas: u?.correta === false, brancos: u?.correta === null, chutes: !!u?.chute, certas: u?.correta === true }[F.situacao];
  });
}
const opcoes = (lista, atual) => lista.map(([v, t]) => h`<option value="${v}" ${v === atual && 'selected'}>${t}</option>`);

export function render(el) {
  const d = C.disciplinas.find(x => x.id === F.disciplina), qs = filtrar();
  const recentes = [...E.sessoes.values()].filter(s => s.tipo !== 'simulado').sort((a, b) => b.iniciada_em.localeCompare(a.iniciada_em)).slice(0, 6);
  el.innerHTML = h`<div class="cab"><h1 class="repete">Questões</h1></div>
    <form class="folha" data-envia="treinar">
      <div class="fichas" role="group" aria-label="Formato">${[['', 'Todas'], ['CE', 'Certo ou Errado (ANPD)'], ['AE', 'A a E (BACEN)']].map(([v, t]) => h`<button type="button" data-acao="filtro" data-campo="formato" data-valor="${v}" aria-pressed="${F.formato === v}">${t}</button>`)}</div>
      <div class="grade">
        <label class="campo">Disciplina<select data-muda="filtro" name="disciplina">${opcoes([['', 'Todas'], ...C.disciplinas.map(x => [x.id, x.nome])], F.disciplina)}</select></label>
        <label class="campo">Tópico<select data-muda="filtro" name="topico" ${!d && 'disabled'}>${opcoes([['', 'Todos'], ...(d ? d.topicos.map(t => [`${d.id}/${t.id}`, t.nome]) : [])], F.topico)}</select></label>
        <label class="campo">Situação<select data-muda="filtro" name="situacao">${opcoes([['novas', 'Ainda não feitas'], ['erradas', 'Erradas'], ['brancos', 'Em branco'], ['chutes', 'Chutadas'], ['certas', 'Certas'], ['todas', 'Todas']], F.situacao)}</select></label>
        <label class="campo">Origem<select data-muda="filtro" name="origem">${opcoes([['', 'Provas e inéditas'], ['prova', 'Só de provas'], ['inedita', 'Só inéditas']], F.origem)}</select></label>
      </div>
      <div class="pilha"><p class="menor fraco">Pontos de reforço</p><div class="fichas">${Object.entries(C.reforcos).map(([v, t]) => h`<button type="button" data-acao="filtro" data-campo="reforco" data-valor="${v}" aria-pressed="${F.reforco === v}">${t}</button>`)}</div></div>
      <div class="linha solta"><p class="cresce"><strong class="n">${plural(qs.length, 'questão', 'questões')}</strong> <span class="fraco">com esses filtros</span></p>
        <label class="linha menor" style="gap:8px">Fazer<select class="solto" style="width:auto;min-height:40px" data-muda="filtro" name="qtd">${opcoes([['5', '5'], ['10', '10'], ['15', '15'], ['20', '20'], ['30', '30'], ['50', '50']], F.qtd)}</select></label>
        <button class="bt cheio" ${!qs.length && 'disabled'}>Treinar</button></div>
      ${!qs.length && h`<p class="menor fraco">${!Q.lista.length ? 'O banco ainda não está neste aparelho. Veja em Ajustes.' : F.situacao === 'novas' ? 'Você já fez todas deste filtro, ou o tópico ainda não tem questões no banco.' : 'Nenhuma questão nessa situação.'} <button type="button" class="liga" data-acao="limpar">Limpar filtros</button></p>`}
    </form>
    ${recentes.length > 0 && h`<section><h2 style="margin-bottom:8px">Últimos treinos</h2><div class="blocos">${recentes.map(s => {
      const r = respostasDa(s), c = contar(r.filter(Boolean)), t = [...new Set(s.questoes.map(id => Q.mapa.get(id)?.topico).filter(Boolean))];
      return h`<a class="bloco" href="#/sessao/${s.id}"><span class="cresce"><strong>${s.tipo === 'revisao' ? 'Revisão de erros' : t.length === 1 ? nomeTopico(t[0]) : C.disciplinas.filter(x => t.some(y => y.startsWith(x.id + '/'))).map(x => x.nome).slice(0, 2).join(', ') || 'Treino'}</strong><small>${diaMes(diaDe(s.iniciada_em))} · ${c.itens} de ${s.questoes.length}</small></span>${s.formato !== 'misto' && selo(s.formato)}<span class="fim"><b class="n">${c.itens ? pct(c.taxa) : '–'}</b></span></a>`; })}</div></section>`}`.s;
}
function mudar(campo, valor) {
  F[campo] = campo === 'reforco' && F.reforco === valor ? '' : valor;
  if (campo === 'disciplina') F.topico = '';
  localStorage.setItem('filtros', JSON.stringify(F)); const el = document.getElementById('tela'); manterFoco(el, () => render(el));
}
export const acoes = { filtro: b => mudar(b.dataset.campo, b.dataset.valor), limpar() { F = { ...PADRAO }; localStorage.removeItem('filtros'); render(document.getElementById('tela')); } };
export const mudancas = { filtro: el => mudar(el.name, el.value) };
export const envios = {
  treinar: umaVez(async () => {
    const qs = embaralhar(filtrar(), String(Date.now())).slice(0, +F.qtd); if (!qs.length) return aviso('Nenhuma questão com esses filtros.');
    const lista = agruparApoio(F.formato ? qs : [...qs].sort((a, b) => b.formato.localeCompare(a.formato))), f = new Set(lista.map(q => q.formato));
    const s = await abrirSessao({ tipo: 'livre', concurso: f.size > 1 ? 'comum' : [...f][0] === 'CE' ? 'anpd-2027' : 'bacen-2027', formato: f.size > 1 ? 'misto' : [...f][0], questoes: lista.map(q => q.id) });
    location.hash = '#/sessao/' + s.id;
  }),
};
/** Outras telas podem chegar aqui já com um filtro. */
export const comFiltro = f => { F = { ...PADRAO, ...f }; localStorage.setItem('filtros', JSON.stringify(F)); location.hash = '#/questoes'; };
