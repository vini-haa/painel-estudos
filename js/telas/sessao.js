// Resolver questões: bloco, treino livre, revisão e simulado.
import { h, bruto, icone, selo, aviso, tempo, pct, num, plural, vazio, confirmou } from '../ui.js';
import { formatar, formulas } from '../texto.js';
import { E, ajustes, responder, encerrarSessao, respostasDa, certezaDa, editarErro, entregarSimulado, guardarRascunho, lerRascunho } from '../estado.js';
import { C, Q, concurso, nomeTopico, nomeDisciplina, leituraDaQuestao, rotuloLeitura, explicacaoDe, fichaDe } from '../dados/conteudo.js';
import { contar, pontuar, partesDaProva } from '../regras/pontuacao.js';
import { NIVEIS } from '../regras/risco.js';
import { minSeg, minutosPara, ritmoDe } from '../regras/ritmo.js';
import { abrirLeitura, fecharLeitura, questaoMudou } from '../leitura.js';

const PALAVRA = { C: 'Certo', E: 'Errado' };
const dizer = (q, r) => r === null || r === undefined ? 'em branco' : q.formato === 'CE' ? PALAVRA[r] : r;
let v = null; // o que está na tela: { id, i, escolha, nivel, perguntando, desde, resumo, rascunho, relogio, riscadas }

export const titulo = 'Questões';
const sessao = () => E.sessoes.get(v.id);
const questao = () => Q.mapa.get(sessao().questoes[v.i]);
const eSimulado = s => s.tipo === 'simulado' && !s.encerrada_em;
/** Alternativas riscadas, por questão ({ id: 'AC' }). Ficam só neste aparelho (no simulado, dentro do rascunho) e não contam como resposta. */
const riscadas = () => (v.rascunho || v).riscadas ||= {};
/** Minutos do simulado: os do cronograma ou, no montado na hora, o tempo por questão de cada banca. */
const limiteDe = s => C.cronograma?.simulados.find(x => x.id === s.bloco_id)?.minutos || minutosPara(s.questoes.map(id => Q.mapa.get(id)?.formato));

/** p2: número de uma questão do assunto por onde começar (vem dos Assuntos do dia). As dele vão primeiro; as outras do bloco, depois. */
export async function render(el, { p1, p2 }) {
  const s = E.sessoes.get(p1);
  if (!s) { el.innerHTML = vazio('Sessão não encontrada', 'Ela pode estar em outro aparelho que ainda não sincronizou.', h`<a class="bt" href="#/hoje">Voltar para hoje</a>`).s; return; }
  if (!v || v.id !== p1) {
    sair();
    const r = respostasDa(s), primeira = r.findIndex(x => !x), assunto = Q.mapa.get(s.questoes[+p2 - 1])?.topico, dele = assunto ? r.findIndex((x, i) => !x && Q.mapa.get(s.questoes[i])?.topico === assunto) : -1;
    v = { id: p1, i: Math.max(0, dele < 0 ? primeira : dele), assunto: dele < 0 ? null : assunto, escolha: null, nivel: 1, perguntando: false, desde: Date.now(), resumo: !!s.encerrada_em || primeira < 0, rascunho: null };
    if (eSimulado(s)) {
      v.rascunho = (await lerRascunho(s.id)) || { respostas: {}, gasto: 0, i: 0, limite: limiteDe(s) };
      const br = v.rascunho.brancos;   // já entregou e parou nos palpites dos brancos
      v.i = br ? s.questoes.indexOf(br.find(id => !v.rascunho.palpites?.[id]) || br.at(-1)) : v.rascunho.i; v.resumo = false; v.nivel = v.rascunho.certeza?.[s.questoes[v.i]] || 1; if (!br) v.relogio = setInterval(tique, 1000);
    }
  }
  desenhar(el);
}
/** Chegaram respostas do outro aparelho ou de outra janela. No meio da questão nada muda, a não ser que justamente ela tenha chegado respondida, ou o simulado entregue. */
export function chegou() {
  const s = v && sessao(); if (!s) return;
  if (v.rascunho && s.encerrada_em) { clearInterval(v.relogio); v = null; render(document.getElementById('tela'), { p1: s.id }); scrollTo(0, 0); return aviso('Este simulado já foi entregue em outra tela.', { tempo: 5000 }); }
  if (!v.rascunho && !v.resumo && !v.gravando && respostasDa(s)[v.i] && !document.querySelector('.retorno')) { desenhar(); aviso('Esta questão já foi respondida em outra tela.', { tempo: 4500 }); }
}
export function sair() { if (v?.relogio) clearInterval(v.relogio); if (v?.rascunho && E.sessoes.get(v.id) && !sessao().encerrada_em) guardarRascunho(v.id, v.rascunho); v = null; }

