// Leitura sob demanda: abre lei ou ficha no trecho certo. Painel ao lado no computador, folha inteira no celular.
import { h, icone, aviso } from './ui.js';
import { formatar, formulas } from './texto.js';
import { documento, C } from './dados/conteudo.js';

/** HTML de um documento, com o trecho pedido destacado. */
export function htmlDocumento(doc, ancora) {
  if (doc.id.startsWith('ficha-')) return h`<div class="ficha">${doc.itens.map(i => h`<section id="d-${i.ancora}" class="${i.ancora === ancora ? 'alvo' : ''}"><h3>${i.rotulo}</h3>${formatar(i.texto)}</section>`)}</div>`;
  return h`<div class="norma">${doc.aviso && h`<p class="nota-aviso" style="margin-bottom:16px;font-family:var(--texto)">${icone('alerta')}<span>${doc.aviso}</span></p>`}${doc.itens.map(i => i.tipo === 'titulo'
    ? h`<h3 class="t" id="d-${i.ancora}">${i.rotulo}<span>${i.texto}</span></h3>`
    : h`<p id="d-${i.ancora}" class="d n${i.nivel} ${i.tipo} ${i.revogado ? 'revogado' : ''} ${i.citado ? 'citado' : ''} ${i.ancora === ancora ? 'alvo' : ''}"><b>${i.rotulo}</b> ${i.revogado && !i.texto ? '(revogado)' : i.texto}${i.nota && h`<span class="nota">${i.nota}</span>`}</p>`)}
    <p class="mini" style="margin-top:28px;font-family:var(--texto)">Texto conferido em ${doc.conferida_em.split('-').reverse().join('/')}. <a href="${doc.fonte}" target="_blank" rel="noopener">Fonte oficial</a></p></div>`;
}

export function irPara(raiz, ancora, topo = 12) {
  let a = ancora, el = null;
  while (a && !(el = raiz.querySelector('#d-' + CSS.escape(a)))) a = a.includes('-') ? a.slice(0, a.lastIndexOf('-')) : '';
  if (!el) return false;
  raiz.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); el.classList.add('alvo');
  const rolagem = raiz.classList.contains('corpo') ? raiz : null;
  if (rolagem) rolagem.scrollTop = el.getBoundingClientRect().top - rolagem.getBoundingClientRect().top + rolagem.scrollTop - topo;
  else scrollTo(0, el.getBoundingClientRect().top + scrollY - 76);
  return true;
}

let aberto = null, volta = null;
export async function abrirLeitura(id, ancora) {
  const el = document.getElementById('leitura');
  try {
    const doc = await documento(id);
    if (aberto !== id || el.hidden) {
      const info = C.catalogo.documentos.find(d => d.id === id);
      el.innerHTML = h`<header><div><strong>${doc.sigla || doc.titulo}</strong><span>${info?.tipo === 'ficha' ? 'Ficha de leitura' : `${doc.titulo} · ${doc.sobre}`}</span></div>
        <a class="icone" href="#/ler/${id}/${ancora || ''}" data-acao="leitura-inteira" title="Abrir em página inteira" aria-label="Abrir em página inteira">${icone('seguir')}</a><button type="button" class="icone" data-acao="fecha-leitura" aria-label="Fechar leitura">${icone('fechar')}</button></header>
        <div class="corpo" tabindex="0">${htmlDocumento(doc, ancora)}</div>`.s;
      volta = document.activeElement; el.hidden = false; document.body.classList.add('lendo'); aberto = id;
      const corpo = el.querySelector('.corpo'); await formulas(corpo);
      irPara(corpo, ancora); corpo.focus({ preventScroll: true });
    } else irPara(el.querySelector('.corpo'), ancora);
  } catch { aviso('Este texto ainda não está no aparelho. Abra uma vez com internet.'); }
}
export function fecharLeitura() {
  const el = document.getElementById('leitura'); if (el.hidden) return false;
  el.hidden = true; el.innerHTML = ''; aberto = null; document.body.classList.remove('lendo');
  if (volta?.isConnected) volta.focus({ preventScroll: true });
  return true;
}
