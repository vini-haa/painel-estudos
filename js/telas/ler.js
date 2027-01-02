import { h, icone, vazio, plural, aviso, umaVez, confirmou } from '../ui.js';
import { formulas } from '../texto.js';
import { C, Q, documento } from '../dados/conteudo.js';
import { htmlDaFicha, htmlDocumento, irPara, letraDaLei, separarArtigos } from '../leitura.js';
import { ligarFicha } from '../ficha.js';
import { treinar } from '../plano.js';
import { listarPdfs, guardarPdf, apagarPdf } from '../dados/pdfs.js';

export const titulo = 'Ler';
let docAtual = null;

export async function render(el, { p1, p2 }) {
  if (p1) return documentoInteiro(el, p1, p2);
  docAtual = null;
  const grupos = [['Leis, decretos e resoluções', C.catalogo.documentos.filter(d => d.tipo === 'lei')], ['Fichas por disciplina', C.catalogo.documentos.filter(d => d.tipo === 'ficha')]];
  const pdfs = await listarPdfs();
  el.innerHTML = h`<div class="cab"><h1 class="repete">Ler</h1></div>
    <form data-envia="ir-artigo" class="linha"><label class="cresce"><span class="so-leitor">Ir direto para um artigo</span><input class="solto" name="busca" placeholder="Ir direto: lgpd 11, 8112 117, agências 6" autocomplete="off" enterkeyhint="go"></label><button class="icone" aria-label="Ir">${icone('busca')}</button></form>
    ${grupos.map(([nome, docs]) => h`<section><h2 style="margin-bottom:8px">${nome}</h2><div class="blocos estante">${docs.map(d => h`<a href="#/ler/${d.id}"><span class="cresce"><strong style="font-weight:500">${d.sigla}</strong><small>${d.tipo === 'lei' ? `${d.titulo} · ${d.sobre}` : plural(Object.keys(d.partes).length, 'tópico', 'tópicos')}</small></span>${icone('seguir')}</a>`)}</div></section>`)}
    <section><div class="linha" style="margin-bottom:8px"><h2 class="cresce">Seus PDFs</h2><label class="bt pequeno">Adicionar PDF<input type="file" accept="application/pdf" multiple hidden data-muda="pdf"></label></div>
      ${pdfs.length ? h`<div class="blocos estante">${pdfs.map(p => h`<div class="linha" style="border-top:1px solid var(--linha);padding-right:8px"><a class="cresce" style="border:0" href="#/pdf/${p.id}"><span class="cresce"><strong style="font-weight:500">${p.nome}</strong><small>${(p.tamanho / 1048576).toFixed(1).replace('.', ',')} MB${p.aqui ? '' : ' · na nuvem'}${p.pagina > 1 ? ` · página ${p.pagina}` : ''}</small></span></a><button type="button" class="icone" data-acao="apagar-pdf" data-id="${p.id}" aria-label="Apagar ${p.nome}">${icone('fechar')}</button></div>`)}</div>`
        : h`<p class="fraco menor">Os PDFs ficam só com você: neste aparelho e, com login, no seu espaço privado.</p>`}</section>`.s;
}