function desenhar(el = document.getElementById('tela')) {
  const s = sessao();
  if (v.resumo) return resumo(el, s);
  const q = questao();
  if (!q) { el.innerHTML = vazio('Questão fora do banco', 'Ela foi retirada ou ainda não baixou neste aparelho.', h`<button type="button" class="bt" data-acao="seguir">Pular</button>`).s; return; }
  const sim = eSimulado(s), resp = respostasDa(s), dada = sim ? null : resp[v.i];
  const anterior = v.i > 0 && Q.mapa.get(s.questoes[v.i - 1]);
  const apoio = q.apoio && Q.apoios.get(q.apoio), antes = el.querySelector(`#questao[data-id="${q.id}"] .apoio`), aberto = antes ? antes.open : !(anterior && anterior.apoio === q.apoio);
  el.innerHTML = h`
    <div class="sessao-topo"><button type="button" class="icone" data-acao="fechar" aria-label="Sair" style="margin-left:-12px">${icone('fechar')}</button>
      <h1>${s.tipo === 'revisao' ? 'Revisão de erros' : s.bloco_id?.startsWith('frageis-') ? 'Acertos frágeis' : s.tipo === 'simulado' ? (s.bloco_id?.startsWith('mini-') ? 'Mini-simulado' : 'Simulado') : nomeTopico(q.topico)}</h1>
      ${sim ? h`<span class="relogio" id="relogio">${tempo(v.rascunho.limite * 60 - v.rascunho.gasto)}</span>` : tempoDaQuestao(dada)}<span class="n">${v.i + 1}/${s.questoes.length}</span></div>
    ${s.questoes.length <= 60 && h`<div class="andamento"><div class="trilho" aria-hidden="true">${s.questoes.map((id, i) => { const r = resp[i]; return h`<i class="${sim ? (v.rascunho.respostas[id] ? 'dada' : '') : r ? r.correta === null ? 'vago' : r.correta ? 'sim' : 'nao' : ''} ${i === v.i ? 'aqui' : ''}"></i>`; })}</div>${!sim && contas(s, resp)}</div>`}
    <article class="questao" id="questao" data-id="${q.id}">
      <p class="mini linha" style="gap:8px">${selo(q.formato)}<span>${q.prova ? `${q.prova.orgao} ${q.prova.ano}, ${q.formato === 'CE' ? 'item' : 'questão'} ${q.prova.numero}` : 'Questão inédita'}${s.tipo !== 'bloco' || s.bloco_id?.startsWith('frageis-') ? ' · ' + nomeTopico(q.topico) : ''}</span></p>
      ${apoio && h`<details class="apoio" ${aberto && 'open'}><summary data-acao="apoio">Texto de apoio</summary><div>${formatar(apoio)}</div></details>`}
      ${q.comando && h`<div class="comando">${formatar(q.comando)}</div>`}
      <div>${formatar(q.enunciado, { citar: true })}</div>
      ${q.alternativas && h`<div class="opcoes" role="group" aria-label="Alternativas">${q.alternativas.map((a, i) => {
        const L = 'ABCDE'[i], cls = dada ? (L === q.gabarito ? 'gabarito' : '') + (L === dada.resposta ? ' minha' : '') : '';
        return h`<div class="alt"><button type="button" class="opcao ${cls}" data-acao="escolher" data-letra="${L}" aria-pressed="${dada?.resposta === L}" ${dada && 'disabled'}><b>${L}</b><span>${formatar(a)}</span></button>
          ${!dada && h`<button type="button" class="risca" data-acao="riscar" data-letra="${L}" aria-label="Riscar a alternativa ${L}">${icone('fechar')}</button>`}</div>`;
      })}</div>${!dada && h`<button type="button" class="liga menor limpa" data-acao="limpar-riscos" hidden>Limpar riscos</button>`}`}
    </article>
    ${dada && retorno(q, dada, s)}
    <div class="acoes">${dada && depois(q, dada, s)}</div>`.s;
  if (!dada) pintar();
  formulas(el);
}

/** Mostra a escolha, as riscadas e os botões sem redesenhar a questão: o texto de apoio e a rolagem ficam como estavam. */
function pintar() {
  const s = sessao(), q = questao(), sim = eSimulado(s), escolhida = sim ? v.rascunho.respostas[q.id] : v.escolha, fora = riscadas()[q.id] || '';
  for (const { children: [op, x] } of document.querySelectorAll('#questao .alt')) {
    const L = op.dataset.letra, r = fora.includes(L);
    op.parentElement.classList.toggle('fora', r); op.setAttribute('aria-pressed', L === escolhida);
    x.setAttribute('aria-pressed', r); x.title = `${r ? 'Restaurar' : 'Riscar'} (Shift+${L})`;
  }
  const limpa = document.querySelector('.limpa'); if (limpa) limpa.hidden = !fora;
  if (sim) document.querySelectorAll('.trilho i')[v.i]?.classList.toggle('dada', !!escolhida);
  document.querySelector('.acoes').innerHTML = (sim ? controlesSimulado(q, s, escolhida) : controles(q)).s;
}

