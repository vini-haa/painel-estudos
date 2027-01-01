// Certo ou Errado da Cebraspe: quando vale marcar na dúvida e quando é melhor deixar em branco.
// Como cada erro tira um ponto, marcar rende em média 2p - 1 por item (p = chance de acertar): acima da metade vale marcar; abaixo, o branco ganha.

export const NIVEIS = { 1: 'Tenho certeza', 2: 'Em dúvida', 3: 'Chute' };
const SEGURO = .9;      // só aconselha com 90% de segurança
const POUCO = 8;        // com menos respostas que isto não dá conselho nenhum
const BASTANTE = 40;    // com isto de respostas e ainda sem lado, o acerto está perto da metade: tanto faz

/** Chance de o acerto verdadeiro passar da metade, tendo visto `certas` em `n`. Começo neutro: Beta(2, 2). */
export function chanceDeGanhar(certas, n) {
  // Beta com números inteiros: é a chance de n + 3 moedas darem no máximo certas + 1 caras
  const moedas = n + 3; let ln = -moedas * Math.LN2, soma = Math.exp(ln);
  for (let j = 1; j <= certas + 1; j++) { ln += Math.log((moedas - j + 1) / j); soma += Math.exp(ln); }
  return Math.min(1, soma);
}

/** 'marque', 'branco', 'tanto' (muitas respostas, perto da metade) ou 'cedo'. */
export function veredito(certas, n) {
  if (n < POUCO) return 'cedo';
  const c = chanceDeGanhar(certas, n);
  return c >= SEGURO ? 'marque' : c <= 1 - SEGURO ? 'branco' : n >= BASTANTE ? 'tanto' : 'cedo';
}

/** Quantas respostas faltam para haver conselho, se o acerto continuar parecido. */
export function faltam(certas, n) {
  const taxa = (certas + 1) / (n + 2);
  for (let m = n; m < BASTANTE; m++) if (veredito(m === n ? certas : Math.round(taxa * m), m) !== 'cedo') return m - n;
  return Math.max(0, BASTANTE - n);
}

const contar = certos => {
  const n = certos.length, certas = certos.filter(Boolean).length;
  return { n, certas, taxa: n ? certas / n : null, saldo: 2 * certas - n, veredito: veredito(certas, n), faltam: faltam(certas, n) };
};

/**
 * respostas: só Certo ou Errado, a primeira de cada questão: { disciplina, correta, nivel, palpite }.
 * correta: true, false ou null (em branco). nivel: 1, 2, 3 ou null (não disse). palpite: se o que marcaria estava certo; null = não deu palpite.
 */
export function calibrar(respostas, grupos = []) {
  const brancos = respostas.filter(r => r.correta === null);
  // "na dúvida" junta o que respondeu em dúvida e o palpite do que deixou em branco: é a mesma decisão na hora da prova
  const duvidas = respostas.map(r => ({ disciplina: r.disciplina, certo: r.correta === null ? r.palpite : r.nivel === 2 ? r.correta : null })).filter(r => r.certo != null);
  return {
    niveis: [1, 2, 3].map(nivel => ({ nivel, nome: NIVEIS[nivel], ...contar(respostas.filter(r => r.correta !== null && r.nivel === nivel).map(r => r.correta)) })),
    brancos: { total: brancos.length, ...contar(brancos.map(r => r.palpite).filter(p => p != null)) },
    duvida: contar(duvidas.map(r => r.certo)),
    grupos: grupos.map(g => ({ nome: g.nome, ...contar(duvidas.filter(r => g.disciplinas.includes(r.disciplina)).map(r => r.certo)) })),
  };
}
