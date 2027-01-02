// Entrada do app: rotas, navegação, atalhos e ligação com o service worker.
import { h, icone, aviso, manterFoco } from './ui.js';
import { E, carregar, aoMudar, avisar, sincronizar, agendarSync, configurarNuvem } from './estado.js';
import { carregarConteudo, carregarQuestoes, atualizarQuestoes, enviarSeMudou, explicacaoDe, Q } from './dados/conteudo.js';
import { abrirLeitura, fecharLeitura, menuPrendido } from './leitura.js';
import { fila } from './plano.js';
import { CONFIG } from '../config.js';
import * as hoje from './telas/hoje.js';
import * as questoes from './telas/questoes.js';
import * as sessao from './telas/sessao.js';
import * as erros from './telas/erros.js';
import * as ler from './telas/ler.js';
import * as pdf from './telas/pdf.js';
import * as discursivas from './telas/discursivas.js';
import * as simulados from './telas/simulados.js';
import * as desempenho from './telas/desempenho.js';
import * as cronograma from './telas/cronograma.js';
import * as ajustes from './telas/ajustes.js';

const TELAS = { hoje, questoes, sessao, erros, ler, pdf, discursivas, simulados, desempenho, cronograma, ajustes };
const PRINCIPAIS = ['hoje', 'questoes', 'erros', 'ler'], OUTRAS = ['discursivas', 'simulados', 'desempenho', 'cronograma', 'ajustes'];
const DONA = { sessao: 'questoes', pdf: 'ler' };
const $ = id => document.getElementById(id);
let atual = null, pronto = false, atrasada = false;   // antes de carregar os dados, trocar de tela não faz nada

