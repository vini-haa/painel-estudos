// Texto das questões e fichas: um Markdown pequeno, com código, tabela e fórmula (KaTeX só quando precisa).
import { esc, bruto } from './ui.js';
import { separarCitacoes } from './regras/citacao.js';

const RESERVADAS = {
  sql: /\b(select|from|where|group|by|having|order|join|inner|left|right|full|outer|on|as|and|or|not|in|exists|between|like|is|null|union|all|distinct|insert|into|values|update|set|delete|create|table|view|index|alter|drop|primary|key|foreign|references|constraint|unique|check|default|with|over|partition|rows|range|case|when|then|else|end|limit|asc|desc|grant|revoke|to|begin|commit|rollback|count|sum|avg|min|max|rank|row_number|dense_rank|coalesce)\b/gi,
  python: /\b(def|return|import|from|as|for|in|while|if|elif|else|try|except|finally|raise|with|lambda|class|pass|break|continue|and|or|not|is|None|True|False|print|range|len|yield|global|assert)\b/g,
  r: /\b(function|if|else|for|while|repeat|in|next|break|TRUE|FALSE|NULL|NA|library|return)\b/g,
};
function codigo(txt, ling) {
  const re = RESERVADAS[ling];
  let s = esc(txt.replace(/\s+$/, ''));
  if (re) {
    // separa textos e comentários antes de marcar as palavras reservadas
    const partes = s.split(/(&#39;.*?&#39;|&quot;.*?&quot;|--.*|#.*)/g);
    s = partes.map((p, i) => i % 2 ? `<em>${p}</em>` : p.replace(re, m => `<b>${m}</b>`)).join('');
  }
  // cada linha leva o próprio recuo: na alternativa, a que não cabe continua embaixo, mais para dentro (em Python o recuo tem sentido)
  s = s.split('\n').map((l, i, todas) => `<span class="ln" style="--r:${l.match(/^[ \t]*/)[0].replace(/\t/g, '  ').length}">${l.replace(/^([ \t]+)([^\s<&])/, '<span class="recuo">$1$2</span>')}${i < todas.length - 1 ? '\n' : ''}</span>`).join('');
  return `<pre class="codigo" tabindex="0"${ling ? ` data-ling="${esc(ling)}"` : ''}><code>${s}</code></pre>`;
}

function linha(s) {
  const guardados = [];
  const guarda = x => `\u0001${guardados.push(x) - 1}\u0001`;
  s = s.replace(/`([^`\n]+)`/g, (_, c) => guarda(`<code>${esc(c)}</code>`))
    .replace(/\$\$([^$]+?)\$\$/g, (_, t) => guarda(`<span class="tex bloco" data-tex="${esc(t.trim())}">${esc(t)}</span>`))
    .replace(/(?<![RS\\])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_, t) => guarda(`<span class="tex" data-tex="${esc(t)}">${esc(t)}</span>`));
  s = esc(s)
    .replace(/\*\*(?=\S)([^*]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(?=\S)([^_]+?)__/g, '<u>$1</u>')
    .replace(/(^|[\s(“"])\*(?=\S)([^*\n]+?)\*(?=[\s).,;:!?”"]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((#\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  // o ponto depois de uma fórmula não vai sozinho para a linha de baixo
  s = s.replace(/\u0001(\d+)\u0001([.,;:!?)\]”]+)/g, (tudo, i, ponto) => guardados[+i].startsWith('<span class="tex"') ? `<span class="junto">\u0001${i}\u0001${ponto}</span>` : tudo);
  return s.replace(/\u0001(\d+)\u0001/g, (_, i) => guardados[+i]);
}

function tabela(linhas) {
  const curta = c => c.length <= 12 && /[<>=≤≥≠(]/.test(c) && !/[$`]/.test(c) ? c.replace(/ /g, '\u00a0') : c;   // "P(v < x)" não quebra em três linhas na tela estreita
  const cel = l => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => linha(curta(c.trim().replace(/\\\|/g, '|'))));
  const [cab, , ...corpo] = linhas;
  if (!cab.replace(/[|\s]/g, '')) return `<div class="rola" tabindex="0"><table class="quadro"><tbody>${corpo.map(l => `<tr>${cel(l).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;   // sem cabeçalho: é um quadro para completar, e as casas vazias têm de aparecer
  return `<div class="rola" tabindex="0"><table><thead><tr>${cel(cab).map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${corpo.map(l => `<tr>${cel(l).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/** Linhas seguidas: as que começam com "- " viram lista, as outras viram parágrafo, mesmo sem linha em branco entre elas. */
function corrido(ls) {
  const item = l => /^\s*[-•] /.test(l), partes = [];
  for (const l of ls) { const g = partes.at(-1); g && item(g[0]) === item(l) ? g.push(l) : partes.push([l]); }
  return partes.map(g => item(g[0]) ? `<ul>${g.map(l => `<li>${linha(l.replace(/^\s*[-•] /, ''))}</li>`).join('')}</ul>` : `<p>${g.map(linha).join('<br>')}</p>`).join('');
}

function paragrafo(p) {
  const ls = p.split('\n').filter(l => l.trim()), it = ls.findIndex((l, k) => /^\s*\|/.test(l) && /^\s*\|?\s*:?-{2,}/.test(ls[k + 1] || ''));
  if (it >= 0) {
    let f = it; while (f < ls.length && /^\s*\|/.test(ls[f])) f++;
    return corrido(ls.slice(0, it)) + tabela(ls.slice(it, f)) + corrido(ls.slice(f));
  }
  if (ls.every(l => /^\?> /.test(l))) return ls.map(l => { const [p, r = ''] = l.slice(3).split(' :: '); return `<details class="pergunta"><summary>${linha(p)}</summary><p>${linha(r)}</p></details>`; }).join('');
  if (/^#{2,4} /.test(ls[0])) return `<h4>${linha(ls[0].replace(/^#+ /, ''))}</h4>` + corrido(ls.slice(1));
  return corrido(ls);
}

/** Com citar (enunciado de questão), a citação, o poema ou o texto-base vai para um bloco separado da pergunta. */
export function formatar(txt, { citar = false } = {}) {
  if (!txt) return bruto('');
  const ps = [], codigos = {};   // parágrafos na ordem; no lugar de cada código fica '¤'
  for (const [i, parte] of txt.replace(/\r/g, '').split(/```/).entries()) {
    if (i % 2) { const m = parte.match(/^([a-zA-Z]*)[ \t]*\n?([\s\S]*)$/); codigos[ps.push('¤') - 1] = codigo(m[2], m[1].toLowerCase()); }
    else ps.push(...parte.split(/\n{2,}/).filter(p => p.trim()));
  }
  let s = '', dentro = false;
  for (const { t, de, citado, fonte } of citar ? separarCitacoes(ps) : ps.map((t, de) => ({ t, de, citado: /^> /.test(t) }))) {
    if (!!citado !== dentro) { s += citado ? '<blockquote class="citacao">' : '</blockquote>'; dentro = !dentro; }
    const x = codigos[de] ?? paragrafo(citado ? t.replace(/^> ?/gm, '') : t);
    s += fonte ? x.replace('<p>', '<p class="fonte">') : x;
  }
  return bruto(s + (dentro ? '</blockquote>' : ''));
}
/** Texto corrido, sem marcação, para resumos em lista. */
export const resumo = (txt, n = 160) => { const s = (txt || '').replace(/```[\s\S]*?```/g, ' [código] ').replace(/[*_`$|]/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s\S*$/, '') + '…' : s; };

let katex;
function carregarKatex() {
  return katex ||= new Promise((ok, ko) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lib/katex/katex.min.css'; document.head.append(l);
    const s = document.createElement('script'); s.src = 'lib/katex/katex.min.js'; s.onload = () => ok(self.katex); s.onerror = () => { katex = null; ko(new Error('KaTeX')); }; document.head.append(s);
  });
}
/** Troca as fórmulas de um trecho já inserido na página. */
export async function formulas(el) {
  const alvo = [...el.querySelectorAll('.tex:not(.ok)')]; if (!alvo.length) return;
  const k = await carregarKatex().catch(() => null); if (!k) return;
  for (const s of alvo) {
    s.classList.add('ok'); k.render(s.dataset.tex, s, { displayMode: s.classList.contains('bloco'), throwOnError: false, output: 'htmlAndMathml' });
    // a pontuação entra no último pedaço da fórmula: não desce sozinha nem fica longe do fim quando a fórmula ocupa duas linhas
    const caixa = s.parentElement, fim = caixa?.classList.contains('junto') && s.querySelector('.katex-html > .katex-base:last-child'); if (!fim) continue;
    const p = document.createElement('span'); p.className = 'ponto'; while (s.nextSibling) p.append(s.nextSibling); fim.append(p); caixa.classList.remove('junto');
  }
}
