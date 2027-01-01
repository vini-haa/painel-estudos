// Ficha em dois níveis: o que se lê em 30 segundos fica à vista; o resto abre quando a pessoa pede.
import { h, bruto, icone, plural } from './ui.js';
import { formatar } from './texto.js';
import { documento, C, rotuloAncora } from './dados/conteudo.js';

const BANCA = { Cebraspe: ['anpd', 'Certo ou Errado'], FGV: ['bacen', 'A a E'] }, CLASSE = { Regra: 'et-regra', Exceção: 'et-excecao', Prazo: 'et-prazo', Pegadinha: 'et-pegadinha' };
/** "[Regra] texto" no começo de um item ou parágrafo vira etiqueta. */
const texto = md => bruto(formatar(md).s.replace(/<(li|p)>\[(Regra|Exceção|Prazo|Pegadinha)\] ([\s\S]*?)<\/\1>/g, (_, t, e, r) => `<${t} class="com-etq"><span class="etq ${CLASSE[e]}">${e}</span><span>${r}</span></${t}>`));
const minutos = partes => Math.max(1, Math.round(partes.map(z => z.texto).join(' ').split(/\s+/).length / 170));
const dobra = (id, titulo, dica, corpo, aberta = false) => h`<details class="dobra" id="f-${id}" ${aberta && 'open'}><summary><span class="cresce">${titulo}<small>${dica}</small></span>${icone('seguir')}</summary><div class="dentro">${corpo}</div></details>`;
const artigo = l => rotuloAncora(C.catalogo.documentos.find(d => d.id === l.doc), l.ancora).replace(/^a/, 'A');

/** trecho: o pedaço do "Entenda do zero" que explica a questão que a pessoa errou. refs: os artigos que ela cita. */
export function htmlFicha(f, { resumo = '', trecho = null, refs = [] } = {}) {
  const passo = f.zero.find(z => z.trecho === trecho), daQuestao = l => refs.some(r => r.doc === l.doc && (r.ancora === l.ancora || r.ancora.startsWith(l.ancora + '-')));
  const nomes = [['resumo', 'Resumo'], ['pegadinhas', 'Pegadinhas'], ...(f.lei.length ? [] : [['caixa', f.caixa.titulo === 'Fórmulas' ? 'Fórmulas' : 'Regra']]), ['exemplo', 'Exemplo'], ...(f.lei.length ? [['lei', 'Lei']] : [])];
  return h`<div class="fx">
    <nav class="indice" aria-label="Partes da ficha">${nomes.map(([id, n], i) => h`<button type="button" data-parte="${id}" aria-current="${i === 0}">${n}</button>`)}</nav>
    <section id="f-resumo"><h4>Ideia central</h4><div class="ideia">${texto(f.ideia)}</div></section>
    <section id="f-pegadinhas"><h4>Pegadinhas da banca</h4><div class="bancas">${f.pegadinhas.map(b => h`<div class="banca"><p class="de"><span class="selo ${BANCA[b.banca][0]}">${b.banca}</span><small>${BANCA[b.banca][1]}${b.n > 0 && `, ${plural(b.n, 'questão de prova', 'questões de prova')}`}</small></p>${texto(b.itens.map(x => '- ' + x).join('\n'))}</div>`)}</div></section>
    <section id="f-caixa" class="caixa"><h4>${f.caixa.titulo}</h4>${texto(f.caixa.texto)}</section>
    <div class="dobras">
      ${dobra('exemplo', 'Entenda do zero', `Explicação com exemplo, ${minutos(f.zero)} min`, f.zero.map(z => h`<section class="passo ${z === passo ? 'da-questao' : ''}" id="f-z-${z.trecho}">${z === passo && h`<p class="marca">O que a questão cobra</p>`}<h5>${z.titulo}</h5>${texto(z.texto)}</section>`), !!passo)}
      ${f.comparativo && dobra('comparativo', 'Comparativo rápido', 'O que costuma confundir, lado a lado', texto(f.comparativo))}
      ${f.teste && dobra('teste', 'Teste-se', plural(f.teste.split('\n').filter(x => x.startsWith('?>')).length, 'pergunta com resposta escondida', 'perguntas com resposta escondida'), texto(f.teste))}
      ${f.lei.length > 0 && dobra('lei', 'Na lei', 'O texto oficial de cada artigo', f.lei.map(l => h`<details class="fx-artigo ${daQuestao(l) ? 'da-questao' : ''}" data-doc="${l.doc}" data-ancora="${l.ancora}"><summary><b>${artigo(l)}</b><span class="cresce">${l.rotulo}${daQuestao(l) && h`<small class="marca">Citado na questão</small>`}</span>${icone('seguir')}</summary><div class="norma"></div></details>`))}
      ${resumo && dobra('tudo', 'Resumo da véspera', 'O assunto inteiro, bem condensado', texto(resumo))}
    </div></div>`;
}

/** Índice fixo, texto da lei sob demanda e o trecho da questão. rola: quem rola a ficha, o corpo da gaveta ou a página (document.scrollingElement). */
export function ligarFicha(raiz, rola, refs = []) {
  const fx = raiz.querySelector('.fx'); if (!fx) return;
  const indice = fx.querySelector('.indice'), botoes = [...indice.children], parte = id => fx.querySelector('#f-' + id), topoDe = el => el.getBoundingClientRect().top - indice.getBoundingClientRect().bottom;
  const ir = el => { for (let i = 0; i < 2; i++) rola.scrollTop += topoDe(el) - 14; };   // duas vezes: na página inteira, o índice só gruda no topo depois da primeira
  let indo = 0;   // enquanto vai ao lugar tocado, o índice não muda sozinho
  const marcar = b => botoes.forEach(x => x.setAttribute('aria-current', x === b));
  indice.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const el = parte(b.dataset.parte); if (el.matches('details')) el.open = true; ir(el); marcar(b); indo = Date.now(); };
  const ouvinte = rola === document.scrollingElement ? window : rola, aoRolar = () => { if (!fx.isConnected) return ouvinte.removeEventListener('scroll', aoRolar); if (Date.now() - indo < 400) return; const passou = botoes.map(b => [topoDe(parte(b.dataset.parte)), b]).filter(x => x[0] < 90).sort((a, b) => a[0] - b[0]); marcar((passou.at(-1) || [0, botoes[0]])[1]); };
  ouvinte.addEventListener('scroll', aoRolar, { passive: true });
  for (const d of fx.querySelectorAll('details.fx-artigo')) d.addEventListener('toggle', async () => {
    const alvo = d.querySelector('.norma'); if (!d.open || alvo.childElementCount) return; const a = d.dataset.ancora, doc = await documento(d.dataset.doc);
    alvo.innerHTML = doc.itens.filter(i => i.tipo !== 'titulo' && !i.revogado && (i.ancora === a || i.ancora.startsWith(a + '-'))).map(i => h`<p class="d n${i.nivel} ${refs.some(r => r.doc === doc.id && r.ancora === i.ancora) ? 'alvo' : ''}"><b>${i.rotulo}</b> ${i.texto}</p>`.s).join('') + h`<p class="sair"><a href="#/ler/${doc.id}/${a}">Abrir a lei inteira</a></p>`.s;
  });
  const q = fx.querySelector('.passo.da-questao'); if (q) { ir(q); marcar(botoes.find(b => b.dataset.parte === 'exemplo')); indo = Date.now(); }
}
