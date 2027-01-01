// Blocos do dia e sorteio das questões de cada bloco.
import { diaSemana } from './datas.js';

export const MINUTOS = { CE: 2.5, AE: 4.5 }; // responder + ler o comentário
export const minutosDo = b => b.minutos || Math.round((MINUTOS[b.formato] || 0) * (b.qtd || 0));

/** Quantidade ajustada às horas que a pessoa tem naquele dia da semana. */
export function ajustarQuantidade(bloco, data, horas, padrao) {
  if (!bloco.qtd || bloco.fixo) return bloco;
  const d = diaSemana(data), fator = padrao[d] ? (horas[d] ?? padrao[d]) / padrao[d] : 1;
  return { ...bloco, qtd: fator ? Math.max(3, Math.round(bloco.qtd * fator)) : 0 };
}

// Sorteio com semente: o mesmo bloco dá a mesma lista no celular e no computador.
function sorteador(semente) {
  let h = 2166136261;
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h |= 0; h = h + 0x6D2B79F5 | 0;
    let t = Math.imul(h ^ h >>> 15, 1 | h);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function embaralhar(lista, semente) {
  const r = sorteador(semente), a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * Escolhe as questões do bloco: primeiro as inéditas para a pessoa, alternando os tópicos e juntando as do mesmo texto,
 * mas sem deixar de fora um tópico que ainda tem questão (o diagnóstico cobra 20 assuntos em 20 questões);
 * se faltar em bloco A–E, completa com C/E inéditas do mesmo assunto;
 * depois volta às que errou ou deixou em branco e, por fim, às mais antigas.
 * `ultima` é um Map questão -> última tentativa. `usadas` são as já sorteadas em sessões abertas.
 */
export function sortear(bloco, questoes, ultima, usadas = new Set()) {
  const doAssunto = questoes.filter(q => bloco.topicos.includes(q.topico) && q.situacao === 'ok' && !q.reservada && !usadas.has(q.id));
  const vale = doAssunto.filter(q => q.formato === bloco.formato);
  const escolhidas = [], dentro = new Set(), cobertos = new Set();
  const alternar = lista => {
    const novas = lista.filter(q => !ultima.has(q.id)), filas = bloco.topicos.map(t => embaralhar(novas.filter(q => q.topico === t), bloco.id + t)).filter(f => f.length);
    if (filas.length > bloco.qtd) { const feitas = new Map(filas.map(f => [f, doAssunto.filter(q => q.topico === f[0].topico && ultima.has(q.id)).length])); filas.sort((a, b) => feitas.get(a) - feitas.get(b)); }   // não cabe um de cada: começa pelos menos respondidos
    const esperando = () => filas.filter(f => f.length && !cobertos.has(f[0].topico)).length;
    const pegar = q => { const vagas = bloco.qtd - escolhidas.length; if (vagas > 0 && !dentro.has(q.id) && (!cobertos.has(q.topico) || vagas > esperando())) { dentro.add(q.id); escolhidas.push(q); cobertos.add(q.topico); return true; } };
    while (escolhidas.length < bloco.qtd && filas.some(f => f.length)) {
      for (const f of filas) {
        while (f.length && dentro.has(f[0].id)) f.shift();
        const q = f[0]; if (!q || !pegar(q)) continue;
        f.shift(); if (q.apoio) novas.filter(x => x.apoio === q.apoio).forEach(pegar); // já leu o texto: responde as irmãs no mesmo bloco
      }
    }
  };
  alternar(vale);
  if (bloco.formato === 'AE') alternar(doAssunto.filter(q => q.formato === 'CE'));
  if (escolhidas.length < bloco.qtd) {
    const ordem = q => { const t = ultima.get(q.id); return (t.correta ? '1' : '0') + t.respondida_em; };
    escolhidas.push(...vale.filter(q => ultima.has(q.id)).sort((a, b) => ordem(a).localeCompare(ordem(b))).slice(0, bloco.qtd - escolhidas.length));
  }
  return agruparApoio(escolhidas.sort((a, b) => (a.formato !== bloco.formato) - (b.formato !== bloco.formato))).map(q => q.id);
}

// Questões do mesmo texto de apoio ficam juntas, na ordem da prova.
export function agruparApoio(lista) {
  const saida = [], feitos = new Set();
  for (const q of lista) {
    if (feitos.has(q.id)) continue;
    const grupo = q.apoio ? lista.filter(x => x.apoio === q.apoio).sort((a, b) => a.id.localeCompare(b.id)) : [q];
    for (const g of grupo) if (!feitos.has(g.id)) { feitos.add(g.id); saida.push(g); }
  }
  return saida;
}
