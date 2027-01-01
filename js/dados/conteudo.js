// Conteúdo do app: taxonomia, concursos, cronograma, leis, fichas (público) e questões (privadas).
const { Base, Nuvem } = self;

const memoria = new Map();
export function json(caminho) {
  if (!memoria.has(caminho)) memoria.set(caminho, fetch(caminho).then(r => { if (!r.ok) throw new Error(`${caminho}: ${r.status}`); return r.json(); }).catch(e => { memoria.delete(caminho); throw e; }));
  return memoria.get(caminho);
}

export const C = { disciplinas: [], topicos: new Map(), reforcos: {}, concursos: [], cronograma: null, catalogo: null, temas: [] };

export async function carregarConteudo() {
  const [tax, bacen, anpd, cronograma, catalogo, temas] = await Promise.all([
    json('conteudo/taxonomia.json'), json('conteudo/concursos/bacen-2027.json'), json('conteudo/concursos/anpd-2027.json'),
    json('conteudo/cronograma/bacen-anpd-2027.json'), json('conteudo/catalogo.json'), json('conteudo/discursivas/temas.json')]);
  C.disciplinas = tax.disciplinas; C.reforcos = tax.reforcos;
  for (const d of tax.disciplinas) for (const t of d.topicos) C.topicos.set(`${d.id}/${t.id}`, { ...t, id: `${d.id}/${t.id}`, disciplina: d });
  C.concursos = [bacen, anpd]; C.cronograma = cronograma; C.catalogo = catalogo; C.temas = temas.temas;
}
export const concurso = id => C.concursos.find(c => c.id === id);
export const nomeTopico = id => C.topicos.get(id)?.nome || id;
export const nomeDisciplina = id => C.disciplinas.find(d => d.id === id)?.nome || id;
export const documento = id => json(id.startsWith('ficha-') ? `conteudo/fichas/${id.slice(6)}.json` : `conteudo/leis/${id}.json`);

/** Onde ler sobre a questão: a referência dela ou, se não houver, a leitura padrão do tópico. */
export function leituraDe(q) {
  if (q.refs?.length) return q.refs;
  const t = C.topicos.get(q.topico);
  return t ? [t.leitura || { doc: 'ficha-' + t.disciplina.id, ancora: t.id.split('/')[1] }] : [];
}
/** Onde está a explicação passo a passo do tópico, se já foi escrita. */
export function explicacaoDe(topico) {
  const [d, t] = topico.split('/');
  return C.catalogo.documentos.find(x => x.id === 'ficha-' + d)?.explicadas?.includes(t) ? { doc: 'ficha-' + d, ancora: t } : null;
}
/** A ficha em dois níveis do tópico, se já foi escrita. */
export function fichaDe(topico) { const [d, t] = topico.split('/'), x = C.catalogo.documentos.find(x => x.id === 'ficha-' + d); return x?.novas?.[t] ? { doc: x.id, ancora: t } : null; }
/** O que abrir por causa de uma questão: a ficha, no trecho que a questão cobra e com os artigos dela; sem ficha nova, a referência da questão ou a leitura padrão do tópico. */
export function leituraDaQuestao(q) {
  const f = fichaDe(q.topico); if (!f) return leituraDe(q)[0];
  return { ...f, trecho: C.catalogo.documentos.find(x => x.id === f.doc).novas[f.ancora][q.trecho] ? q.trecho : null, refs: q.refs || [] };
}
/** 'art-3-par-1' -> 'art. 3º, § 1º'. Art. 55-A e inciso X do art. 5º têm a mesma cara: quem desempata é o catálogo. */
export function rotuloAncora(doc, ancora) {
  const anexo = ancora.startsWith('anexo-'), m = ancora.match(/^art-(\d+)/), partes = [];
  let resto = ancora.replace(/^anexo-/, ''), inciso = false;
  if (m) {
    const letra = doc?.com_letra?.find(a => ancora === a || ancora.startsWith(a + '-')), base = letra || m[0], n = +m[1];
    partes.push(`art. ${n}${n < 10 ? 'º' : ''}${letra ? letra.slice(m[0].length).toUpperCase() : ''}`); resto = ancora.slice(base.length + 1);
  } else if (!anexo) return '';
  const t = resto ? resto.split('-') : [];
  while (t.length) {
    const x = t.shift();
    if (x === 'par') { const y = t.shift(); partes.push(y === 'unico' ? 'parágrafo único' : `§ ${y}${+y < 10 ? 'º' : ''}`); }
    else if (!inciso && /^[ivxlc]+$/.test(x)) { partes.push(x.toUpperCase()); inciso = true; }
    else partes.push(`“${x}”`);
  }
  return partes.join(', ');
}
export const rotuloLeitura = r => {
  const doc = C.catalogo.documentos.find(d => d.id === r.doc), nome = doc?.sigla || r.doc;
  return r.trecho ? doc.novas[r.ancora][r.trecho] : r.doc.startsWith('ficha-') ? `Ficha: ${doc?.partes?.[r.ancora] || nome}` : [nome, rotuloAncora(doc, r.ancora || '')].filter(Boolean).join(', ');
};