/** Certas, erradas e em branco até aqui, ao lado da barra. Aparece desde o começo, para a barra não mudar de tamanho. */
function contas(s, resp) {
  const c = contar(resp.filter(Boolean)), ce = s.formato !== 'AE', l = [['sim', 'certo', c.certos], ['nao', 'fechar', c.errados], ...(ce ? [['vago', 'branco', c.brancos]] : [])];
  return h`<p class="contas n" role="img" aria-label="Até aqui: ${plural(c.certos, 'certa', 'certas')}, ${plural(c.errados, 'errada', 'erradas')}${ce ? ` e ${c.brancos} em branco` : ''}">${l.map(([cls, ic, n]) => h`<span class="${n ? cls : ''}">${icone(ic)}${n}</span>`)}</p>`;
}
/** Tempo da questão: recolhido num ícone, para não distrair; tocado, mostra os segundos. A escolha fica guardada neste aparelho. */
const mostraTempo = () => localStorage.getItem('ritmo') === '1', passou = () => Math.max(0, (Date.now() - v.desde) / 1000);
const tempoDaQuestao = dada => { const abre = mostraTempo(); return h`<button type="button" class="icone ritmo" data-acao="ritmo" aria-pressed="${abre}"><span class="so-leitor">Tempo desta questão</span>${icone('simulados')}${abre && h`<span class="n" id="passou">${tempo(dada ? dada.tempo_seg || 0 : passou())}</span>`}</button>`; };
setInterval(() => { const x = document.getElementById('passou'); if (x && v && !v.resumo && !v.rascunho && !document.hidden && !document.querySelector('.retorno')) x.textContent = tempo(passou()); }, 1000);
// com o app fora da tela, o tempo da questão não corre
document.addEventListener('visibilitychange', () => { if (!v) return; if (document.hidden) { v.saiu = Date.now(); if (v.rascunho) guardarRascunho(v.id, v.rascunho).catch(() => {}); } else if (v.saiu) { v.desde += Date.now() - v.saiu; v.saiu = null; } });

/** Quanta certeza a pessoa tem. "Tenho certeza" já vem marcado, e quem sabe não dá nenhum toque a mais. */
const niveis = (n, teclas = true) => h`<div class="nivel" role="group" aria-label="Quanta certeza você tem?">${Object.entries(NIVEIS).map(([k, t]) => h`<button type="button" aria-pressed="${n === +k}" data-acao="nivel" data-n="${k}">${t}${teclas && h` <span class="tecla">${k}</span>`}</button>`)}</div>`;
/** Deixou em branco: o que marcaria se fosse obrigado? Só assim dá para saber se o branco está custando pontos. */
const perguntaDoBranco = (texto, sair) => h`<div class="linha palpite"><p class="cresce menor" id="palpite" tabindex="-1"><strong>${texto}</strong></p>${sair}</div><div class="trio" role="group" aria-labelledby="palpite">${[['C', 'Certo', 'C'], ['E', 'Errado', 'E'], ['-', 'Não sei', 'B']].map(([l, t, k]) => h`<button type="button" class="bt ${l === '-' ? 'fraco' : ''}" data-acao="palpite" data-letra="${l}">${t} <span class="tecla">${k}</span></button>`)}</div>`;

function controles(q) {
  if (q.formato === 'CE' && v.perguntando) return perguntaDoBranco('Em branco. Se tivesse que marcar, seria…', h`<button type="button" class="liga menor" data-acao="desistir">Voltar</button>`);
  if (q.formato === 'CE') return h`${niveis(v.nivel)}<div class="trio">
    <button type="button" class="bt" data-acao="responder" data-letra="C">Certo <span class="tecla">C</span></button>
    <button type="button" class="bt" data-acao="responder" data-letra="E">Errado <span class="tecla">E</span></button>
    <button type="button" class="bt fraco" data-acao="responder" data-letra="">Em branco <span class="tecla">B</span></button></div>`;
  return h`${niveis(v.nivel, false)}<div class="dupla"><button type="button" class="bt cheio" data-acao="responder" data-letra="${v.escolha || ''}" ${!v.escolha && 'disabled'}>Responder <span class="tecla">Enter</span></button></div>`;
}
function controlesSimulado(q, s, escolhida) {
  if (v.rascunho.brancos) { const l = v.rascunho.brancos, k = l.indexOf(q.id); return perguntaDoBranco(`Ficou em branco (${k + 1} de ${l.length}). Se tivesse que marcar, seria…`, h`<button type="button" class="liga menor" data-acao="resultado">Ir para o resultado</button>`); }
  const marcadas = Object.values(v.rascunho.respostas).filter(Boolean).length;
  return h`${q.formato === 'CE' && h`${niveis(v.nivel)}<div class="trio" style="margin-bottom:8px">${[['C', 'Certo'], ['E', 'Errado'], ['', 'Em branco']].map(([l, t]) => h`<button type="button" class="bt ${(escolhida || '') === l && (l || v.rascunho.vistas?.[q.id]) ? 'cheio' : ''}" data-acao="marcar" data-letra="${l}">${t}</button>`)}</div>`}
    <div class="dupla"><button type="button" class="bt" data-acao="anterior" ${v.i === 0 && 'disabled'}>Anterior</button><button type="button" class="bt" data-acao="mapa" aria-label="Mapa de questões: ${marcadas} de ${s.questoes.length} marcadas">Mapa · ${marcadas}/${s.questoes.length}</button>
    ${v.i < s.questoes.length - 1 ? h`<button type="button" class="bt cheio" data-acao="proxima">Próxima</button>` : h`<button type="button" class="bt cheio" data-acao="entregar">Entregar</button>`}</div>`;
}

