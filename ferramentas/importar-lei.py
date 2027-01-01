"""Transforma o texto oficial de uma norma em conteudo/leis/<id>.json, com uma âncora por dispositivo.

Uso: python -I ferramentas/importar-lei.py <pasta com os originais> [<id> ...]
Espera <pasta>/<id>/original.html (ou original.txt, extraído de PDF). Os dados de cada norma ficam em ferramentas/leis.json.
"""
import html
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")
LEIS = json.loads((RAIZ / "ferramentas/leis.json").read_text(encoding="utf-8"))

ASPAS = "\"“”"
RE_TITULO = re.compile(r"^(T[ÍI]TULO|CAP[ÍI]TULO|SE[ÇC][ÃA]O|SUBSE[ÇC][ÃA]O)\s+([IVXLC]+(?:-[A-Z])?|[ÚU]NIC[OA])\b\s*[-–—]?\s*(.*)$", re.I)
RE_ART = re.compile(r"^Art\.?\s*(\d+)\s*(?:[ºo°ª]|\.º)?((?:-[A-Z]+)*)\s*[.\-–]?\s*(.*)$")
RE_ARTS = re.compile(r"^(Arts\.\s*\d+[ºo]?\s*(?:a|e|,)\s*[\dºo, e-]+?)\s*(\(.*\))\s*$")
RE_PAR = re.compile(r"^§\s*(\d+)\s*[ºo°]?((?:-[A-Z]+)*)\s*[.\-–]?\s*(.*)$")
RE_UNICO = re.compile(r"^Par[áa]grafo [úu]nico\s*[.\-–]?\s*(.*)$", re.I)
RE_INCISO = re.compile(r"^([IVXLC]+)((?:-[A-Z]+)*)\s*[-–—]\s*(.*)$")
RE_ALINEA = re.compile(r"^([a-z]{1,2})\)\s*(.*)$")
RE_NOTA = re.compile(
    r"\s*\((?=[^()]*(?:reda[çc][ãa]o|acrescid|revogad|vide|inclu[íi]d|renumerad|vetad|declarad|ADI|suspens|transformad|convertid|expressão|promulgad|primitivo))"
    r"((?:[^()]|\([^()]*\))*)\)\s*$", re.I)
RE_FECHA = re.compile(rf"[{ASPAS}]\s*(?:\(NR\))?\s*((?:\((?:[^()]|\([^()]*\))*\))?)\s*$")
RE_FIM = re.compile(r"^(Bras[íi]lia|Rio de Janeiro),?\s+(em\s+)?\d{1,2}[ºo°]?\s+de\s+\w+\s+de\s+\d{4}", re.I)
NIVEL_TITULO = {"T": "titulo", "C": "cap", "S": "secao", "B": "subsecao"}


def linhas_html(caminho: Path) -> list[str]:
    bruto = caminho.read_bytes()
    try:
        s = bruto.decode("utf-8")
    except UnicodeDecodeError:
        s = bruto.decode("cp1252", "replace")
    s = re.sub(r"(?is)<(script|style|head).*?</\1>", "", s)
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</tr>|</h\d>|</li>", "\n", s)
    s = html.unescape(re.sub(r"<[^>]+>", "", s)).replace("\xa0", " ")
    return [l for l in (re.sub(r"\s+", " ", x).strip() for x in s.split("\n")) if l]


def linhas_dou(caminho: Path) -> list[str]:
    """Página do Diário Oficial: o texto vai até o aviso de versão certificada, e alguma frase vem partida em dois parágrafos."""
    linhas = linhas_html(caminho)
    linhas = linhas[:next((i for i, l in enumerate(linhas) if l.startswith("Este conteúdo não substitui")), len(linhas))]
    linhas[-1] = re.sub(r"\s*\d{5}\.\d{6}/\d{4}-\d{2}$", "", linhas[-1])   # número do processo
    return juntar(linhas)


def linhas_pdf(caminho: Path) -> list[str]:
    return juntar(caminho.read_text(encoding="utf-8").replace("\f", "\n").split("\n"))


