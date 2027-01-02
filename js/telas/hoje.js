import { h, icone, selo, vazio, plural, pct, umaVez } from '../ui.js';
import { E } from '../estado.js';
import { C, Q, concurso, nomeTopico } from '../dados/conteudo.js';
import { assuntosDoDia, blocosDe, calibragem, comecarAssunto, comecarBloco, comecarFrageis, comecarMini, comecarRevisao, fila, atrasados, frageis, gruposDaProva, miniDe, perdasDaSemana, semanaDe, situacaoDoBloco, situacaoDoMini, treinoRapido, hoje } from '../plano.js';
import { abrirLeitura, separarArtigos } from '../leitura.js';
import { TIPO } from './discursivas.js';
import { faixaDoAssunto } from '../regras/assuntos.js';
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
/** Domingo: os três assuntos que mais custaram pontos na semana, com a ficha e um treino de 10 questões. As luzes de cada mínimo ficam em Desempenho. */
function resumoDeDomingo(agora) {
  if (diaSemana(agora) !== 0) return ''; const l = perdasDaSemana(agora); if (!l.length) return '';
  return h`<section class="folha perdas"><h2>Onde estou perdendo ponto</h2><p class="fraco menor">Nesta semana, pelo que errei e pelo peso na prova.</p><ol>${l.map(x => h`<li><strong>${separarArtigos(nomeTopico(x.topico))[0]}</strong><small>Perdi ${x.perdidas} de ${x.n}, ${x.concurso.nome}</small><span class="linha"><button type="button" class="rapido" data-acao="ficha" data-t="${x.topico}" aria-label="${leituraDoAssunto(x.topico).nome}: ${nomeTopico(x.topico)}">${leituraDoAssunto(x.topico).nome}</button><button type="button" class="rapido" data-acao="treino10" data-t="${x.topico}" data-f="${x.concurso.formato}" aria-label="Treinar 10 questões: ${nomeTopico(x.topico)}">Treinar 10</button></span></li>`)}</ol><a class="menor" href="#/desempenho">Ver o semáforo das provas</a></section>`;
}
/** Acertos em dúvida ou no chute que já é hora de rever. */
function cartaoFragil(agora) {
  const f = frageis(agora), n = f.emAberto || f.hoje.length; if (!n) return '';
  return h`<section class="folha linha solta"><div class="cresce"><h2>Acertos frágeis</h2><p class="fraco menor">${f.emAberto ? `${f.emAberto === 1 ? 'Falta' : 'Faltam'} ${plural(n, 'questão', 'questões')}.` : `${plural(n, 'questão', 'questões')} que você acertou em dúvida ou no chute. ${f.minutos === 1 ? 'Um minuto' : `Uns ${f.minutos} minutos`}.`}</p></div><button type="button" class="bt" data-acao="frageis">${f.emAberto ? 'Continuar' : 'Rever'}</button></section>`;
}
/** Na semana da prova da ANPD: em que matérias marcar na dúvida, numa olhada. */
function planoDeMarcacao(agora) {
  const anpd = C.concursos.find(c => c.id.startsWith('anpd')), falta = diasEntre(agora, anpd.data); if (falta < 0 || falta > 6) return '';
  const c = calibragem(), nomes = v => c.grupos.filter(g => g.veredito === v).map(g => g.nome).join(', '), marque = nomes('marque'), branco = nomes('branco');
  return h`<section class="folha"><h2>Seu plano de marcação na ANPD</h2><div class="luzes">${[['Na dúvida, marque em', marque, 'sim'], ['Na dúvida, deixe em branco em', branco, 'nao']].filter(x => x[1]).map(([t, l]) => h`<div><strong>${t}</strong><small>${l}</small></div>`)}${!marque && !branco && h`<div><strong>Nenhuma matéria pende para um lado</strong><small>${c.duvida.veredito === 'cedo' ? 'Ainda há poucas respostas em dúvida para um conselho.' : `No geral, na dúvida: ${c.duvida.veredito === 'branco' ? 'deixe em branco' : c.duvida.veredito === 'marque' ? 'marque' : 'marcar e deixar em branco valem o mesmo'}.`}</small></div>`}</div><a class="bt pequeno" href="#/desempenho">Ver os números</a></section>`;
}