const decifra = x => { try { return decodeURIComponent(x); } catch { return x; } };   // endereço com % solto não pode impedir o app de abrir
function rota() { const [nome, p1, p2] = location.hash.replace(/^#\/?/, '').split('/').map(decifra); return { nome: TELAS[nome] ? nome : 'hoje', p1, p2 }; }

/** noLugar: a tela se refaz sem voltar ao topo (chegaram respostas do outro aparelho enquanto a pessoa lia). */
async function mostrar(noLugar = false) {
  const r = rota(), tela = TELAS[r.nome], mudou = atual?.nome !== r.nome;
  if (atual && (mudou || (r.nome === 'sessao' && atual.p1 !== r.p1))) TELAS[atual.nome].sair?.();
  atual = r; atrasada = false; fecharLeitura(); $('menu').open && $('menu').close();
  document.body.classList.toggle('focado', ['sessao', 'pdf'].includes(r.nome));
  navegacao();
  if (noLugar) {
    const listas = () => [...$('tela').querySelectorAll('details')], abertas = new Set(listas().map((d, i) => d.open && i + d.className)); let pronta;
    manterFoco($('tela'), () => { pronta = tela.render($('tela'), r); listas().forEach((d, i) => { if (abertas.has(i + d.className)) d.open = true; }); }); await pronta;
  } else await tela.render($('tela'), r);
  document.title = `${tela.titulo} · Painel de Estudos`; $('titulo').textContent = tela.titulo;
  const h1 = $('tela').querySelector('.cab h1'); h1?.classList.toggle('repete', h1.textContent.trim() === tela.titulo);   // no celular o título já está no topo
  if (!noLugar && !(r.nome === 'ler' && r.p2) && !(r.nome === 'cronograma')) scrollTo(0, 0);
  if (mudou) $('tela').focus({ preventScroll: true });
}

const menuCurto = () => document.documentElement.classList.contains('menu-curto');
function navegacao() {
  const dona = DONA[atual.nome] || atual.nome, vencidas = E.erros.size ? fila().hoje.length : 0, curto = menuCurto();
  const item = n => h`<a href="#/${n}" title="${curto && TELAS[n].titulo}" ${dona === n && h`aria-current="page"`}>${icone(n)}<span>${TELAS[n].titulo}</span>${n === 'erros' && vencidas > 0 && h`<span class="conta" aria-label="${vencidas} para revisar">${vencidas}</span>`}</a>`;
  $('barra').innerHTML = PRINCIPAIS.map(item).join('');
  $('lateral').innerHTML = h`<div class="marca"><span>Painel de Estudos</span><button type="button" class="icone" data-acao="menu" aria-expanded="${!curto}" aria-label="Menu" title="${curto ? 'Abrir' : 'Recolher'} o menu (M)">${icone('painel')}</button></div>${PRINCIPAIS.map(item)}<hr>${OUTRAS.map(item)}<footer>${estadoNuvem(true)}</footer>`.s;
  $('nuvem-topo').innerHTML = estadoNuvem(false).s;
}
/** Computador: recolhe o menu para só ícones, ou abre de novo. A escolha fica guardada neste navegador. */
function recolherMenu() {
  if (menuPrendido()) return aviso('Com a leitura aberta nesta largura, o menu fica recolhido.');
  const comFoco = $('lateral').contains(document.activeElement);
  localStorage.setItem('menu', document.documentElement.classList.toggle('menu-curto') ? 'curto' : 'largo'); navegacao();
  if (comFoco) $('lateral').querySelector('button').focus();
}
function estadoNuvem(comTexto) {
  const n = E.nuvem, [ic, t] = !n.email ? ['aparelho', 'Só neste aparelho'] : n.estado === 'offline' ? ['nuvem', E.pendentes ? `Offline, ${E.pendentes} para enviar` : 'Offline'] : n.estado === 'erro' ? ['alerta', 'Falha no envio'] : n.estado === 'enviando' ? ['nuvem', 'Sincronizando…'] : E.pendentes ? ['nuvem', `${E.pendentes} para enviar`] : ['nuvem', 'Sincronizado'];
  return h`<a href="#/ajustes" class="${comTexto ? 'menor' : 'icone'}" style="${comTexto ? 'font-weight:400' : ''}" title="${t}" ${!comTexto && h`aria-label="${t}"`}>${icone(ic)}${comTexto && h`<span>${t}</span>`}</a>`;
}
function abrirMenu() {
  $('menu').firstElementChild.innerHTML = h`<div class="linha" style="padding:0 4px 8px 12px"><strong class="cresce">Mais</strong><button type="button" class="icone" data-acao="fecha-menu" aria-label="Fechar">${icone('fechar')}</button></div>${OUTRAS.map(n => h`<a href="#/${n}">${icone(n)}${TELAS[n].titulo}</a>`)}<div class="conta-nuvem">${estadoNuvem(true)}</div>`.s;
  $('menu').showModal();
}

/** Fechou a ficha ou a lei: se algo chegou do outro aparelho durante a leitura, a tela se atualiza agora. */
function fechouLeitura() { const fechou = fecharLeitura(); if (fechou && atrasada) mostrar(true); return fechou; }

// ---------- eventos: cada tela declara o que faz ----------
const GERAIS = {
  menu: recolherMenu, 'fecha-menu': () => $('menu').close(), 'fecha-leitura': fechouLeitura, 'leitura-inteira': null,
  // com o painel de leitura aberto, a explicação troca o conteúdo dele; na página inteira, o link segue normal
  explicacao(b, ev) { if ($('leitura').hidden) return; ev.preventDefault(); const e = explicacaoDe(b.dataset.topico); return abrirLeitura(e.doc, e.ancora); },
};
document.addEventListener('click', ev => {
  if (ev.target === $('menu')) return $('menu').close();
  const b = ev.target.closest('[data-acao]'); if (!b || b.disabled) return;
  const fn = GERAIS[b.dataset.acao] ?? TELAS[atual.nome].acoes?.[b.dataset.acao];
  if (fn) Promise.resolve(fn(b, ev)).catch(falhou);
});
document.addEventListener('change', ev => { const el = ev.target.closest('[data-muda]'); if (el) Promise.resolve(TELAS[atual.nome].mudancas?.[el.dataset.muda]?.(el)).catch(falhou); });
document.addEventListener('input', ev => { const el = ev.target.closest('[data-digita]'); if (el) TELAS[atual.nome].digitacao?.[el.dataset.digita]?.(el); });
document.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target.closest('[data-envia]'); if (f) Promise.resolve(TELAS[atual.nome].envios?.[f.dataset.envia]?.(f)).catch(falhou); });
document.addEventListener('keydown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === 'Escape' && fechouLeitura()) return ev.preventDefault();
  if (ev.target.closest('input:not([type=checkbox]), textarea, select, [contenteditable]') || $('menu').open) return;
  if (ev.key === 'Enter' && ev.target.closest('a, summary, .fichas button, header button, .lateral button, [data-acao="ler"], [data-acao="ler-ref"], [data-acao="fechar"]')) return;
  if (ev.key.toLowerCase() === 'm' && !ev.repeat && matchMedia('(min-width: 900px)').matches) return recolherMenu();
  if (!ev.target.closest('#leitura')) TELAS[atual.nome].tecla?.(ev);   // dentro da leitura, Enter e as letras da questão não agem
});
$('abre-menu').innerHTML = icone('mais').s; $('abre-menu').onclick = abrirMenu;
function falhou(e) { console.error(e); aviso(e?.name === 'QuotaExceededError' ? 'O aparelho está sem espaço para guardar. Libere espaço: o app tenta de novo sozinho.' : 'Algo deu errado. Tente de novo.'); }