def juntar(linhas: list[str]) -> list[str]:
    """A frase pode vir quebrada no meio: junta tudo que não começa com um marcador."""
    saida: list[str] = []
    for l in linhas:
        l = re.sub(r"\s+", " ", l).strip()
        if not l:
            continue
        marcador = any(r.match(l) for r in (RE_TITULO, RE_ART, RE_PAR, RE_UNICO, RE_INCISO, RE_ALINEA))
        if marcador or not saida or l.isupper() or saida[-1].isupper():
            saida.append(l)
        else:
            saida[-1] = saida[-1][:-1] + l if re.search(r"\w-$", saida[-1]) and l[0].islower() else saida[-1] + " " + l
    return saida


def descolar(linhas: list[str]) -> list[str]:
    """Separa dispositivos que vieram na mesma linha e tira o pontilhado das alterações."""
    saida = []
    for l in linhas:
        l = re.sub(r"\s*\.{8,}\s*", " ", l).strip()
        l = re.sub(r"\(NR\)\s*(?=[\"“”]?\s*(?:Art\.|§|Se[çc][ãa]o|CAP[ÍI]TULO))", "(NR)\n", l)
        l = re.sub(r"(?<=[A-ZÇÃÕÁÉÍÓÚÊÔ]{3})\s+(?=Art\. \d+[ºo]?\.? [A-Z])", "\n", l)
        saida += [x.strip() for x in l.split("\n") if x.strip(" ." + ASPAS)]
    return saida


def ordinal(n: str) -> str:
    return n + ("º" if int(n) < 10 else "")


def importar(lid: str, pasta: Path) -> dict:
    cfg = LEIS[lid]
    d = pasta / lid
    pagina = d / "original.html"
    linhas = descolar(linhas_pdf(d / "original.txt") if not pagina.exists() else linhas_dou(pagina) if "in.gov.br" in cfg["fonte"] else linhas_html(pagina))
    if cfg.get("comeca_em"):
        i = max(k for k, l in enumerate(linhas) if l.startswith(cfg["comeca_em"]))
        linhas = linhas[i + 1:]
    itens: list[dict] = []
    usadas: set[str] = set()
    contagem: dict[str, int] = {}
    art = par = inc = None
    so_anexo = bool(cfg.get("so_anexo"))
    no_anexo = comecou = so_anexo
    citando = fechou = False   # dentro de aspas: texto de outra norma que esta altera
    proprio = 0                # último artigo da própria norma

    def ancora(base: str) -> str:
        a, k = base, 2
        while a in usadas:
            a, k = f"{base}-v{k}", k + 1
        usadas.add(a)
        return a

    def novo(anc: str, nivel: int, rotulo: str, texto: str, tipo: str) -> str:
        texto, notas = texto.strip(), []
        while (m := RE_NOTA.search(texto)):
            notas.insert(0, m.group(1).strip())
            texto = texto[: m.start()].strip()
        item = {"ancora": ancora(anc), "nivel": nivel, "tipo": tipo, "rotulo": rotulo, "texto": texto}
        if notas:
            item["nota"] = " · ".join(notas)
        if not texto and tipo != "titulo":
            item["revogado"] = True
        if citando:
            item["citado"] = True
        itens.append(item)
        return item["ancora"]

    for l in linhas:
        if RE_FIM.match(l) and comecou:
            if not cfg.get("anexo"):
                break
            no_anexo, art, par, inc, citando = True, None, None, None, False
            continue
        if no_anexo and not so_anexo:
            dispositivo = RE_TITULO.match(l) or RE_INCISO.match(l) or RE_ALINEA.match(l)
            if not dispositivo and not (itens and itens[-1]["ancora"].startswith("anexo")):
                continue
        if re.fullmatch(rf"[{ASPAS}]?\s*\(NR\)?\s*", l):  # sobra de um pontilhado: só fecha a citação
            citando, fechou = False, True
            continue
        abre = l[0] in ASPAS and len(l) > 1
        if abre:
            citando, l = True, l[1:].strip()
        fecha = False
        if citando and (m := RE_FECHA.search(l)):
            fecha, l = True, (l[: m.start()] + " " + m.group(1)).strip()
        # a norma volta a falar por si: artigo sem aspas que continua a numeração própria
        if citando and not abre and fechou and (m := RE_ART.match(l)) and not m.group(2) and int(m.group(1)) == proprio + 1:
            citando = False
        fechou = fecha or (fechou and not abre)

        if (m := RE_TITULO.match(l)):
            comecou = True
            tipo = m.group(1).upper()
            chave = NIVEL_TITULO["B" if tipo.startswith("SUB") else tipo[0]]
            contagem[chave] = contagem.get(chave, 0) + 1
            novo(f"{'anexo-' if no_anexo and not so_anexo else ''}{chave}-{contagem[chave]}", 0, f"{m.group(1)} {m.group(2)}", m.group(3), "titulo")
        elif (m := RE_ART.match(l)) and (not no_anexo or so_anexo):
            comecou = True
            par = inc = None
            art = novo(f"art-{int(m.group(1))}{m.group(2).lower()}", 1, f"Art. {ordinal(m.group(1))}{m.group(2)}", m.group(3), "artigo")
            if not citando:
                proprio = int(m.group(1))
        elif comecou and (m := RE_ARTS.match(l)):
            nums = re.findall(r"\d+", m.group(1))
            novo("arts-" + "-a-".join(nums), 1, m.group(1), m.group(2), "artigo")
            proprio = int(nums[-1])
        elif not comecou:
            continue
        elif art and (m := RE_PAR.match(l)):
            inc = None
            par = novo(f"{art}-par-{int(m.group(1))}{m.group(2).lower()}", 2, f"§ {ordinal(m.group(1))}{m.group(2)}", m.group(3), "paragrafo")
        elif art and (m := RE_UNICO.match(l)):
            inc = None
            par = novo(f"{art}-par-unico", 2, "Parágrafo único", m.group(1), "paragrafo")
        elif (art or no_anexo) and (m := RE_INCISO.match(l)):
            inc = novo(f"{par or art or 'anexo'}-{m.group(1).lower()}{m.group(2).lower()}", 3 if par else 2, m.group(1) + m.group(2), m.group(3), "inciso")
        elif (art or no_anexo) and (m := RE_ALINEA.match(l)):
            novo(f"{inc or par or art or 'anexo'}-{m.group(1)}", 2 + bool(par) + bool(inc), m.group(1) + ")", m.group(2), "alinea")
        elif itens:
            ult = itens[-1]
            nota = RE_NOTA.fullmatch(" " + l) if l.startswith("(") else None
            if nota:
                ult["nota"] = (ult.get("nota", "") + " · " + nota.group(1).strip()).strip(" ·")
            elif ult["tipo"] == "titulo":
                ult["texto"] = (ult["texto"] + " " + l).strip()
            else:
                ult["texto"] = (ult["texto"] + "\n" + l).strip()
                ult.pop("revogado", None)
        if fecha:
            citando = False

    return {"id": lid, "sigla": cfg["sigla"], "titulo": cfg["titulo"], "sobre": cfg["sobre"], "fonte": cfg["fonte"],
            "conferida_em": cfg["conferida_em"], **({"aviso": cfg["aviso"]} if cfg.get("aviso") else {}), "itens": itens}


