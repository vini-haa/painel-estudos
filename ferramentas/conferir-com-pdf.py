"""Compara as questões do banco com o PDF da prova e mostra o que se perdeu na conversão. Não altera nada.

Uso: python -I ferramentas/conferir-com-pdf.py <começo dos ids> <prova.pdf> [<outro.pdf> ...] [--banco=<pasta>]
Ex.: python -I ferramentas/conferir-com-pdf.py ceb-arsal26- acervo/originais/ceb-arsal26/prova.pdf
Precisa de: pip install pymupdf

- DESTAQUE PERDIDO: negrito, itálico, sublinhado ou outra letra na prova, e texto comum (sem aspas) no banco.
- MARCA SEM PAR: o banco destaca uma palavra que a prova não destaca (ou é a palavra errada).
- CONFERIR O FIM: no PDF, depois do fim do campo vem mais texto da mesma frase. Pode ser corte.
A lista é para olhar caso a caso: tabela, código e linha de coluna dão alarme falso.
"""
import collections
import difflib
import json
import re
import sys
import unicodedata
from pathlib import Path

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")
RAIZ = Path(__file__).resolve().parent.parent
PALAVRA = re.compile(r"[^\W_]+(?:[-’'][^\W_]+)*", re.U)
SEM_TEXTO = re.compile(r"```[\s\S]*?```|`[^`\n]*`|\$\$[\s\S]*?\$\$|\$[^$\n]+\$")   # código e fórmula não entram na comparação
MARCA = re.compile(r"\*\*(?=\S)([^*]+?)\*\*|__(?=\S)([^_]+?)__|(?:^|(?<=[\s(“\"]))\*(?=\S)([^*\n]+?)\*(?=[\s).,;:!?”\"]|$)")


def limpa(t):
    t = unicodedata.normalize("NFD", t.lower().replace("ﬁ", "fi").replace("ﬂ", "fl"))
    return re.sub(r"[^a-z0-9]", "", t.encode("ascii", "ignore").decode())


def ler_pdf(caminho):
    """Palavras na ordem do PDF: (limpa, como está, estilo b/i/u, fonte)."""
    toks = []
    for pag in pymupdf.open(caminho):
        riscos = []
        for d in pag.get_drawings():
            for it in d["items"]:
                if it[0] == "l" and abs(it[1].y - it[2].y) < 0.8 and abs(it[1].x - it[2].x) > 3:
                    riscos.append((min(it[1].x, it[2].x), max(it[1].x, it[2].x), it[1].y))
                elif it[0] == "re" and it[1].height < 1.6 and it[1].width > 3:
                    riscos.append((it[1].x0, it[1].x1, (it[1].y0 + it[1].y1) / 2))
        riscos = [r for r in riscos if r[1] - r[0] < pag.rect.width * 0.45]   # linha comprida é moldura ou divisa de coluna
        for b in pag.get_text("rawdict")["blocks"]:
            for lin in b.get("lines", []):
                chars = []
                for s in lin["spans"]:
                    f = s["font"].lower()
                    e = ("b" if s["flags"] & 16 or re.search(r"bold|black|semib|heavy|,b", f) else "") + ("i" if s["flags"] & 2 or re.search(r"ital|obli", f) else "")
                    chars += [(c["c"][:1] or " ", e, c["bbox"], s["font"]) for c in s["chars"]]
                texto = "".join(c[0] for c in chars)
                for m in PALAVRA.finditer(texto):
                    cs = chars[m.start():m.end()]
                    est = "".join(x for x in "bi" if sum(x in c[1] for c in cs) > len(cs) / 2)
                    x0, x1, base, alt = cs[0][2][0], cs[-1][2][2], max(c[2][3] for c in cs), cs[0][2][3] - cs[0][2][1]
                    if any(r[0] <= x0 + 2 and r[1] >= x1 - 2 and base - alt * 0.35 <= r[2] <= base + 2.5 for r in riscos):
                        est += "u"
                    fonte = collections.Counter(c[3] for c in cs).most_common(1)[0][0]
                    parte = m.end() == len(texto.rstrip()) - 1 and texto.rstrip().endswith("-")
                    toks.append((limpa(m.group()), m.group(), est, fonte, parte))
    junto, k = [], 0
    while k < len(toks):   # palavra partida no fim da linha
        t = toks[k]
        if t[4] and k + 1 < len(toks) and toks[k + 1][1][:1].islower():
            junto.append((t[0] + toks[k + 1][0], t[1] + toks[k + 1][1], t[2], t[3]))
            k += 2
        else:
            junto.append(t[:4])
            k += 1
    return junto