// ---------- questões ----------
export const Q = { mapa: new Map(), lista: [], apoios: new Map(), versao: null, origem: null };   // origem: 'computador' (pasta acervo), 'nuvem' ou 'arquivo' (lote importado)

function montar(arquivos) {
  Q.mapa.clear(); Q.apoios.clear();
  for (const a of arquivos) {
    for (const [k, v] of Object.entries(a.dados.apoios || {})) Q.apoios.set(k, v);
    for (const q of a.dados.questoes) Q.mapa.set(q.id, q);
  }
  Q.lista = [...Q.mapa.values()];
}

const local = () => ['localhost', '127.0.0.1'].includes(location.hostname);

/** Mostra o que já está no aparelho e devolve; a busca por versão nova é outra função. */
export async function carregarQuestoes() {
  const guardadas = await Base.todos('banco');
  montar(guardadas.filter(a => a.dados));
  Q.versao = (await Base.ler('meta', 'banco_versao')) || null; Q.origem = (await Base.ler('meta', 'banco_origem')) || null;
}

/** Passa a lista por fn, até 5 de cada vez. Se uma falhar, as que faltam nem começam. */
async function aosPoucos(lista, fn) {
  const fila = [...lista];
  await Promise.all([...Array(5)].map(async () => { try { while (fila.length) await fn(fila.shift()); } catch (e) { fila.length = 0; throw e; } }));
}

async function aplicarIndice(indice, origem, baixar, aoAndar = () => {}) {
  const guardadas = new Map((await Base.todos('banco')).map(a => [a.caminho, a]));
  const novos = indice.arquivos.filter(a => guardadas.get(a.caminho)?.hash !== a.hash);
  const prontos = [];
  await aosPoucos(novos, async a => { prontos.push({ caminho: a.caminho, hash: a.hash, dados: await baixar(a) }); aoAndar(`Baixando as questões: ${prontos.length} de ${novos.length}`); });
  const manter = new Set(indice.arquivos.map(a => a.caminho));
  await Base.transacao(['banco', 'meta'], 'readwrite', s => {
    prontos.forEach(p => s('banco').put(p));
    for (const c of guardadas.keys()) if (!manter.has(c)) s('banco').delete(c);
    s('meta').put(indice.versao, 'banco_versao'); s('meta').put(origem, 'banco_origem');
  });
  Q.origem = origem;
  if (prontos.length || guardadas.size !== manter.size) await carregarQuestoes();
  return prontos.length;
}

// Na nuvem cada versão tem nome próprio (portugues/fgv.<hash>.json). Trocar o conteúdo de um nome que já existe
// poderia entregar ao outro aparelho a cópia antiga do cache do Supabase; só o índice repete o nome, e é lido sem cache.
const naNuvem = a => 'banco/' + a.caminho.replace(/\.json$/, `.${a.hash}.json`);
const indiceDaNuvem = () => Nuvem.baixarArquivo('banco/indice.json', 'json', true).catch(e => { if (e.status === 404) return null; throw e; });