// ---------- assuntos do dia ----------
/** Onde ler sobre o assunto: a ficha, que já traz a explicação passo a passo, ou a lei, quando não há ficha. */
function leituraDoAssunto(id) {
  const [d, t] = id.split('/'), temFicha = C.catalogo.documentos.find(x => x.id === 'ficha-' + d)?.partes?.[t];
  return temFicha ? { doc: 'ficha-' + d, ancora: t, nome: 'Ficha' } : { ...C.topicos.get(id).leitura, nome: 'Lei' };
}
/** "Novo", "2 de 3 certas" (pouco para uma porcentagem) ou "64% de acerto", com uma cor discreta. */
function desempenho(x) {
  const f = faixaDoAssunto(x);
  return f === 'novo' ? h`<span class="novo">Novo</span>` : f === 'cedo' ? h`<span>${x.certas} de ${x.n} ${x.n === 1 ? 'certa' : 'certas'}</span>` : h`<span class="${f}">${pct(x.certas / x.n)} de acerto</span>`;
}
const cartao = ({ nome, foco, parte = 0, dados, botoes }) => h`<article class="assunto ${parte === 100 ? 'pronto' : ''}"><h3>${nome}</h3><p class="foco">${foco}</p><div class="pe"><p class="dados">${dados}</p>${botoes}</div>${parte > 0 && h`<i class="fio" style="width:${parte}%"></i>`}</article>`;
function cartaoDeAssunto(x) {
  const t = C.topicos.get(x.topico), nome = t.nome.replace(/\(arts?\. [^)]*\)/, m => m.replaceAll(' ', '\u00a0')),   // "(arts. 1º a 6º)" não quebra no meio
    parte = x.total ? Math.round(100 * x.feitas / x.total) : 0, ler = leituraDoAssunto(x.topico).nome;
  return cartao({ nome, foco: t.foco, parte,
    dados: h`${x.total > 0 && h`<span class="n feitas">${parte === 100 && icone('certo')}${x.feitas}/${x.total} ${x.total === 1 ? 'questão' : 'questões'}</span>`}<span class="historico">${desempenho(x)}${x.erros > 0 && h`<span class="pendentes" title="Erros deste assunto para revisar">${icone('erros')}${plural(x.erros, 'erro', 'erros')}<span class="so-leitor"> para revisar</span></span>`}</span>`,
    botoes: h`<button type="button" class="rapido" data-acao="ficha" data-t="${x.topico}" aria-label="${ler}: ${t.nome}">${ler}</button><button type="button" class="rapido" data-acao="assunto" data-t="${x.topico}" aria-label="Questões: ${t.nome}">Questões</button>` });
}
/** Simulado, mini-simulado e discursiva: não têm um assunto só, mas fazem parte do dia. */
function cartaoDeProva(b) {
  const s = situacaoDoBloco(b), texto = b.tipo === 'discursiva', botao = { novo: texto ? 'Escrever' : 'Começar', meio: 'Continuar', pronto: texto ? 'Ver texto' : 'Ver resultado' }[s.estado]; let nome, foco, quanto;
  if (texto) {
    const tema = C.temas.find(t => t.id === b.tema), c = concurso(tema.concurso);
    nome = tema.titulo; foco = `Discursiva ${c.nome === 'ANPD' ? 'da ANPD' : 'do BACEN'}: ${TIPO[tema.tipo].toLowerCase()} de até ${c.discursiva.linhas} linhas.`; quanto = duracao(minutosDo(b));
  } else {
    const g = gruposDaProva(b), n = g.reduce((x, y) => x + y.itens, 0);
    nome = rotulo(b); foco = g.length ? `Mais questões de: ${g.slice(0, 3).map(x => `${x.nome} (${x.itens})`).join(' · ')}${g.length > 3 ? ` · mais ${plural(g.length - 3, 'matéria', 'matérias')}` : ''}.` : b.detalhe; quanto = `${n ? plural(n, 'questão', 'questões') + ', ' : ''}${duracao(minutosDo(b))}`;
  }
  return cartao({ nome, foco, parte: s.estado === 'pronto' ? 100 : 0, dados: h`<span class="n feitas">${s.estado === 'pronto' ? h`${icone('certo')}${texto ? 'Feita' : 'Feito'}` : s.estado === 'meio' ? 'Em andamento' : quanto}</span>`, botoes: h`<button type="button" class="rapido" data-acao="bloco" data-id="${b.id}" aria-label="${botao}: ${nome}">${botao}</button>` });
}
/** Diagnóstico e pontos fracos: os assuntos principais em cartões, e o resto numa lista recolhida. */
function blocoMisto({ bloco: b, questoes, assuntos, principais, outros }, dia) {
  const onde = b.formato === 'CE' ? 'na ANPD' : 'no BACEN', fracos = `assuntos em que você mais perde pontos ${onde}`;
  const intro = b.adaptativo ? `os ${fracos}.${b.comecou || dia === hoje() ? '' : dia > hoje() ? ' A escolha é refeita no dia; hoje seriam estes.' : ' Começando agora, seriam estes.'}` : `${plural(questoes, 'questão', 'questões')} de ${assuntos} assuntos.${outros.length ? ` Estes são os que mais pesam ${onde}.` : ''}`;
  return h`<p class="menor fraco"><strong>${rotulo(b)}</strong>: ${intro}</p><div class="cartoes">${principais.map(cartaoDeAssunto)}</div>
    ${outros.length > 0 && h`<details class="outros"><summary>Ver os outros ${outros.length} assuntos</summary><ul>${outros.map(x => h`<li><button type="button" data-acao="ficha" data-t="${x.topico}"><span class="cresce">${nomeTopico(x.topico)}</span><span class="dados">${x.total > 0 && x.feitas >= x.total && icone('certo', 'Respondido')}${desempenho(x)}</span>${icone('ler')}<span class="so-leitor">Abrir ${leituraDoAssunto(x.topico).nome === 'Lei' ? 'a lei' : 'a ficha'}</span></button></li>`)}</ul></details>`}`;
}
function secaoDeAssuntos(dia) {
  const { normais, mistos, outros } = assuntosDoDia(dia), n = normais.length + mistos.reduce((s, m) => s + m.assuntos, 0), grade = l => l.length > 0 && h`<div class="cartoes">${l}</div>`, provas = outros.map(cartaoDeProva); if (!n && !outros.length) return '';
  return h`<section class="assuntos" aria-labelledby="t-assuntos"><div class="linha"><h2 class="cresce" id="t-assuntos">Assuntos do dia</h2><span class="mini n">${SIGLAS_DIA[diaSemana(dia)]} ${+dia.slice(8)}${n > 0 && ` · ${plural(n, 'assunto', 'assuntos')}`}</span></div>
    ${mistos.length ? h`${grade(normais.map(cartaoDeAssunto))}${mistos.map(m => blocoMisto(m, dia))}${grade(provas)}` : grade([...normais.map(cartaoDeAssunto), ...provas])}</section>`;
}

