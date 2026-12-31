// Datas como texto 'AAAA-MM-DD', no fuso do aparelho. Contas em UTC para não sofrer com horário de verão.
const utc = iso => { const [a, m, d] = iso.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const texto = ms => new Date(ms).toISOString().slice(0, 10);

export const diaDe = (quando = new Date()) => {
  const d = new Date(quando);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const somaDias = (iso, n) => texto(utc(iso) + n * 864e5);
export const diasEntre = (de, ate) => Math.round((utc(ate) - utc(de)) / 864e5);
export const diaSemana = iso => new Date(utc(iso)).getUTCDay(); // 0 = domingo
export const segundaDe = iso => somaDias(iso, -((diaSemana(iso) + 6) % 7));
export const domingoSeguinte = iso => somaDias(iso, 7 - diaSemana(iso)); // sempre depois da data
export const diaMes = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7);
export const NOMES_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const SIGLAS_DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const porExtenso = iso => `${NOMES_DIA[diaSemana(iso)]}, ${diaMes(iso)}`;
