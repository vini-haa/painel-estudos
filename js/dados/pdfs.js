// PDFs da pessoa: guardados no aparelho e, com login, no espaço privado da nuvem.
const { Base, Nuvem } = self;
const LIMITE = 50 * 1048576; // plano grátis do Supabase

const paginaDe = id => +(localStorage.getItem('pdf:' + id) || 1);
const idDe = nome => nome.replace(/\.pdf$/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 80) || 'pdf';

export async function listarPdfs() {
  const aqui = (await Base.todos('arquivos')).map(a => ({ id: a.id, nome: a.nome, tamanho: a.dados.size, aqui: true, pagina: paginaDe(a.id) }));
  let la = [];
  if (navigator.onLine && await Nuvem.sessao()) la = await Nuvem.listarArquivos('pdf').then(l => l.filter(x => x.name.endsWith('.pdf')).map(x => ({ id: x.name.slice(0, -4), nome: x.name.slice(0, -4).replace(/-/g, ' '), tamanho: x.metadata?.size || 0, aqui: false, pagina: paginaDe(x.name.slice(0, -4)) }))).catch(() => []);
  const ids = new Set(aqui.map(a => a.id));
  return [...aqui, ...la.filter(x => !ids.has(x.id))].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}
export async function guardarPdf(arquivo) {
  if (arquivo.type && arquivo.type !== 'application/pdf') throw new Error(`${arquivo.name} não é um PDF.`);
  const id = idDe(arquivo.name);
  await Base.gravar('arquivos', { id, nome: arquivo.name.replace(/\.pdf$/i, ''), dados: new Blob([await arquivo.arrayBuffer()], { type: 'application/pdf' }) });
  if (await Nuvem.sessao()) {
    if (arquivo.size > LIMITE) throw new Error(`${arquivo.name} tem mais de 50 MB: fica só neste aparelho.`);
    await Nuvem.enviarArquivo(`pdf/${id}.pdf`, new Blob([await arquivo.arrayBuffer()], { type: 'application/pdf' })).catch(e => { if (!(e instanceof Nuvem.SemRede)) throw e; });
  }
}
export async function abrirPdf(id) {
  const a = await Base.ler('arquivos', id); if (a) return a;
  const dados = await Nuvem.baixarArquivo(`pdf/${id}.pdf`);
  const novo = { id, nome: id.replace(/-/g, ' '), dados }; await Base.gravar('arquivos', novo); return novo;
}
export async function apagarPdf(id) {
  await Base.apagar('arquivos', id);
  if (await Nuvem.sessao()) await Nuvem.apagarArquivo(`pdf/${id}.pdf`).catch(() => {});
}
export const marcarPagina = (id, n) => localStorage.setItem('pdf:' + id, n);
