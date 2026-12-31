"""Junta prova e gabarito oficial em um texto único, pronto para classificar.

Uso: python -I ferramentas/preparar-prova.py <id da prova> [<id> ...]
Lê  acervo/originais/<id>/{prova,gabarito,gabarito_basicos}.pdf  (baixa das bancas se faltar)
Cria acervo/bruto/<id>.txt e acervo/bruto/<id>.gabarito.json
"""
import json
import re
import subprocess
import sys
import urllib.request
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")
CONFIG = json.loads((RAIZ / "ferramentas/provas.json").read_text(encoding="utf-8"))


def texto(pdf: Path) -> str:
    r = subprocess.run(["pdftotext", "-enc", "UTF-8", "-raw", str(pdf), "-"], capture_output=True, check=True)
    return r.stdout.decode("utf-8", "replace").replace("\f", "\n")


def garantir(prova: dict, campo: str) -> Path:
    destino = RAIZ / "acervo/originais" / prova["id"] / f"{campo}.pdf"
    if not destino.exists():
        if campo not in prova:
            raise SystemExit(f"{prova['id']}: falta {destino} (sem endereço oficial em provas.json)")
        destino.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(CONFIG[prova["banca"]] + prova[campo], timeout=60) as r:
            destino.write_bytes(r.read())
    return destino


def ler_gabarito(txt: str, titulo: str | None) -> dict[int, str]:
    linhas = [l.strip() for l in txt.split("\n")]
    if titulo:
        inicio = next(i for i, l in enumerate(linhas) if titulo.lower() in l.lower())
        linhas = linhas[inicio + 1:]
    resp: dict[int, str] = {}
    nums: list[int] = []
    for l in linhas:
        partes = l.split()
        if partes and all(p.isdigit() for p in partes):
            nums = [int(p) for p in partes]
        elif nums and partes and all(re.fullmatch(r"[A-EX*]|0", p) for p in partes):
            for n, letra in zip(nums, partes):
                if n and letra != "0" and n not in resp:
                    resp[n] = "ANULADA" if letra in "X*" else letra
            nums = []
        elif titulo and resp and re.search(r"[a-z]{4}", l):
            break  # começou o gabarito de outro cargo
    return resp


def limpar(txt: str) -> str:
    """Tira cabeçalhos, rodapés e sobras de página: linhas que se repetem em quase toda página."""
    linhas = [re.sub(r"[ \t]+", " ", l).strip() for l in txt.split("\n")]
    molde = Counter(re.sub(r"\d+", "#", l) for l in linhas if len(l) > 25)
    fixas = {m for m, n in molde.items() if n >= 5 and re.search(r"p[áa]gina|conhecimento|cebraspe|dataprev|tribunal|minist|empresa de", m, re.I)}
    saida = [l for l in linhas if re.sub(r"\d+", "#", l) not in fixas and not re.fullmatch(r"[\d,./: ]{12,}|Realização", l)]
    return re.sub(r"\n{3,}", "\n\n", "\n".join(saida)).strip()


def main(ids: list[str]) -> None:
    provas = {p["id"]: p for p in CONFIG["provas"]}
    (RAIZ / "acervo/bruto").mkdir(parents=True, exist_ok=True)
    for pid in ids or list(provas):
        p = provas[pid]
        gab = ler_gabarito(texto(garantir(p, "gabarito")), p.get("titulo"))
        if "gabarito_basicos" in p:
            gab = {**ler_gabarito(texto(garantir(p, "gabarito_basicos")), None), **gab}
        de = p.get("de", 1)
        esperado = set(range(de, de + p["itens"]))
        falta = sorted(esperado - set(gab))
        gab = {n: gab[n] for n in sorted(esperado & set(gab))}
        corpo = limpar(texto(garantir(p, "prova")))
        cab = [f"PROVA {pid} | banca {p['banca']} | {p['orgao']} {p['ano']} | {p['cargo']}",
               f"FORMATO {'CE (Certo/Errado)' if p['banca'] == 'cebraspe' else 'AE (A a E)'} | itens {de} a {de + p['itens'] - 1}",
               "GABARITO OFICIAL DEFINITIVO: " + ", ".join(f"{n} {g}" for n, g in gab.items()), "=" * 60, ""]
        (RAIZ / f"acervo/bruto/{pid}.txt").write_text("\n".join(cab) + corpo + "\n", encoding="utf-8")
        (RAIZ / f"acervo/bruto/{pid}.gabarito.json").write_text(json.dumps(gab, ensure_ascii=False), encoding="utf-8")
        letras = Counter(gab.values())
        print(f"{pid:18} gabarito {len(gab)}/{p['itens']}{' FALTA ' + str(falta) if falta else ''} {dict(sorted(letras.items()))} | texto {len(corpo.splitlines())} linhas")


if __name__ == "__main__":
    main(sys.argv[1:])