/** Procura questões novas: na pasta acervo (neste computador) ou no espaço privado da nuvem. */
export async function atualizarQuestoes(aoAndar) {
  if (local()) {
    try {
      const r = await fetch('acervo/banco/indice.json', { cache: 'no-store' });
      if (r.ok) {
        return await aplicarIndice(await r.json(), 'computador', async a => { const x = await fetch('acervo/banco/' + a.caminho, { cache: 'no-store' }); if (!x.ok) throw new Error(a.caminho); return x.json(); });
      }
    } catch { /* servidor local desligado: segue para a nuvem ou fica com o que tem */ }
  }
  if (await Nuvem.sessao()) {
    try {
      const indice = await indiceDaNuvem(); if (!indice) return 0;
      return await aplicarIndice(indice, 'nuvem', a => Nuvem.baixarArquivo(naNuvem(a), 'json'), aoAndar);
    } catch (e) { if (!(e instanceof Nuvem.SemRede)) throw e; }
  }
  return 0;
}

/** Lote em arquivo único (gerado por ferramentas/montar-banco.mjs). Com login, sobe para os outros aparelhos. */
export async function importarLote(arquivo, aoAndar = () => {}) {
  const d = JSON.parse(await arquivo.text());
  if (d?.tipo !== 'lote-questoes' || !d.indice || !d.arquivos) throw new Error('Este arquivo não é um lote de questões do painel.');
  aoAndar('Guardando no aparelho…');
  await aplicarIndice(d.indice, 'arquivo', async a => d.arquivos[a.caminho]);
  if (await Nuvem.sessao()) await enviarQuestoes(aoAndar);
  return d.indice.arquivos.reduce((s, a) => s + a.questoes, 0);
}
const marcaDeEnvio = async () => `${(await Nuvem.sessao())?.uid}:${await Base.ler('meta', 'banco_versao')}`;

/** Manda só o que a conta ainda não tem. O índice vai por último: até lá, o outro aparelho segue com a versão anterior inteira. */
export async function enviarQuestoes(aoAndar = () => {}) {
  const arquivos = await Base.todos('banco'), marca = await marcaDeEnvio();
  const blob = o => new Blob([JSON.stringify(o)], { type: 'application/json' });
  const tinha = new Set(((await indiceDaNuvem())?.arquivos || []).map(naNuvem)), faltam = arquivos.filter(a => !tinha.has(naNuvem(a)));
  let i = 0;
  await aosPoucos(faltam, async a => { await Nuvem.enviarArquivo(naNuvem(a), blob(a.dados)); aoAndar(`Enviando as questões para a sua conta: ${++i} de ${faltam.length}`); });
  await Nuvem.enviarArquivo('banco/indice.json', blob({ versao: marca.split(':')[1], arquivos: arquivos.map(a => ({ caminho: a.caminho, hash: a.hash, questoes: a.dados.questoes.length })) }));
  await Base.gravar('meta', marca, 'banco_enviado');
  const vale = new Set(arquivos.map(naNuvem));
  await aosPoucos([...tinha].filter(c => !vale.has(c)), c => Nuvem.apagarArquivo(c).catch(() => {}));   // versões antigas
  return faltam.length;
}

/** Neste computador, com login: se a pasta acervo mudou, as questões vão para a conta sem precisar pedir. Devolve se enviou. */
export async function enviarSeMudou(aoAndar) {
  if (Q.origem !== 'computador' || !Q.lista.length || !(await Nuvem.sessao())) return false;
  if (await Base.ler('meta', 'banco_enviado') === await marcaDeEnvio()) return false;
  const fazer = async () => { await enviarQuestoes(aoAndar); return true; };
  return navigator.locks ? navigator.locks.request('painel-banco', { ifAvailable: true }, trava => trava ? fazer() : false) : fazer();
}