async function documentoInteiro(el, id, ancora) {
  let doc; try { doc = await documento(id); } catch { el.innerHTML = vazio('Texto indisponível', 'Ele ainda não foi baixado neste aparelho.', h`<a class="bt" href="#/ler">Ver a estante</a>`).s; return; }
  if (id.startsWith('ficha-')) return fichas(el, doc, doc.itens.find(i => i.ancora === ancora));
  if (docAtual === id && el.querySelector('#doc')) { irPara(el.querySelector('#doc'), ancora); return; }
  docAtual = id;
  el.innerHTML = h`<div class="cab"><div><p class="menor"><a href="#/ler">Ler</a></p><h1>${doc.sigla || doc.titulo}</h1><p class="fraco menor">${doc.titulo}. ${doc.sobre}.</p></div></div>
    <form data-envia="artigo" class="linha solta"><div class="linha" style="flex:1 0 auto;gap:4px"><label class="linha" style="gap:10px"><span class="menor fraco">Artigo</span><input class="solto" name="n" inputmode="numeric" data-muda="artigo" data-digita="artigo" style="width:84px" placeholder="nº" autocomplete="off"></label><button class="icone" aria-label="Ir para o artigo">${icone('busca')}</button></div><label class="chute"><input type="checkbox" data-muda="notas" ${localStorage.getItem('notas') === '1' && 'checked'}>Notas de redação</label><div class="fichas" id="letras" role="group" aria-label="Artigos com letra"></div></form>
    <div class="folha ${localStorage.getItem('notas') === '1' ? '' : 'sem-notas'}" id="doc">${htmlDocumento(doc, ancora)}</div>
    <div class="acoes"><button type="button" class="bt" data-acao="treinar">Questões sobre este texto</button></div>`.s;
  el.querySelector('#letras').addEventListener('mousedown', ev => ev.preventDefault());   // o toque em 55-J não tira o foco do campo: sairia dele com "55" e iria para o art. 55
  if (!ancora) return scrollTo(0, 0);
  await letraDaLei(); const doc2 = docAtual === id && el.querySelector('#doc'); if (doc2) requestAnimationFrame(() => irPara(doc2, ancora));
}
/** Fichas de uma disciplina: a lista de assuntos ou, com o assunto escolhido, uma ficha por vez. */
async function fichas(el, doc, i) {
  const d = doc.id.slice(6), trilha = h`<p class="menor"><a href="#/ler">Ler</a>${i && h` · <a href="#/ler/${doc.id}">${doc.titulo}</a>`}</p>`; docAtual = doc.id;
  if (!i) { el.innerHTML = h`<div class="cab"><div>${trilha}<h1>${doc.titulo}</h1></div></div><div class="blocos estante">${doc.itens.map(x => h`<a href="#/ler/${doc.id}/${x.ancora}"><span class="cresce"><strong style="font-weight:500">${x.rotulo}</strong><small>${C.topicos.get(d + '/' + x.ancora).foco}</small></span>${icone('seguir')}</a>`)}</div>`.s; scrollTo(0, 0); return; }
  const [nome, artigos] = separarArtigos(i.rotulo);
  el.innerHTML = h`<div class="cab"><div>${trilha}<h1>${nome}</h1>${artigos && h`<p class="fraco menor">${artigos.replace('art', 'Art')}</p>`}</div></div>
    <div class="folha" id="doc">${htmlDaFicha(i)}</div>
    <div class="acoes"><button type="button" class="bt" data-acao="treinar" data-topico="${d}/${i.ancora}">Questões deste assunto</button></div>`.s;
  await formulas(el); ligarFicha(el.querySelector('#doc'), document.scrollingElement); scrollTo(0, 0);
}
/** Como a pessoa escreve: "5º", "5o", "art. 7", "7,", "55a" e "55-A" valem. Devolve "5", "7", "55-a" ou nada. */
export function qualArtigo(texto) {
  const m = texto.trim().toLowerCase().replace(/^art(?:igo)?\.?\s*/, '').replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').match(/^(\d+)\s*(?:[ºª°]|o(?![a-z]))?\s*-?\s*([a-z])?\s*[.,;:]*$/);
  return m && m[1].replace(/^0+(?=\d)/, '') + (m[2] ? '-' + m[2] : '');
}
/** Vai ao artigo e limpa o campo, pronto para o próximo número. */
function irAoArtigo(texto) {
  const campo = document.querySelector('[data-envia=artigo] [name=n]'), doc = document.getElementById('doc'); if (!texto.trim()) return;
  const n = qualArtigo(texto); if (!n) return aviso('Digite o número do artigo, como 18 ou 55-J.');
  const tem = a => doc.querySelector('#d-' + CSS.escape('art-' + a)), base = n.split('-')[0];
  if (!tem(n)) return aviso(`Este texto não tem o art. ${n.toUpperCase()}.${base !== n && tem(base) ? ` O ${base} existe.` : ''}`, { tempo: 4500 });   // sem isso, 55-J numa lei sem letras abriria o 55 calado
  irPara(doc, 'art-' + n);
  campo.value = ''; digitacao.artigo(campo); campo.blur();
}

const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const envios = {
  'ir-artigo'(f) {
    const t = semAcento(f.busca.value.trim()); if (!t) return;
    const m = t.match(/^(.*?)\s*(?:art\.?\s*)?(\d+(?:-[a-z])?)\s*$/), alvo = semAcento((m ? m[1] : t).replace(/\b(lei|decreto|art\.?|artigo|da|do)\b/g, '')).trim();
    const acha = x => C.catalogo.documentos.find(d => [d.id, d.sigla, d.titulo, d.sobre, ...(d.apelidos || [])].some(n => semAcento(n || '').replace(/\./g, '').includes(x.replace(/\./g, ''))));
    const doc = alvo ? acha(alvo) : null, direto = !doc && acha(t);
    if (!doc && !direto) return aviso('Não achei esse texto. Tente a sigla ou o número da lei.');
    location.hash = `#/ler/${(doc || direto).id}${doc && m && doc.tipo === 'lei' ? '/art-' + m[2] : ''}`;
  },
  artigo: f => irAoArtigo(f.n.value),
};
/** LGPD, arts. 55-A a 55-M: o teclado numérico do iPhone não tem letras, então os artigos com letra viram botões enquanto se digita o número. */
export const digitacao = {
  artigo(i) { const com = C.catalogo.documentos.find(d => d.id === docAtual)?.com_letra || []; document.getElementById('letras').innerHTML = com.filter(a => a.startsWith(`art-${i.value.trim()}-`)).map(a => h`<button type="button" data-acao="letra" data-n="${a.slice(4)}">${a.slice(4).toUpperCase()}</button>`.s).join(''); },
};
export const mudancas = {
  artigo(i) { if (matchMedia('(pointer: coarse)').matches) irAoArtigo(i.value); },   // no iPhone, o OK do teclado numérico não envia o formulário: só sai do campo. No computador vale o Enter
  notas(i) { localStorage.setItem('notas', i.checked ? '1' : '0'); document.getElementById('doc').classList.toggle('sem-notas', !i.checked); },
  async pdf(i) { for (const a of i.files) await guardarPdf(a).catch(e => aviso(e.message)); render(document.getElementById('tela'), {}); },
};
export const acoes = {
  letra: b => irAoArtigo(b.dataset.n),
  treinar: umaVez(async b => {
    const so = b.dataset.topico;
    const topicosLei = new Set([...C.topicos.values()].filter(t => t.leitura?.doc === docAtual).map(t => t.id));
    const qs = Q.lista.filter(q => q.situacao === 'ok' && !q.reservada && (so ? q.topico === so : q.refs.some(r => r.doc === docAtual) || topicosLei.has(q.topico)));
    const url = await treinar(qs, 'Ainda não há questões ligadas a este texto.'); if (url) location.hash = url;
  }),
  async 'apagar-pdf'(b) { const novo = !b.dataset.sim; if (!confirmou(b, null, 4000)) { if (novo) aviso('Toque de novo para apagar este PDF.'); return; } await apagarPdf(b.dataset.id); render(document.getElementById('tela'), {}); },
};
