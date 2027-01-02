// Ritmo de prova: quanto tempo a pessoa leva por questão, perto do que a prova dá.
// BACEN: 5 horas para 90 questões. ANPD: 5 horas para 120 itens e dois textos; tirando 80 minutos dos textos, sobram 220.
export const RITMO = { AE: Math.round(300 * 60 / 90), CE: Math.round(220 * 60 / 120) };
const TETO = 600;   // mais de 10 minutos numa questão é pausa, não leitura: conta como 10

/** respostas: [{ formato, tempo_seg }]. Devolve, por formato, a média por questão e a referência da prova; vazio quando não há tempo guardado. */
export function ritmoDe(respostas) {
  return Object.keys(RITMO).map(formato => {
    const l = respostas.filter(r => r.formato === formato && r.tempo_seg > 0).map(r => Math.min(TETO, r.tempo_seg));
    return l.length ? { formato, n: l.length, media: Math.round(l.reduce((s, x) => s + x, 0) / l.length), prova: RITMO[formato] } : null;
  }).filter(Boolean);
}
/** Minutos de um simulado montado na hora: a prévia e o relógio usam a mesma conta. */
export const minutosPara = formatos => { const ce = formatos.filter(f => f === 'CE').length; return Math.round((ce * 19 + (formatos.length - ce) * 33) / 10); };
/** 118 -> "1min58"; 45 -> "45 s". */
export const minSeg = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)}min${String(s % 60).padStart(2, '0')}`;