function retorno(q, t, s) {
  const ok = t.correta === true, fragil = ok && certezaDa(t)[0] >= 2, erro = E.erros.get(q.id), mostrar = erro && !erro.excluido && !ok, certa = !ok && q.alternativas?.['ABCDE'.indexOf(q.gabarito)];   // errou: a alternativa certa aparece aqui, sem precisar subir a tela
  return h`<section class="retorno ${ok ? 'sim' : t.correta === null ? '' : 'nao'}" aria-live="polite">
    <p class="veredito">${icone(ok ? 'certo' : t.correta === null ? 'branco' : 'fechar')}${ok ? (t.chute ? 'Acertou no chute' : fragil ? 'Acertou em dúvida' : 'Acertou') : t.correta === null ? 'Em branco' : 'Errou'}<span class="fraco" style="font-weight:400">Gabarito: ${dizer(q, q.gabarito)}</span></p>
    ${palpiteDado(q, t)}
    ${certa && h`<div class="certa"><b>${q.gabarito}</b><div>${formatar(certa)}</div></div>`}
    <div class="texto">${formatar(q.comentario)}</div>
    <div class="linha solta">${temMais(q) && h`<button type="button" class="bt pequeno" data-acao="explicar">${icone('ler')}Entender o assunto</button>`}<button type="button" class="bt pequeno" data-acao="perguntar">${icone('conversa')}Perguntar a uma IA</button></div>
    ${mostrar && h`<div class="pilha"><p class="menor fraco" id="porque">Por que ${t.correta === null ? 'deixou em branco' : 'errou'}?</p><div class="fichas" role="group" aria-labelledby="porque">${ajustes().motivos.map(m => h`<button type="button" data-acao="motivo" data-m="${m}" aria-pressed="${erro.motivo === m}">${m}</button>`)}</div>
      <details ${erro.regra && 'open'}><summary class="menor fraco" style="cursor:pointer">Anotar a regra certa</summary><textarea class="solto" style="margin-top:8px;min-height:72px" data-muda="regra" placeholder="Com as suas palavras">${erro.regra || ''}</textarea></details></div>`}
    ${fragil && !(erro && !erro.excluido) && h`<p class="menor fraco">Volta em poucos dias, em Acertos frágeis. Sai de lá quando você acertar com certeza.</p>`}
    ${s.tipo === 'revisao' && h`<p class="menor fraco">${ok ? 'Revisão registrada.' : 'Volta para a fila: nova revisão no próximo ciclo.'}</p>`}
  </section>`;
}
/** Item em branco com palpite: conta se teria acertado. */
function palpiteDado(q, t) { const [, p] = certezaDa(t); return t.correta === null && (p === 'C' || p === 'E') && h`<p class="menor fraco">Seu palpite era ${PALAVRA[p]}: ${p === q.gabarito ? 'você teria acertado.' : 'você teria errado, e o branco poupou um ponto.'}</p>`; }
/** Com a ficha em dois níveis, "Ler" já abre tudo. Sem ela, só vale mostrar outro botão quando a leitura da questão é a lei e existe explicação. */
const temMais = q => { const e = explicacaoDe(q.topico), r = leituraDaQuestao(q); return e && !fichaDe(q.topico) && !(r?.doc === e.doc && r?.ancora === e.ancora); };

/** Texto pronto para colar (ou compartilhar) em qualquer IA: questão, resposta, gabarito e o que pedir. */
function perguntaPronta(q, t) {
  const certa = t.correta === true, semMarca = x => String(x || '').replace(/\*\*|__/g, '').trim(), apoio = q.apoio && Q.apoios.get(q.apoio);
  return [
    `Estou estudando para concurso e ${certa ? 'acertei' : t.correta === null ? 'deixei em branco' : 'errei'} esta questão da banca ${q.formato === 'CE' ? 'Cebraspe (Certo ou Errado)' : 'FGV (alternativas de A a E)'}. Explique o assunto do zero, em linguagem simples e passo a passo, com um exemplo do dia a dia.${q.formato === 'AE' ? ' Diga por que cada alternativa errada está errada.' : ' Mostre que palavra ou trecho decide o item.'} No fim, diga como a banca costuma cobrar isso e o que não confundir.`,
    `Assunto: ${nomeDisciplina(q.topico.split('/')[0])}, ${nomeTopico(q.topico)}`,
    apoio && `Texto de apoio:\n${semMarca(apoio)}`,
    `Questão${q.prova ? ` (${q.prova.orgao} ${q.prova.ano})` : ''}:\n${[q.comando, q.enunciado].filter(Boolean).map(semMarca).join('\n\n')}`,
    q.alternativas && q.alternativas.map((a, i) => `${'ABCDE'[i]}) ${semMarca(a)}`).join('\n'),
    `Gabarito oficial: ${dizer(q, q.gabarito)}. ${t.correta === null ? 'Deixei em branco.' : `Minha resposta: ${dizer(q, t.resposta)}.`}`,
    `Comentário que já tenho: ${semMarca(q.comentario)}`,
  ].filter(Boolean).join('\n\n');
}

function depois(q, t, s) {
  const r = leituraDaQuestao(q), ultima = respostasDa(s).every((x, k) => x || !Q.mapa.has(s.questoes[k]));
  const nome = r ? rotuloLeitura(r) : '';
  return h`<div class="dupla">${r && h`<button type="button" class="bt ${t.correta === true ? '' : 'ler'}" data-acao="ler" title="${nome}">${icone('ler')}${t.correta === true ? 'Referência' : 'Ler agora'} <span class="tecla">L</span></button>`}
    <button type="button" class="bt cheio" data-acao="seguir">${ultima ? 'Ver resultado' : 'Próxima'} <span class="tecla">Enter</span></button></div>`;
}