function semana(dia) {
  const seg = segundaDe(dia), agora = hoje();
  return h`<nav class="semana" aria-label="Dias da semana">${[...Array(7)].map((_, i) => {
    const d = somaDias(seg, i), bs = blocosDe(d), st = bs.map(b => situacaoDoBloco(b).estado);
    const cls = !bs.length ? '' : st.every(x => x === 'pronto') ? 'feito' : st.some(x => x !== 'novo') ? 'meio' : d < agora ? 'falta' : '';
    return h`<a href="#/hoje/${d}" class="${cls} ${d === agora ? 'e-hoje' : ''}" ${d === dia && h`aria-current="date"`} aria-label="${porExtenso(d)}">${SIGLAS_DIA[diaSemana(d)]}<b>${+d.slice(8)}</b><i></i></a>`;
  })}</nav>`;
}

/** O dia do endereço; sem data válida nele, hoje. */
const diaDaTela = (p = location.hash.split('/')[2]) => /^\d{4}-\d\d-\d\d$/.test(p || '') && !isNaN(Date.parse(p)) ? p : hoje();
export function render(el, { p1 }) {
  const agora = hoje(), dia = diaDaTela(p1), eHoje = dia === agora;
  const blocos = blocosDe(dia), sem = semanaDe(dia), rev = fila(agora), atras = eHoje ? atrasados(agora) : [];
  const falta = blocos.filter(b => situacaoDoBloco(b).estado !== 'pronto').reduce((s, b) => s + minutosDo(b), 0);
  const marcos = C.cronograma.marcos.filter(m => m.data >= agora && diasEntre(agora, m.data) <= 10);
  const seg = segundaDe(dia), dom = somaDias(seg, 6), naSemana = [...E.tentativas.values()].filter(t => { const d = diaDe(t.respondida_em); return d >= seg && d <= dom; }), novas = naSemana.filter(t => E.primeira.get(t.questao_id) === t).length, outraVez = naSemana.length - novas;

  el.innerHTML = h`
    <div class="prazos">${C.concursos.map(c => { const n = diasEntre(agora, c.data); return h`<div class="prazo ${c.id.split('-')[0]}"><b class="n">${n > 0 ? n : n === 0 ? 'hoje' : '✓'}</b><span>${c.nome}</span><span>${n > 0 ? `${n === 1 ? 'dia' : 'dias'} · ${diaMes(c.data)}` : n === 0 ? 'boa prova' : 'prova feita'}</span></div>`; })}</div>
    ${marcos.map(m => h`<div class="nota-aviso">${icone('alerta')}<span><strong>${diaMes(m.data)}</strong>: ${m.texto}</span></div>`)}
    <div class="cab"><div><h1>${eHoje ? 'Hoje' : porExtenso(dia)}</h1><p class="fraco menor">${sem ? h`${sem.n ? `Semana ${sem.n}` : 'Preparação'} · ${sem.titulo}` : 'Fora do cronograma'}</p></div>
      ${falta > 0 && h`<p class="fraco menor n">Faltam ${duracao(falta)}</p>`}</div>
    ${semana(dia)}
    ${eHoje && resumoDeDomingo(agora)}
    ${eHoje && planoDeMarcacao(agora)}
    ${eHoje && miniAberto(agora)}
    ${eHoje && rev.hoje.length > 0 && h`<section class="folha linha solta">
      <div class="cresce"><h2>Revisão de erros</h2><p class="fraco menor">${plural(rev.hoje.length, 'questão', 'questões')} para hoje${rev.depois.length ? h`; mais ${rev.depois.length} nos próximos dias` : ''}</p></div>
      <button type="button" class="bt cheio" data-acao="revisar">Revisar</button></section>`}
    ${eHoje && cartaoFragil(agora)}
    ${!Q.lista.length && h`<div class="nota-aviso">${icone('alerta')}<span>O banco de questões ainda não está neste aparelho. ${E.nuvem.email ? h`Abra o painel no computador e entre com este mesmo e-mail: as questões sobem sozinhas. Depois, toque em Procurar questões novas, em <a href="#/ajustes">Ajustes</a>.` : h`Abra <a href="#/ajustes">Ajustes</a> para entrar na sua conta ou importar o arquivo de questões.`}</span></div>`}
    ${blocos.length ? h`<section class="blocos" aria-label="Blocos do dia">${blocos.map(linhaBloco)}</section>`
      : vazio(dia < C.cronograma.inicio ? 'O cronograma ainda não começou' : 'Nada marcado para este dia', eHoje && rev.hoje.length ? 'Aproveite para revisar os erros.' : 'Use o dia para descansar ou treinar por conta própria.', h`<a class="bt" href="#/questoes">Escolher questões</a>`)}
    ${atras.length > 0 && h`<details class="folha"><summary class="linha" style="cursor:pointer"><h2 class="cresce">Ficou para trás</h2><span class="fraco menor">${plural(atras.length, 'bloco', 'blocos')}</span></summary>
      <div class="blocos" style="margin-top:12px">${atras.slice(-12).reverse().map(linhaBloco)}</div></details>`}
    <p class="mini">Nesta semana: ${plural(novas, 'questão nova', 'questões novas')}${outraVez > 0 && ` e ${outraVez} de revisão`}. A meta do cronograma é de ${C.cronograma.meta_semanal} novas.</p>
    ${secaoDeAssuntos(dia)}`.s;
}

export const acoes = {
  async bloco(b) {
    const dia = b.dataset.dia, lista = dia ? blocosDe(dia) : blocosDe(diaDaTela());
    const url = await comecarBloco(lista.find(x => x.id === b.dataset.id));
    if (url) location.hash = url;
  },
  ficha(b) { const r = leituraDoAssunto(b.dataset.t); return abrirLeitura(r.doc, r.ancora); },
  assunto: umaVez(async b => { const url = await comecarAssunto(diaDaTela(), b.dataset.t); if (url) location.hash = url; }),
  revisar: umaVez(async () => { const url = await comecarRevisao(); if (url) location.hash = url; }),
  async mini() { const url = await comecarMini(miniDe(hoje())); if (url) location.hash = url; },
  async frageis() { const url = await comecarFrageis(); if (url) location.hash = url; },
  treino10: umaVez(async b => { const url = await treinoRapido(b.dataset.t, b.dataset.f); if (url) location.hash = url; }),
};
