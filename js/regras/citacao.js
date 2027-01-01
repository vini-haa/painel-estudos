// Separa, no enunciado, o texto citado (citação, poema, texto-base) da pergunta da banca. Só olha a forma do texto: o banco não muda.
// Na dúvida, não marca. Para obrigar um bloco, comece as linhas com "> ".
const PAR = { '“': '”', '"': '"', '«': '»', '‘': '’' };
const LISTA = /^\s*(?:\||#{2,4} |[-•] |\?> |\(\s*[)+–-]|\d{1,2}[.)] |[IVX]{1,4}[.)\s–-]|[a-eA-E]\) |[a-z]\d?:)/m, FORMULA = /(?<![RS])\$|[¤=∧∨→↔∼¬≡|{}]/;
const LEIA = /\b(?:leia|observe|considere|considerad?a?|compare|analise|examine|veja|atente|abaixo|a seguir|seguintes?|dada)\b/i;
const TEXTO = /\b(?:textos?|trechos?|fragmentos?|passage(?:m|ns)|excertos?|poemas?|versos|estrofes?|crônica|notícias?|reportage(?:m|ns)|carta|letra|canção|parágrafos?|frases?|pensamentos?|anúncio|manchetes?|citação|diálogo|depoimento|fábula|segmentos?|afirmação|sentença|declaração)\b/i;
const VERSO = /\b(?:vers[oa]s?|poemas?|poetas?|poesia|estrofes?|canç(?:ão|ões)|soneto|cordel|trova)\b/i;
const PERGUNTA = /^(?:assinale|analise|avalie|julgue|relacione|associe|identifique|marque|indique|complete|as opç|a opção|a alternativa|a afirma|sobre|com base|com rela|consider|de acordo|segundo|em rela|a esse|a respeito|acerca|[nd]?ess[ae]s? |nest|est[ae]s? |o fragmento|o trecho|o texto|no texto|a partir|tendo|levando|todos os|para |nos versos|depreende|tratando|é correto|quanto)/i;
const DESTE = /\b(?:[nd]?ess[ae]|[nd]?est[ae]) (?:pequen[oa] )?(?:frase|texto|trecho|fragmento|segmento|pensamento|parágrafo|verbete|citação)\b|\b(?:frase|texto|trecho|versos?|fragmento)s? (?:acima|em destaque|destacad[ao])|\bnos versos\b/i;
const FONTE = /^\(?\s*(?:fonte:|disponível em|(?:adaptad|extraíd|retirad)[oa] d|https?:|www\.)|\(adaptad[oa]\)\.?$/i, SOBRENOME = /^[A-ZÀ-Ý]{3,}, [A-ZÀ-Ý]/;
// só vale logo depois de um trecho já reconhecido: (Autor), "Machado de Assis. Obra. 1899."
const AUTOR = /^\([^()]{4,200}\)\.?$|^[A-ZÀ-Ý][\wÀ-ÿ'’-]+(?:,|(?: d[aeo]s?)? [A-ZÀ-Ý]).{3,170}(?:\b(?:1[5-9]|20)\d\d\b|\bed\b|P\. ?\d|[Ii]talian|[Ff]rances|[Ii]nglês|[Aa]merican|[Bb]rasileir).{0,40}$/;
const RESTO = /^[*_]*[.,;:!?…]*\s*(?:[([][^()[\]]*[)\]]\.?\s*)?(?:[–—-]\s?[^.]{2,90}\.?)?[*_]*\s*$/;   // depois da aspa que fecha só cabem ponto, (autor) ou – autor

const abre = t => { const m = t.match(/^[*_]*[“"«‘]/); return m ? m[0].length - 1 : -1; };
/** Onde fecha a aspa aberta em i, contando as de dentro; -1 se não fecha. */
function fecha(t, i) {
  const a = t[i], f = PAR[a]; let n = 0;
  for (let k = i; k < t.length; k++) { const c = t[k]; if (a === '"') { if (c === '"' && k > i) return k; } else if (c === a) n++; else if (c === f || (f === '”' && c === '"')) { if (!--n) return k; } }
  return -1;
}
const eFonte = t => t.length < 260 && (FONTE.test(t) || SOBRENOME.test(t));
const apresenta = t => { const fim = t.slice(-190); return LEIA.test(fim) && TEXTO.test(fim) && (/:$/.test(t) || /\b(?:a seguir|abaixo|seguinte)\b[^.:]{0,90}[.:]$/.test(fim)); };

/** Recebe os parágrafos ('¤' no lugar de código) e devolve [{ t, de, citado, fonte }], onde "de" é o parágrafo de origem. */
export function separarCitacoes(ps) {
  const r = [];
  ps.forEach((p, de) => {   // 'Um filósofo escreveu: “…”' vira duas partes: a apresentação e a citação
    const t = p.trim(), m = !FORMULA.test(t) && t.match(/^((?:[^“”«»]|“[^“”]{1,60}”){8,400}?:)\s*(?=[*_]*[“«])/);
    if (m) { const c = t.slice(m[0].length), a = abre(c), f = fecha(c, a); if (f - a > 50 && RESTO.test(c.slice(f + 1))) return r.push({ t: m[1], de }, { t: c, de, citado: true }); }
    r.push({ t, de, citado: /^> /.test(t) });
  });
  const ult = r.length - 1, T = i => r[i]?.t || '', marcar = (a, b) => { for (let i = a; i <= b; i++) r[i].citado = true; }, poema = VERSO.test(ps.join(' '));
  for (let i = 0; i < ult; i++) {   // o último parágrafo é sempre a pergunta
    const t = T(i), a = abre(t); if (r[i].citado) continue;
    if (a >= 0 && t.length >= 15) {
      const f = fecha(t, a), k = f < 0 ? r.findIndex((x, n) => n > i && n < ult && n < i + 8 && /[”"»’][*_.\s]*$/.test(x.t)) : -1;
      if (f >= 0 ? RESTO.test(t.slice(f + 1)) : k > 0) { marcar(i, Math.max(i, k)); continue; }
    }
    const ls = t.split('\n').filter(l => l.trim()), lista = LISTA.test(t);
    if (poema && ls.length > 1 && !lista && !FORMULA.test(t) && ls.every(l => l.length <= 75)) { marcar(i, i); continue; }
    // depois de "Leia o texto a seguir." vem o texto, até a fonte ou a pergunta
    if (i && !r[i - 1].citado && t.length >= 20 && apresenta(T(i - 1)) && !PERGUNTA.test(t) && !FORMULA.test(t) && (!lista || /\b(?:frases|textos|trechos)\b/i.test(T(i - 1).slice(-190)))) {
      let k = i; while (k + 1 < ult && !eFonte(T(k)) && !PERGUNTA.test(T(k + 1)) && !LISTA.test(T(k + 1)) && !/(?<![RS])\$|[¤|]/.test(T(k + 1))) k++;
      marcar(i, k);
    }
  }
  for (let i = 1; i < ult; i++) {   // a linha da fonte fecha o bloco que vem antes dela
    const t = T(i), autor = r[i - 1].citado && t.length < 260 && AUTOR.test(t);
    if (r[i].citado || autor) { r[i].citado = true; r[i].fonte = autor || eFonte(t); }
    else if (eFonte(t)) { let k = i; while (k && !r[k - 1].citado && !FORMULA.test(T(k - 1)) && !apresenta(T(k - 1))) k--; marcar(k, i); r[i].fonte = true; }
  }
  // nada marcado, mas a pergunta diz "nessa frase" ou "do texto acima": o que vem logo antes é o texto
  if (!r.some(x => x.citado)) { const c = r.findIndex((x, i) => i && DESTE.test(x.t.slice(0, 160))), t = T(c - 1); if (c > 0 && !/[:“«"]/.test(t) && !LISTA.test(t) && !FORMULA.test(t) && !PERGUNTA.test(t)) marcar(c - 1, c - 1); }
  return r;
}