aoMudar(oque => {
  if (!atual) return;
  navegacao();
  if (oque === 'juntou') return aviso('Uma discursiva tinha uma versão em cada aparelho. As duas foram juntadas: confira o texto.', { tempo: 9000 });
  if (oque === 'remoto' && atual.nome === 'discursivas' && atual.p1) return discursivas.chegou();
  if (oque === 'remoto' && atual.nome === 'sessao') return sessao.chegou();
  // chegou coisa do outro aparelho: atualiza a tela, menos no meio de uma questão, de um texto ou de um campo em uso. Aí, atualiza quando a pessoa sair do campo
  if (oque === 'remoto' && !['sessao', 'pdf', 'ajustes'].includes(atual.nome) && !(['discursivas', 'ler'].includes(atual.nome) && atual.p1)) $('leitura').hidden && !escrevendo() ? mostrar(true) : atrasada = true;
});
/** Refazer a tela apagaria o que se digita e ainda não foi guardado: um campo em uso, ou um formulário começado. */
function escrevendo() {
  const a = document.activeElement; return ($('tela').contains(a) && a.matches('textarea, select, input:not([type=checkbox]):not([type=radio])')) || [...$('tela').querySelectorAll('form textarea, form input')].some(e => e.value !== e.defaultValue);
}
document.addEventListener('focusout', () => setTimeout(() => { if (atrasada && $('leitura').hidden && !escrevendo()) mostrar(true).catch(falhou); }, 200));
document.addEventListener('menu-mudou', () => atual && navegacao());
addEventListener('hashchange', () => { if (pronto) mostrar().catch(falhou); });
addEventListener('online', () => { sincronizar(); questoesEmDia(); });
addEventListener('offline', () => { if (E.nuvem.email) { E.nuvem.estado = 'offline'; navegacao(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) agendarSync(200); });
// voltou para a janela, que nunca saiu da tela: o outro aparelho pode ter mudado alguma coisa
let focou = 0; addEventListener('focus', () => { if (Date.now() - focou > 15000) { focou = Date.now(); agendarSync(200); } });

/** Traz questões novas e, neste computador com login, manda as da pasta acervo para a conta. */
async function questoesEmDia() {
  try { if (await atualizarQuestoes()) avisar('remoto'); await enviarSeMudou(); await contarEnvio(); }
  catch (e) { if (!(e instanceof self.Nuvem.SemRede || e instanceof self.Nuvem.SemLogin)) console.warn('questões:', e.message); }
}

/** O envio das questões é automático: aqui a pessoa fica sabendo, uma vez por versão. Se já houver um aviso na tela (app novo, por exemplo), fica para a próxima abertura. */
async function contarEnvio() {
  const versao = (await self.Base.ler('meta', 'banco_enviado'))?.split(':')[1];
  if (!versao || versao !== Q.versao || Q.origem !== 'computador' || localStorage.getItem('envio-avisado') === versao || $('avisos').childElementCount) return;
  localStorage.setItem('envio-avisado', versao); aviso('As questões deste computador já estão na sua conta. No celular, elas chegam quando o app abrir com internet.', { tempo: 9000 });
}

async function serviceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const oferecer = w => aviso('Há uma versão nova do app.', { acao: 'Atualizar', aoAcao: () => w.postMessage('assumir'), tempo: 0 });
  if (reg.waiting && navigator.serviceWorker.controller) oferecer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) oferecer(w); }); });
  let trocou = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (trocou) { trocou = false; return; } location.reload(); });
  navigator.serviceWorker.addEventListener('message', ev => { if (ev.data === 'fila-enviada') sincronizar(); });
  // no celular o app instalado fica dias aberto: ao voltar para a tela, procura novidades no máximo uma vez por hora
  let visto = Date.now();
  document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - visto < 3600000) return; visto = Date.now(); reg.update().catch(() => {}); questoesEmDia(); });
}

(async () => {
  try {
    await carregar();
    if (CONFIG.url && CONFIG.chave) await configurarNuvem(CONFIG.url, CONFIG.chave, false);
    await Promise.all([carregarConteudo(), carregarQuestoes()]);
    if (!Q.lista.length) {   // primeira vez neste aparelho: espera as questões, mas não trava se a rede estiver ruim
      $('tela').innerHTML = '<p class="fraco">Guardando as questões neste aparelho…</p>';
      await Promise.race([atualizarQuestoes().catch(() => {}), new Promise(ok => setTimeout(ok, 12000))]);
    }
    pronto = true;
    await mostrar();
  } catch (e) {
    console.error(e);
    $('tela').innerHTML = h`<div class="vazio"><strong>O app não conseguiu abrir</strong><p>${navigator.onLine ? 'Recarregue a página. Se continuar, exporte um backup em Ajustes antes de limpar os dados.' : 'Na primeira vez é preciso ter internet.'}</p></div>`.s;
    return;
  }
  serviceWorker().catch(e => console.warn('sem modo offline:', e.message));
  sincronizar(true);
  questoesEmDia();
})();