def janela(alvo, indice):
    """Onde, no PDF, começa a melhor coincidência com as palavras do campo."""
    votos = collections.Counter()
    for k in range(max(1, len(alvo) - 3)):
        for p in indice.get(tuple(alvo[k:k + 4]), ()):
            votos[(p - k) // 6] += 1
    return max(0, max(votos, key=lambda v: votos[v] + votos.get(v + 1, 0)) * 6 - 12) if votos else None


def alinhar(q, toks, indice):
    campos = [("enunciado", q["enunciado"])] + [(f"alternativa {'ABCDE'[i]}", a) for i, a in enumerate(q.get("alternativas") or [])]
    saida, total, casadas = [], 0, 0
    for nome, texto in campos:
        so = SEM_TEXTO.sub(lambda m: " " * len(m.group()), texto)
        ps = [(limpa(m.group()), m.start(), m.end()) for m in PALAVRA.finditer(so)]
        alvo = [p[0] for p in ps]
        total += len(alvo)
        ini = janela(alvo, indice) if len(alvo) > 1 else None
        if ini is None:
            continue
        jan, par = toks[ini:ini + len(alvo) + 60], {}
        for a, b, n in difflib.SequenceMatcher(None, alvo, [t[0] for t in jan], autojunk=False).get_matching_blocks():
            par.update({a + k: ini + b + k for k in range(n)})
        casadas += len(par)
        saida.append((nome, texto, ps, par))
    return casadas / total if total else 0, saida


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) < 2:
        raise SystemExit(__doc__)
    pasta = next((Path(a.split("=", 1)[1]) for a in sys.argv if a.startswith("--banco=")), RAIZ / "acervo/banco")
    questoes = [q for p in sorted(pasta.glob("*/*.json")) for q in json.loads(p.read_text(encoding="utf-8"))["questoes"] if q["id"].startswith(args[0])]
    pdfs = []
    for c in args[1:]:
        t, ind = ler_pdf(c), {}
        for k in range(len(t) - 3):
            ind.setdefault(tuple(x[0] for x in t[k:k + 4]), []).append(k)
        pdfs.append((t, ind))
    conta, soltas = collections.Counter(), []
    for q in questoes:
        (cob, campos), toks = max(((alinhar(q, t, i), t) for t, i in pdfs), key=lambda x: x[0][0])
        if cob < 0.6:
            soltas.append(q["id"])
            continue
        conta["alinhadas"] += 1
        fonte = collections.Counter(toks[j][3] for c in campos for j in c[3].values()).most_common(1)
        fonte = fonte[0][0] if fonte else ""
        for nome, texto, ps, par in campos:
            comuns = {x for x in "biu" if par and sum(x in toks[j][2] for j in par.values()) > 0.7 * len(par)}   # estilo do campo todo não é destaque
            est = lambda k: ("".join(x for x in toks[par[k]][2] if x not in comuns) or ("letra" if toks[par[k]][3] != fonte and not comuns else "")) if k in par else ""
            marcas = [(m.start(), m.end()) for m in MARCA.finditer(SEM_TEXTO.sub(lambda m: " " * len(m.group()), texto))]
            k = 0
            while k < len(ps):
                e = est(k)
                if not e:
                    k += 1
                    continue
                j = k
                while j + 1 < len(ps) and est(j + 1) == e:
                    j += 1
                ini, fim = ps[k][1], ps[j][2]
                antes = texto[:ini]
                aspas = re.search(r"[“\"'‘«]\s*$", antes) or antes.count("“") > antes.count("”")
                if j - k + 1 < 0.9 * len(ps) and not aspas and not any(a < fim and b > ini for a, b in marcas):
                    conta["destaque perdido"] += 1
                    print(f"DESTAQUE PERDIDO  {q['id']} {nome} [{e}]  …{texto[max(0, ini - 45):ini]}⟦{texto[ini:fim]}⟧{texto[fim:fim + 25]}".replace("\n", " ⏎ "))
                k = j + 1
            if any(est(k) for k in range(len(ps))) or len({toks[j][3] for j in par.values()}) > 1 or any(toks[j][2] for j in par.values()):
                for a, b in marcas:
                    dentro = [k for k, p in enumerate(ps) if p[1] >= a and p[2] <= b]
                    if dentro and not any(est(k) for k in dentro):
                        conta["marca sem par"] += 1
                        print(f"MARCA SEM PAR     {q['id']} {nome}  {texto[a:b]}")
            if len(ps) > 3 and len(ps) - 1 in par:
                seguinte = toks[par[len(ps) - 1] + 1:par[len(ps) - 1] + 5]
                if seguinte and seguinte[0][1][:1].islower() and not re.fullmatch(r"[a-e]|[ivx]+", seguinte[0][1]) and not re.search(r"[.!?:;”\")]\s*$", texto):
                    conta["conferir o fim"] += 1
                    print(f"CONFERIR O FIM    {q['id']} {nome}  …{texto[-45:]} ‖ no PDF segue: {' '.join(t[1] for t in seguinte)}".replace("\n", " ⏎ "))
    print(f"\n{len(questoes)} questões; " + ", ".join(f"{v} {k}" for k, v in conta.items()) + (f"; {len(soltas)} não achadas no PDF: {' '.join(soltas[:10])}" if soltas else ""))


main()
