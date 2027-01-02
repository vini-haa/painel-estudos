import { h, icone, plural, vazio, aviso, selo, manterFoco, umaVez } from '../ui.js';
import { resumo, formatar, formulas } from '../texto.js';
import { E, ajustes, editarErro, criarErroManual, revisarManual, abrirSessao } from '../estado.js';
import { C, Q, nomeTopico, nomeDisciplina, leituraDaQuestao, rotuloLeitura } from '../dados/conteudo.js';
import { fila, comecarRevisao, provas, hoje } from '../plano.js';
import { situacaoDoErro } from '../regras/revisao.js';
import { diaMes } from '../regras/datas.js';
import { abrirLeitura } from '../leitura.js';

export const titulo = 'Erros';
let F = { disciplina: '', motivo: '', estado: 'abertos' }, aberto = null, limite = 30, novo = false;

const situ = e => situacaoDoErro(e, E.revisoesPorErro.get(e.id) || [], { provas: provas(), inicioReta: C.cronograma.inicio_reta });
const opcoes = (l, a) => l.map(([v, t]) => h`<option value="${v}" ${v === a && 'selected'}>${t}</option>`);

export function render(el) {
  const agora = hoje(), f = fila(agora), todos = [...E.erros.values()].filter(e => !e.excluido).map(e => ({ e, s: situ(e) }));
  const manuais = f.hoje.filter(x => !x.erro.questao_id || !Q.mapa.has(x.erro.questao_id)), noApp = f.hoje.length - manuais.length;
  const lista = todos.filter(({ e, s }) => (!F.disciplina || e.disciplina === F.disciplina) && (!F.motivo || (F.motivo === '-' ? !e.motivo : e.motivo === F.motivo)) && (F.estado === 'todos' || (F.estado === 'dominados' ? !s.etapa : F.estado === 'vencidos' ? s.etapa && s.data <= agora : F.estado === 'reincidentes' ? s.reincidencias > 0 : s.etapa)))
    .sort((a, b) => b.e.criado_em.localeCompare(a.e.criado_em));
  const motivos = new Map(); todos.forEach(({ e }) => motivos.set(e.motivo || 'Sem motivo', (motivos.get(e.motivo || 'Sem motivo') || 0) + 1));
  const maior = Math.max(1, ...motivos.values()), abertos = todos.filter(x => x.s.etapa).length;

  el.innerHTML = h`<div class="cab"><h1>Caderno de erros</h1><button type="button" class="bt pequeno" data-acao="novo">Anotar erro de fora</button></div>
    ${novo && h`<form class="folha" data-envia="novo"><div class="grade"><label class="campo">Disciplina<select name="disciplina" required>${opcoes(C.disciplinas.map(d => [d.id, d.nome]), '')}</select></label><label class="campo">Motivo<select name="motivo">${opcoes([['', 'Sem motivo'], ...ajustes().motivos.map(m => [m, m])], '')}</select></label></div>
      <label class="campo">O que você errou<textarea name="anotacao" required placeholder="Ex.: confundi convalidação com revogação"></textarea></label><label class="campo">A regra certa<textarea name="regra"></textarea></label><div class="linha"><button class="bt cheio">Guardar</button><button type="button" class="bt" data-acao="novo">Cancelar</button></div></form>`}
    ${!todos.length && !novo ? vazio('Seu caderno está vazio', 'Cada questão errada ou em branco entra aqui sozinha, com data de revisão marcada.', h`<a class="bt" href="#/hoje">Ir para os blocos de hoje</a>`) : h`
    <section class="folha linha solta"><div class="cresce"><h2>${noApp ? plural(noApp, 'questão para revisar hoje', 'questões para revisar hoje') : 'Nenhuma revisão de questão para hoje'}</h2>
      <p class="fraco menor">${f.depois.length ? `${f.depois.length} passam para os próximos dias. ` : ''}${plural(abertos, 'erro aberto', 'erros abertos')}, ${plural(todos.length - abertos, 'dominado', 'dominados')}.</p></div>${noApp > 0 && h`<button type="button" class="bt cheio" data-acao="revisar">Revisar</button>`}</section>
    ${manuais.length > 0 && h`<section class="folha"><h2>Anotações para revisar</h2>${manuais.map(({ erro: e }) => h`<div class="pilha" style="border-top:1px solid var(--linha);padding-top:10px"><p>${e.anotacao || resumo(e.regra)}</p>${e.regra && h`<p class="fraco">${e.regra}</p>`}<div class="linha"><button type="button" class="bt pequeno" data-acao="manual" data-id="${e.id}" data-ok="1">Lembrei</button><button type="button" class="bt pequeno" data-acao="manual" data-id="${e.id}">Não lembrei</button></div></div>`)}</section>`}
    ${todos.length > 4 && h`<section class="folha"><h2>Por que você erra</h2><div>${[...motivos].sort((a, b) => b[1] - a[1]).map(([m, n]) => h`<div class="faixa"><span>${m}</span><span class="fio"><i style="width:${n / maior * 100}%"></i></span><span class="n" style="text-align:right">${n}</span></div>`)}</div></section>`}
    <section class="pilha"><div class="grade"><label class="campo">Mostrar<select data-muda="filtro" name="estado">${opcoes([['abertos', 'Erros abertos'], ['vencidos', 'Com revisão vencida'], ['reincidentes', 'Reincidentes'], ['dominados', 'Dominados'], ['todos', 'Todos']], F.estado)}</select></label>
      <label class="campo">Disciplina<select data-muda="filtro" name="disciplina">${opcoes([['', 'Todas'], ...C.disciplinas.filter(d => todos.some(x => x.e.disciplina === d.id)).map(d => [d.id, d.nome])], F.disciplina)}</select></label>
      <label class="campo">Motivo<select data-muda="filtro" name="motivo">${opcoes([['', 'Todos'], ['-', 'Sem motivo'], ...ajustes().motivos.map(m => [m, m])], F.motivo)}</select></label></div>
      ${lista.length ? h`<div class="blocos">${lista.slice(0, limite).map(cartao)}</div>` : h`<p class="fraco">Nenhum erro com esses filtros.</p>`}
      ${lista.length > limite && h`<button type="button" class="bt" data-acao="maisum">Mostrar mais ${Math.min(30, lista.length - limite)}</button>`}</section>`}`.s;
  formulas(el);
}
function cartao({ e, s }) {
  const q = Q.mapa.get(e.questao_id), abre = aberto === e.id, venc = s.etapa && s.data <= hoje();
  return h`<div><button type="button" class="bloco" data-acao="abrir" data-id="${e.id}" aria-expanded="${abre}"><span class="cresce"><strong>${q ? resumo(q.enunciado, 120) : e.anotacao || 'Anotação'}</strong>
      <small>${e.topico ? nomeTopico(e.topico) : nomeDisciplina(e.disciplina)}${e.motivo ? ' · ' + e.motivo : ''}${s.reincidencias ? ` · errou de novo ${s.reincidencias}×` : ''}</small></span>${q && selo(q.formato)}<span class="fim"><b style="font-size:.875rem">${s.etapa ? `${s.etapa}ª revisão` : 'Dominado'}</b>${s.etapa ? h`<span>${venc ? 'vencida' : diaMes(s.data)}</span>` : ''}</span></button>
    ${abre && h`<div style="padding:4px 16px 16px" class="pilha">${q ? h`<div class="questao" style="font-size:1rem">${formatar(q.enunciado, { citar: true })}</div><p class="menor"><strong>Gabarito: ${q.formato === 'CE' ? (q.gabarito === 'C' ? 'Certo' : 'Errado') : h`${q.gabarito}) ${resumo(q.alternativas['ABCDE'.indexOf(q.gabarito)], 300)}`}</strong></p><div class="menor fraco">${formatar(q.comentario)}</div>` : ''}
      <div class="fichas">${ajustes().motivos.map(m => h`<button type="button" data-acao="motivo" data-id="${e.id}" data-m="${m}" aria-pressed="${e.motivo === m}">${m}</button>`)}</div>
      <label class="campo">A regra certa, com as suas palavras<textarea data-muda="regra" data-id="${e.id}">${e.regra || ''}</textarea></label>
      <div class="linha solta">${q && h`<button type="button" class="bt pequeno ler" data-acao="ler" data-id="${q.id}">${icone('ler')}${rotuloLeitura(leituraDaQuestao(q))}</button><button type="button" class="bt pequeno" data-acao="refazer" data-id="${q.id}">Refazer</button>`}<button type="button" class="bt pequeno perigo" data-acao="excluir" data-id="${e.id}">Tirar do caderno</button></div></div>`}</div>`;
}
const de = () => render(document.getElementById('tela'));
export const acoes = {
  novo() { novo = !novo; de(); }, abrir(b) { aberto = aberto === b.dataset.id ? null : b.dataset.id; const y = scrollY; de(); scrollTo(0, y); }, maisum() { limite += 30; de(); },
  revisar: umaVez(async () => { const u = await comecarRevisao(); if (u) location.hash = u; }),
  motivo(b) { const e = E.erros.get(b.dataset.id); editarErro(e.id, { motivo: e.motivo === b.dataset.m ? null : b.dataset.m }); const y = scrollY; de(); scrollTo(0, y); },
  ler(b) { const r = leituraDaQuestao(Q.mapa.get(b.dataset.id)); abrirLeitura(r.doc, r.ancora, r); },
  refazer: umaVez(async b => { const q = Q.mapa.get(b.dataset.id), s = await abrirSessao({ tipo: 'revisao', concurso: 'comum', formato: q.formato, questoes: [q.id] }); location.hash = '#/sessao/' + s.id; }),
  manual: umaVez(async b => { await revisarManual(b.dataset.id, !!b.dataset.ok); de(); }, 250),
  async excluir(b) { const id = b.dataset.id; await editarErro(id, { excluido: true }); aberto = null; de(); aviso('Saiu do caderno.', { acao: 'Desfazer', aoAcao: async () => { await editarErro(id, { excluido: false }); de(); } }); },
};
export const mudancas = { filtro(el) { F[el.name] = el.value; limite = 30; manterFoco(document.getElementById('tela'), de); }, regra: el => editarErro(el.dataset.id, { regra: el.value.trim() || null }) };
export const envios = { async novo(f) { await criarErroManual({ disciplina: f.disciplina.value, topico: null, motivo: f.motivo.value || null, anotacao: f.anotacao.value.trim(), regra: f.regra.value.trim() || null }); novo = false; de(); aviso('Guardado. A primeira revisão cai no próximo domingo.'); } };
