// Peças de interface: HTML seguro, ícones, avisos rápidos e pequenos gráficos.
const TROCA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => TROCA[c]);

class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
export const bruto = s => new Html(s);
const junta = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(junta).join('') : v instanceof Html ? v.s : esc(v);
/** h`<p>${texto}</p>` escapa tudo que não for outro h`...`. Booleano some, menos em aria-*="${...}", que precisa de true/false. */
export const h = (partes, ...vals) => new Html(partes.reduce((s, p, i) => s + p + (i < vals.length ? typeof vals[i] === 'boolean' && /aria-[a-z]+="$/.test(p) ? vals[i] : junta(vals[i]) : ''), ''));

const TRACOS = {
  hoje: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2.2 2.2L15.5 13"/>',
  questoes: '<path d="M10.5 6H20M10.5 12H20M10.5 18H20"/><path d="m3.5 5.8 1.4 1.4 2.4-2.6M3.5 11.8l1.4 1.4 2.4-2.6M3.5 17.8l1.4 1.4 2.4-2.6"/>',
  erros: '<path d="M6 3.5h10.5a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6z"/><path d="M6 3.5v17M3.8 8H6M3.8 12H6M3.8 16H6"/><path d="m10 9.8 4.6 4.6M14.6 9.8 10 14.4"/>',
  ler: '<path d="M12 6.5C10 5 7 4.6 3.5 4.8v13.4c3.5-.2 6.5.2 8.5 1.7 2-1.5 5-1.9 8.5-1.7V4.8C17 4.6 14 5 12 6.5zM12 6.5v13.4"/>',
  discursivas: '<path d="M4 20h16"/><path d="m5.5 16.5.8-3.6L16 3.2a1.7 1.7 0 0 1 2.4 0l.9.9a1.7 1.7 0 0 1 0 2.4L9.5 16l-4 .5z"/>',
  simulados: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 1.8M9.5 2.8h5M12 2.8V6"/>',
  desempenho: '<path d="M4 20V4M4 20h16.5"/><path d="M8.5 16v-4M13 16V7.5M17.5 16v-6"/>',
  cronograma: '<path d="M4 6.5h9M4 12h13M4 17.5h7"/><circle cx="17.5" cy="6.5" r="1.8"/><circle cx="15.5" cy="17.5" r="1.8"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  mais: '<path d="M4 7h16M4 12h16M4 17h16"/>', painel: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>', fechar: '<path d="m6 6 12 12M18 6 6 18"/>', voltar: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>', seguir: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  certo: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', branco: '<circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/>', pausa: '<path d="M8.5 5.5v13M15.5 5.5v13"/>', tocar: '<path d="M7.5 5v14l11-7z"/>',
  nuvem: '<path d="M7 18.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6 9.8a4.4 4.4 0 0 0 1 8.7z"/>', aparelho: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M10.8 18h2.4"/>',
  conversa: '<path d="M4 6.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6.5L7 20v-3.5H6a2 2 0 0 1-2-2z"/><path d="M8.5 9.2h7M8.5 12.2h4.5"/>',
  alerta: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.2M12 16.9v.1"/>', busca: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>', copiar: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
};
export const icone = (n, rotulo) => bruto(`<svg class="ic" viewBox="0 0 24 24" ${rotulo ? `role="img" aria-label="${esc(rotulo)}"` : 'aria-hidden="true"'}>${TRACOS[n] || ''}</svg>`);

let limpa;
export function aviso(texto, { acao, aoAcao, tempo = 3500 } = {}) {
  const el = document.getElementById('avisos');
  el.innerHTML = h`<div class="aviso">${texto}${acao && h`<button type="button" class="liga">${acao}</button>`}</div>`.s;
  if (acao) el.querySelector('button').onclick = () => { el.innerHTML = ''; aoAcao(); };
  clearTimeout(limpa); if (tempo) limpa = setTimeout(() => { el.innerHTML = ''; }, tempo);
}

/** Botão que só age no segundo toque. Colado no primeiro, o segundo não vale, porque ninguém leu a pergunta; passados alguns segundos, a pergunta some e o botão volta a ser o que era. */
export function confirmou(b, pergunta, vale = 8000) {
  const desde = +b.dataset.sim || 0; if (desde) return Date.now() - desde >= 600;
  const antes = b.innerHTML, agora = Date.now(); b.dataset.sim = agora; if (pergunta) b.textContent = pergunta;
  setTimeout(() => { if (+b.dataset.sim === agora) { delete b.dataset.sim; if (pergunta) b.innerHTML = antes; } }, vale);
  return false;
}

let ocupado = false;
/** Toque repetido não repete a ação: não abre duas sessões nem age no cartão que subiu para o lugar do primeiro. O bloqueio dura até a tela trocar ou, se ela não trocar, o tempo de um toque duplo. */
export const umaVez = (fn, ms = 600) => async (...a) => { if (ocupado) return; ocupado = true; try { return await fn(...a); } finally { const solta = () => { ocupado = false; removeEventListener('hashchange', solta); }; addEventListener('hashchange', solta); setTimeout(solta, ms); } };

export const tempo = s => { s = Math.max(0, Math.round(s)); const hh = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (hh ? hh + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
/** Redesenha uma tela de filtros e devolve o foco ao controle equivalente (mesmo botão ou campo), sem rolar: quem usa o teclado não volta ao começo da página. */
export function manterFoco(raiz, redesenhar) {
  const a = document.activeElement, d = a?.dataset, chave = raiz.contains(a) && a !== raiz && [a.tagName, d.acao && `[data-acao="${d.acao}"]`, d.muda && `[data-muda="${d.muda}"]`, a.name && `[name="${a.name}"]`, d.campo && `[data-campo="${d.campo}"][data-valor="${d.valor}"]`, d.t && `[data-t="${d.t}"]`, d.id && `[data-id="${d.id}"]`].filter(Boolean).join('');
  redesenhar();
  if (chave) raiz.querySelector(chave)?.focus({ preventScroll: true });
}
export const pct = x => Math.round(x * 100) + '%';
/** Chance estimada: arredonda para baixo, para 89,6% não virar "90%" em amarelo, e nunca promete 100%. */
export const chanceEm = x => x < .01 ? 'menos de 1%' : Math.min(99, Math.floor(x * 100 + 1e-9)) + '%';
export const num = x => (Math.round(x * 10) / 10 + 0).toLocaleString('pt-BR');   // + 0: sem isso, -0,04 vira "-0"
export const plural = (n, um, muitos) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : muitos}`;
export const selo = formato => h`<span class="selo ${formato === 'CE' ? 'anpd' : 'bacen'}" title="${formato === 'CE' ? 'Certo ou Errado (Cebraspe, ANPD)' : 'A a E (FGV, BACEN)'}">${formato === 'CE' ? 'C/E' : 'A–E'}</span>`;
export const vazio = (titulo, texto, acao) => h`<div class="vazio"><strong>${titulo}</strong><p>${texto}</p>${acao}</div>`;

export function baixar(nome, texto, tipo = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const LUZES = { verde: ['sim', '●', 'verde'], amarelo: ['meio', '▲', 'amarelo'], vermelho: ['nao', '■', 'vermelho'], cinza: ['', '○', 'faltam dados'] };
/** Luz do semáforo: forma, cor e palavra. Nunca só a cor. */
export const luz = cor => { const [cls, forma, nome] = LUZES[cor]; return h`<span class="luz ${cls}"><span aria-hidden="true">${forma}</span> ${nome}</span>`; };
/** Barra de nota com marca do mínimo (traço) e da meta (losango). */
export function medidor({ valor, maximo, minimo, meta, cor }) {
  const p = x => Math.max(0, Math.min(100, x / maximo * 100));
  return h`<div class="medidor ${cor}" role="img" aria-label="Estimativa ${valor == null ? 'sem dados' : num(valor)} de ${maximo}, mínimo ${num(minimo)}${meta ? ', meta ' + num(meta) : ''}">
    <i style="width:${valor == null ? 0 : p(valor)}%"></i><b style="left:${p(minimo)}%" title="Mínimo do edital: ${num(minimo)}"></b>${meta && h`<u style="left:${p(meta)}%" title="Sua meta: ${num(meta)}"></u>`}</div>`;
}
