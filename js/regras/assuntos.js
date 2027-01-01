// Assuntos do dia: junta os blocos por assunto e diz como a pessoa vai em cada um.

export const POUCAS = 5;       // com menos respostas que isto a porcentagem engana: a tela mostra "2 de 3 certas", sem cor
export const MISTO = 5;        // bloco com este tanto de assuntos ou mais (diagnóstico) mostra só os principais
export const PRINCIPAIS = 4;

/**
 * Como a pessoa vai no assunto: 'novo', 'cedo', 'sim' (70% ou mais), 'meio' (de 50% a 69%) ou 'nao'.
 * 70% é a linha em que o app já manda ler antes de seguir; metade é onde a Cebraspe deixa de dar ponto e onde fica o mínimo do BACEN.
 */
export function faixaDoAssunto({ n, certas }) {
  if (!n) return 'novo'; if (n < POUCAS) return 'cedo';
  const taxa = Math.round(100 * certas / n); return taxa >= 70 ? 'sim' : taxa >= 50 ? 'meio' : 'nao';   // a mesma porcentagem que aparece na tela
}

/** Questões do bloco por assunto: Map assunto -> { feitas, total }. Sem o banco no aparelho, total é null (ou a quantidade do bloco, se o assunto é um só). */
function porAssunto({ topicos, questoes, qtd }) {
  const m = new Map(topicos.map(t => [t, { feitas: 0, total: questoes ? 0 : topicos.length === 1 ? qtd : null }]));
  for (const q of questoes || []) { const x = m.get(q.topico) || m.set(q.topico, { feitas: 0, total: 0 }).get(q.topico); x.total++; if (q.feita) x.feitas++; }
  return m;
}

/**
 * blocos: [{ id, topicos, questoes: [{ topico, feita }] ou null, qtd, naOrdem }]. naOrdem: os assuntos já vêm do mais ao menos importante.
 * Devolve os assuntos dos blocos comuns e cada bloco misto com os principais (pelo peso na prova) e os outros. Assunto que se repete no dia fica num cartão só, com a conta somada.
 */
export function reunirAssuntos(blocos, peso = () => 0) {
  const vistos = new Map(), mistos = [], misto = b => b.naOrdem || b.topicos.length >= MISTO;
  /** Os assuntos do bloco que ainda não tinham cartão; nos que já tinham, soma. */
  const novos = b => {
    const lista = []; for (const [topico, c] of porAssunto(b)) {
      if (c.total === 0) continue; const ja = vistos.get(topico);
      if (ja) { ja.feitas += c.feitas; ja.total = ja.total === null || c.total === null ? null : ja.total + c.total; } else { const x = { topico, ...c }; vistos.set(topico, x); lista.push(x); }
    } return lista;
  };
  const normais = blocos.filter(b => !misto(b)).flatMap(novos);
  for (const b of blocos.filter(misto)) {
    const lista = novos(b);
    if (!b.naOrdem) { const p = new Map(lista.map(x => [x.topico, peso(b, x.topico)])); lista.sort((a, c) => p.get(c.topico) - p.get(a.topico)); }
    const sobra = lista.length - PRINCIPAIS === 1 ? PRINCIPAIS + 1 : PRINCIPAIS;   // um assunto sozinho não merece um "ver mais"
    if (lista.length) mistos.push({ bloco: b, questoes: b.questoes?.length ?? b.qtd, assuntos: lista.length, principais: lista.slice(0, sobra), outros: lista.slice(sobra) });
  }
  return { normais, mistos };
}