def main() -> None:
    pasta = Path(sys.argv[1])
    destino = RAIZ / "conteudo/leis"
    destino.mkdir(parents=True, exist_ok=True)
    for lid in sys.argv[2:] or list(LEIS):
        lei = importar(lid, pasta)
        proprios = [i for i in lei["itens"] if i["tipo"] == "artigo" and not i.get("citado")]
        nums = {int(n) for a in proprios for n in re.findall(r"\d+", a["ancora"].split("-v")[0])[:2]}
        for a in proprios:
            if a["ancora"].startswith("arts-"):
                de, ate = [int(n) for n in re.findall(r"\d+", a["ancora"])][:2]
                nums |= set(range(de, ate + 1))
        faltam = [n for n in range(1, max(nums or {0}) + 1) if n not in nums]
        repetidas = [i["ancora"] for i in lei["itens"] if re.search(r"-v\d+", i["ancora"]) and not i.get("citado")]
        (destino / f"{lid}.json").write_text(json.dumps(lei, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{lid:9} {len(proprios):3} artigos próprios (até {max(nums or {0})}) {len(lei['itens']):4} dispositivos, {sum(1 for i in lei['itens'] if i.get('citado')):3} citados"
              + (f" | FALTAM {faltam[:12]}" if faltam else "") + (f" | repetidas {len(repetidas)} {repetidas[:4]}" if repetidas else ""))


if __name__ == "__main__":
    main()