// ---------- resultado ----------
function resumo(el, s) {
  const r = respostasDa(s), pares = s.questoes.map((id, i) => ({ q: Q.mapa.get(id), t: r[i] })).filter(p => p.q && p.t);
  const c = contar(pares.map(p => p.t)), ruins = pares.filter(p => p.t.correta !== true), ce = pares.some(p => p.q.formato === 'CE');
  const conc = concurso(s.concurso), partes = conc && partesDaProva(conc, pares.map(p => p.q)), nota = s.tipo === 'simulado' && conc ? pontuar(conc, pares.map((p, i) => ({ correta: p.t.correta, parte: partes[i] }))) : null;
  const refs = new Map(); ruins.forEach(p => { const x = leituraDaQuestao(p.q); if (!x) return; const k = [x.doc, x.ancora, x.trecho].join('#'); refs.set(k, { ...x, n: (refs.get(k)?.n || 0) + 1 }); });
  const ler = [...refs.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  const segs = pares.reduce((x, p) => x + (p.t.tempo_seg || 0), 0);
  const itensCE = pares.filter(p => p.q.formato === 'CE').map(p => ({ ...p, c: certezaDa(p.t) })), palpites = itensCE.filter(p => p.t.correta === null && (p.c[1] === 'C' || p.c[1] === 'E')), ganho = palpites.reduce((x, p) => x + (p.c[1] === p.q.gabarito ? 1 : -1), 0), seguros = pares.filter(p => p.t.correta === false && certezaDa(p.t)[0] === 1).length, ritmos = s.tipo === 'simulado' && s.formato === 'misto' ? [] : ritmoDe(pares.map(p => ({ formato: p.q.formato, tempo_seg: p.t.tempo_seg })));
  el.innerHTML = h`
    <div class="cab"><div><h1>${s.tipo === 'simulado' ? `Resultado do ${s.bloco_id?.startsWith('mini-') ? 'mini-simulado' : 'simulado'}` : s.tipo === 'revisao' || s.bloco_id?.startsWith('frageis-') ? 'Revisão concluída' : 'Bloco concluído'}</h1><p class="fraco menor">${plural(c.itens, 'questão', 'questões')} em ${tempo(segs)}</p></div></div>
    <section class="folha"><div class="placar">
      <div><b class="n">${pct(c.taxa)}</b><span>de acerto</span></div><div><b class="n">${c.certos}</b><span>certas</span></div><div><b class="n">${c.errados}</b><span>erradas</span></div>
      ${ce && h`<div><b class="n">${c.brancos}</b><span>em branco (${pct(c.taxaBranco)})</span></div><div><b class="n">${c.liquido > 0 ? '+' : ''}${c.liquido}</b><span>nota líquida</span></div>`}</div>
      <div class="trilho" aria-hidden="true">${pares.map(p => h`<i class="${p.t.correta === null ? 'vago' : p.t.correta ? 'sim' : 'nao'}"></i>`)}</div>
      ${palpites.length > 0 && h`<p class="fraco menor">${ganho > 0 ? `Marcando os seus palpites, o que ficou em branco daria ${plural(ganho, 'ponto', 'pontos')} a mais.` : ganho < 0 ? `O branco poupou ${plural(-ganho, 'ponto', 'pontos')}: os seus palpites erravam mais do que acertavam.` : 'Nos itens em branco, os seus palpites acertariam tanto quanto errariam.'}</p>`}
      ${seguros > 0 && s.tipo !== 'revisao' && h`<p class="fraco menor">${plural(seguros, 'erro com certeza', 'erros com certeza')}: ${seguros === 1 ? 'vai' : 'vão'} na frente na revisão.</p>`}
      ${ritmos.map(r => h`<p class="fraco menor">Ritmo${ritmos.length > 1 ? r.formato === 'CE' ? ' em Certo ou Errado' : ' em A a E' : ''}: <strong>${minSeg(r.media)}</strong> por ${r.formato === 'CE' ? 'item' : 'questão'}. ${r.formato === 'CE' ? 'A prova da ANPD dá' : 'A prova do BACEN dá'} cerca de ${minSeg(r.prova)}.</p>`)}</section>
    ${nota && h`<section class="folha"><h2>${conc.nome}: mínimos do edital</h2><table><thead><tr><th>Parte</th><th class="n">Nota</th><th class="n">Mínimo</th><th></th></tr></thead><tbody>
      ${nota.partes.filter(p => p.itens).map(p => h`<tr><td>${p.nome}</td><td class="n">${num(p.nota)} de ${p.itens}</td><td class="n">${num(p.minimo)}</td><td>${p.passou ? 'passou' : 'não passou'}</td></tr>`)}
      ${nota.minimoTotal > 0 && h`<tr><td><strong>Total</strong></td><td class="n">${num(nota.total)}</td><td class="n">${num(nota.minimoTotal)}</td><td>${nota.total >= nota.minimoTotal ? 'passou' : 'não passou'}</td></tr>`}</tbody></table>
      ${nota.itens < conc.partes.reduce((x, p) => x + p.itens, 0) && h`<p class="mini">Simulado menor que a prova: os mínimos foram reduzidos na mesma proporção. Com poucas questões a sorte pesa: o semáforo junta este resultado com as suas outras respostas.</p>`}<a class="bt pequeno" href="#/desempenho">Ver o semáforo</a></section>`}
    ${ler.length > 0 && h`<section class="folha"><h2>${c.taxa < .7 ? 'Leia antes de seguir' : 'Para tirar a dúvida'}</h2>${c.taxa < .7 && h`<p class="fraco menor">Você ficou abaixo de 70%. Estes são os pontos que mais pesaram.</p>`}
      <div class="pilha">${ler.map(x => h`<button type="button" class="bt ${c.taxa < .7 ? 'ler' : ''}" style="width:100%;justify-content:flex-start" data-acao="ler-ref" data-doc="${x.doc}" data-ancora="${x.ancora}" data-trecho="${x.trecho || ''}">${icone('ler')}<span class="cresce" style="text-align:left">${c.taxa < .7 ? 'Ler agora: ' : ''}${rotuloLeitura(x)}${x.trecho && h`<small>${nomeTopico(x.doc.slice(6) + '/' + x.ancora)}</small>`}</span>${x.n > 1 && h`<span class="mini">${x.n} questões</span>`}</button>`)}</div></section>`}
    ${ruins.length > 0 && h`<section class="folha"><h2>Erradas e em branco</h2><div class="mapa">${pares.map((p, i) => p.t.correta === true ? '' : h`<button type="button" class="nao" data-acao="rever" data-i="${s.questoes.indexOf(p.q.id)}" aria-label="Rever questão ${i + 1}">${i + 1}</button>`)}</div></section>`}
    <div class="acoes"><div class="dupla"><a class="bt cheio" href="#/hoje">Voltar para hoje</a></div></div>`.s;
  if (!s.encerrada_em && s.tipo !== 'simulado' && r.every(Boolean)) encerrarSessao(s);
}

// ---------- ações ----------
async function dar(letra, palpite = null) {
  const s = sessao(), q = questao();
  if (v.gravando) return;
  if (respostasDa(s)[v.i]) return chegou();
  if (!letra && !palpite && q.formato === 'CE' && ajustes().palpite) { v.perguntando = true; v.perguntou = Date.now(); pintar(); document.getElementById('palpite').focus({ preventScroll: true }); return; }
  const eu = v; eu.gravando = true;
  try { await responder({ sessao: s, questao: q, resposta: letra || null, chute: !!letra && v.nivel === 3, nivel: letra ? v.nivel : null, palpite, tempo_seg: Math.min(1800, Math.round(passou())) }); }
  finally { eu.gravando = false; eu.respondeu = Date.now(); if (v === eu) desenhar(); }   // sem espaço no aparelho: a resposta vale na tela, e o app tenta gravar de novo
  if (v !== eu) return;
  document.querySelector('.retorno')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function ir(i) { if (Q.mapa.get(sessao().questoes[i])?.topico !== questao()?.topico) fecharLeitura(); else questaoMudou(); Object.assign(v, { i, escolha: null, nivel: v.rascunho?.certeza?.[sessao().questoes[i]] || 1, perguntando: false, desde: Date.now(), resumo: false }); if (v.rascunho) v.rascunho.i = i; desenhar(); scrollTo(0, 0); (document.getElementById('palpite') || document.getElementById('tela')).focus({ preventScroll: true }); }
/** A próxima sem resposta depois desta; se não houver, a primeira que ficou para trás. Com um assunto escolhido, as dele primeiro. */
function seguir(b, ev) {
  if (recem(ev)) return;
  const s = sessao(), r = respostasDa(s), livre = k => !r[k] && k !== v.i && Q.mapa.has(s.questoes[k]), proxima = serve => { const i = s.questoes.findIndex((_, k) => k > v.i && livre(k) && serve(k)); return i >= 0 ? i : s.questoes.findIndex((_, k) => livre(k) && serve(k)); };
  if (v.revendo) { v.revendo = false; v.resumo = true; desenhar(); scrollTo(0, 0); return; }
  let i = v.assunto ? proxima(k => Q.mapa.get(s.questoes[k])?.topico === v.assunto) : -1;
  if (i < 0) { i = proxima(() => true); if (v.assunto && i >= 0) aviso('Este assunto acabou. Agora, as outras questões do bloco.', { tempo: 4500 }); v.assunto = null; }
  if (i < 0) { v.resumo = true; desenhar(); scrollTo(0, 0); } else ir(i);
}
function tique() {
  if (!v?.rascunho || document.hidden) return;
  v.rascunho.gasto++;
  const falta = v.rascunho.limite * 60 - v.rascunho.gasto, el = document.getElementById('relogio');
  if (el) { el.textContent = tempo(Math.abs(falta)); el.classList.toggle('fim', falta <= 0); }
  if (falta === 0) aviso('O tempo da prova acabou. Entregue quando quiser: o app marca o tempo extra.', { tempo: 8000 });
  if (v.rascunho.gasto % 10 === 0) guardarRascunho(v.id, v.rascunho);
}

/** Simulado entregue: grava tudo de uma vez e mostra a nota. */
async function mostrarResultado() {
  const eu = v; if (eu.gravando) return; eu.gravando = true;   // dois toques no último botão entregariam duas vezes
  try { await entregarSimulado(sessao(), eu.rascunho, Q.mapa); eu.rascunho = null; eu.resumo = true; } finally { eu.gravando = false; }
  if (v === eu) { desenhar(); scrollTo(0, 0); }
}
/** Toque duplo com o dedo ou o mouse: o segundo cai no que acabou de aparecer, que a pessoa ainda nem leu. Pelo teclado (sem evento de clique) vale sempre. */
const recem = ev => ev?.detail > 0 && Date.now() - (v.respondeu || 0) < 400;   // segundo toque em Responder: cairia em Próxima e pularia o comentário
const duplo = ev => ev?.detail > 0 && Date.now() - Math.max(v.desde, v.perguntou || 0) < 250;

export const acoes = {
  escolher(b) {
    const q = questao(), L = b.dataset.letra, r = riscadas();
    if (r[q.id]) r[q.id] = r[q.id].replace(L, '');   // escolher uma riscada restaura
    if (v.rascunho) { v.rascunho.respostas[q.id] = v.rascunho.respostas[q.id] === L ? null : L; guardarRascunho(v.id, v.rascunho); }
    else v.escolha = L;
    pintar();
  },
  /** Fechado no meio da leitura, o texto de apoio volta para o título, com a pergunta logo abaixo. */
  apoio(b, ev) {
    const d = b.parentElement;
    if (d.open && d.getBoundingClientRect().top < 0) { ev.preventDefault(); d.open = false; d.scrollIntoView({ block: 'start' }); }
    if (ev.detail) b.blur();   // com o mouse, o foco não fica no título: o Enter seguinte responde
  },
  riscar(b, ev) {
    if (ev) v.xMouse = ev.detail > 0;   // clique ou toque (detail > 0) ou Enter/Espaço no × (0)
    const q = questao(), L = b.dataset.letra, r = riscadas(), tem = r[q.id]?.includes(L);
    r[q.id] = tem ? r[q.id].replace(L, '') : (r[q.id] || '') + L;
    if (!tem && v.escolha === L) v.escolha = null;
    if (v.rascunho) { if (!tem && v.rascunho.respostas[q.id] === L) v.rascunho.respostas[q.id] = null; guardarRascunho(v.id, v.rascunho); }
    pintar();
  },
  'limpar-riscos'() { const r = riscadas(); delete r[questao().id]; if (v.rascunho) guardarRascunho(v.id, v.rascunho); pintar(); document.getElementById('tela').focus({ preventScroll: true }); },
  nivel(b) { v.nivel = +b.dataset.n; if (v.rascunho) { (v.rascunho.certeza ||= {})[questao().id] = v.nivel; guardarRascunho(v.id, v.rascunho); } pintar(); if (b instanceof Element) document.querySelector(`.nivel [data-n="${v.nivel}"]`)?.focus({ preventScroll: true }); },
  palpite(b, ev) {
    if (v.gravando || duplo(ev)) return; if (!v.rascunho) return dar('', b.dataset.letra);
    const q = questao(), l = v.rascunho.brancos; (v.rascunho.palpites ||= {})[q.id] = b.dataset.letra; guardarRascunho(v.id, v.rascunho);
    const falta = l.find(id => !v.rascunho.palpites[id]); return falta ? ir(sessao().questoes.indexOf(falta)) : mostrarResultado();
  },
  desistir() { v.perguntando = false; pintar(); document.querySelector('.trio [data-letra=""]')?.focus({ preventScroll: true }); },
  resultado: () => mostrarResultado(),
  marcar(b, ev) { if (duplo(ev)) return; const q = questao(); if (b.dataset.letra) (v.rascunho.certeza ||= {})[q.id] = v.nivel; v.rascunho.respostas[q.id] = b.dataset.letra || null; (v.rascunho.vistas ||= {})[q.id] = 1; guardarRascunho(v.id, v.rascunho); v.i < sessao().questoes.length - 1 ? ir(v.i + 1) : desenhar(); },
  responder: b => dar(b.dataset.letra),
  seguir, proxima: () => ir(v.i + 1), anterior: () => ir(v.i - 1),
  ler(b, ev) { if (recem(ev)) return; const r = leituraDaQuestao(questao()); abrirLeitura(r.doc, r.ancora, r); },
  'ler-ref': b => abrirLeitura(b.dataset.doc, b.dataset.ancora, { trecho: b.dataset.trecho }),
  explicar() { const e = explicacaoDe(questao().topico); abrirLeitura(e.doc, e.ancora); },
  ritmo() { localStorage.setItem('ritmo', mostraTempo() ? '0' : '1'); document.querySelector('.ritmo').outerHTML = tempoDaQuestao(respostasDa(sessao())[v.i]).s; document.querySelector('.ritmo').focus({ preventScroll: true }); },
  async perguntar() {
    const text = perguntaPronta(questao(), respostasDa(sessao())[v.i]);
    // no celular abre a lista de apps (Claude, ChatGPT, Gemini…); no computador copia
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') aviso('O navegador não abriu a lista de apps.'); });
    await navigator.clipboard.writeText(text).then(() => aviso('Copiado. Cole no Claude, no ChatGPT ou no Gemini.', { tempo: 5000 }), () => aviso('O navegador não deixou copiar.'));
  },
  motivo(b) { const e = E.erros.get(questao().id); editarErro(e.id, { motivo: e.motivo === b.dataset.m ? null : b.dataset.m }); b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b && e.motivo !== b.dataset.m)); },
  rever(b) { v.revendo = true; ir(+b.dataset.i); },
  mapa() {
    const s = sessao(), d = document.getElementById('menu');
    d.firstElementChild.innerHTML = h`<div class="linha" style="padding:4px 8px 12px"><h2 class="cresce">Questões</h2><button type="button" class="icone" data-acao="fecha-menu" aria-label="Fechar">${icone('fechar')}</button></div>
      <div class="mapa" style="padding:0 8px">${s.questoes.map((id, i) => h`<button type="button" class="${v.rascunho.respostas[id] ? 'dada' : ''} ${i === v.i ? 'aqui' : ''}" data-acao="pular" data-i="${i}">${i + 1}</button>`)}</div>
      <div style="padding:16px 8px"><button type="button" class="bt cheio" style="width:100%" data-acao="entregar">Entregar simulado</button></div>`.s;
    d.showModal();
  },
  pular(b) { document.getElementById('menu').close(); ir(+b.dataset.i); },
  async entregar(b) {
    const s = sessao(), falta = s.questoes.filter(id => !v.rascunho.respostas[id]).length;
    if (!confirmou(b, falta ? `Confirmar: ${falta} em branco` : 'Confirmar entrega')) return;
    document.getElementById('menu').close(); clearInterval(v.relogio);
    const brancos = s.questoes.filter(id => !v.rascunho.respostas[id] && Q.mapa.get(id)?.formato === 'CE');
    if (brancos.length && ajustes().palpite) { v.rascunho.brancos = brancos; guardarRascunho(v.id, v.rascunho); return ir(s.questoes.indexOf(brancos[0])); }
    return mostrarResultado();
  },
  fechar() { location.hash = eSimulado(sessao()) ? '#/simulados' : '#/hoje'; },
};
export const mudancas = {
  regra(el) { editarErro(questao().id, { regra: el.value.trim() || null }); },
};
document.addEventListener('pointerdown', () => { if (v) v.tab = false; }, true);   // voltou ao mouse ou ao dedo: o Enter volta a ser "seguir"
export function tecla(ev) {
  if (!v || v.resumo) return;
  const s = sessao(), q = questao(); if (!q) return;
  const k = ev.key.toLowerCase(), dada = respostasDa(s)[v.i], sim = eSimulado(s);
  if (v.rascunho?.brancos && !['c', 'e', 'b'].includes(k)) return;   // nos palpites dos brancos, setas e Enter não trocam de questão
  const noX = ev.target.closest('.risca'); if (k === 'tab') { v.xMouse = false; v.tab = true; }
  // Enter em cima do ×: risca se nada foi escolhido ou se o foco chegou pelo teclado (Tab); depois de um clique no ×, responde a escolhida
  if (k === 'enter' && noX && (!(sim ? v.rascunho.respostas[q.id] : v.escolha) || !v.xMouse)) return;
  if (k === 'enter' && v.tab && ev.target.closest('.acoes button, .ritmo, .limpa')) return;   // chegou ao botão pelo Tab: o Enter é dele
  if (k === 'enter') { ev.preventDefault(); if (sim) return v.i < s.questoes.length - 1 ? ir(v.i + 1) : null; return dada ? seguir() : q.formato === 'AE' && v.escolha ? dar(v.escolha) : null; }
  if (k === 'l' && dada) return acoes.ler();
  if (sim && k === 'arrowleft' && v.i) return ir(v.i - 1);
  if (sim && k === 'arrowright' && v.i < s.questoes.length - 1) return ir(v.i + 1);
  if (dada) return;
  if (q.formato === 'CE') {
    const m = { c: 'C', e: 'E', b: '' }[k];
    if (v.perguntando || v.rascunho?.brancos) { if (m !== undefined) { ev.preventDefault(); acoes.palpite({ dataset: { letra: m || '-' } }); } return; }
    if (NIVEIS[k]) { ev.preventDefault(); return acoes.nivel({ dataset: { n: k } }); }
    if (m !== undefined) { ev.preventDefault(); sim ? acoes.marcar({ dataset: { letra: m } }) : dar(m); } return;
  }
  // com Shift, a tecla 1 chega como "!": vale o número da tecla. Com mais de uma letra no nome, é seta ou Page Down do teclado numérico, e não número
  const n = (k.length === 1 && /^(?:Digit|Numpad)([1-5])$/.exec(ev.code)?.[1]) || (/^[1-5]$/.test(k) && k), L = n ? 'ABCDE'[n - 1] : /^[a-e]$/.test(k) ? k.toUpperCase() : null;
  if (L) { ev.preventDefault(); if (!ev.shiftKey) noX?.blur(); acoes[ev.shiftKey ? 'riscar' : 'escolher']({ dataset: { letra: L } }); }
}
