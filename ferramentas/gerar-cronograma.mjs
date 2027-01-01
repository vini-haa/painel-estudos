// Gera conteudo/cronograma/bacen-anpd-2027.json a partir do plano abaixo.
// Cada dia: blocos separados por ";". Bloco: tópicos separados por "+", formato e quantidade. Ex.: "E.des CE10".
// "?" = tópicos escolhidos na hora, pelos pontos fracos da pessoa. "@id" = discursiva. "#id" = simulado.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), json = p => JSON.parse(readFileSync(join(RAIZ, p), 'utf8'));
const tax = json('conteudo/taxonomia.json'), temas = json('conteudo/discursivas/temas.json').temas;
const T = {
  P: ['portugues', { int: 'interpretacao', coe: 'coesao', cla: 'classes-verbos', sin: 'sintaxe', pon: 'pontuacao', con: 'concordancia-regencia', cra: 'crase-pronomes', ree: 'reescrita', ofi: 'redacao-oficial' }],
  I: ['ingles', { tex: 'interpretacao-textos', voc: 'vocabulario-gramatica' }],
  R: ['raciocinio-logico', { pro: 'proposicoes', con: 'conjuntos-contagem', ari: 'aritmetica', sit: 'situacoes-logicas', geo: 'geometria-graficos' }],
  E: ['estatistica', { des: 'descritiva', pro: 'probabilidade', dis: 'distribuicoes', est: 'estimacao', tes: 'testes-hipoteses', reg: 'correlacao-regressao', glm: 'modelos-glm', ser: 'series-temporais', sob: 'sobrevivencia', cau: 'inferencia-causal', ext: 'reamostragem-extremos' }],
  G: ['programacao', { alg: 'algoritmos', pyt: 'python', pyd: 'python-dados', rti: 'r-tidyverse', rmo: 'r-modelagem', git: 'git-testes-entrega' }],
  B: ['banco-dados', { con: 'sql-consultas', ava: 'sql-avancado', ddl: 'sql-ddl-dml', mod: 'modelagem-relacional', tra: 'transacoes-indices', nos: 'nosql', dim: 'modelagem-dimensional' }],
  A: ['arquitetura-dados', { dw: 'dw-datamart', lak: 'lake-mesh', big: 'big-data', etl: 'integracao-etl', str: 'streaming', nuv: 'nuvem' }],
  V: ['bi-visualizacao', { exp: 'analise-exploratoria', vis: 'visualizacao', ind: 'indicadores-paineis', pbi: 'power-bi' }],
  M: ['ia-ml', { fun: 'fundamentos', sup: 'supervisionado', met: 'metricas-validacao', nao: 'nao-supervisionado', red: 'redes-neurais', pln: 'pln-llm', rag: 'rag-agentes', mlo: 'mlops-explicabilidade' }],
  D: ['governanca', { qua: 'qualidade-metadados', dam: 'dama-papeis', seg: 'seguranca-informacao', ia: 'ia-responsavel' }],
  L: ['protecao-de-dados', { con: 'lgpd-conceitos', bas: 'lgpd-bases-legais', sen: 'lgpd-sensiveis-criancas', dir: 'lgpd-direitos', pub: 'lgpd-poder-publico', tra: 'lgpd-transferencia', age: 'lgpd-agentes', san: 'lgpd-seguranca-sancoes', anp: 'anpd', eca: 'eca-digital', mar: 'marco-civil' }],
  S: ['etica-servidor', { reg: 'lei-8112-regime', dis: 'lei-8112-disciplina', eti: 'codigo-etica', cdi: 'conflito-interesses', imp: 'improbidade', cor: 'anticorrupcao' }],
  T: ['direito-administrativo', { pri: 'principios-organizacao', ato: 'atos', pod: 'poderes', ctr: 'controle', pro: 'processo-9784', lai: 'lai' }],
  X: ['regulacao', { teo: 'teorias', age: 'agencias', air: 'impacto-regulatorio', lin: 'lindb-liberdade' }],
  N: ['economia', { mic: 'microeconomia', mer: 'mercados-falhas', pub: 'setor-publico' }],
  C: ['gestao-decisao', { dec: 'decisao-analitica', pol: 'politicas-publicas', prj: 'projetos-processos' }],
};
const DIAG = 'P.int+P.coe+P.sin+P.pon+E.des+E.pro+E.dis+E.reg+G.pyd+B.mod+B.dim+B.con+M.fun+M.sup+M.met+M.red+L.con+L.bas+S.eti+X.teo';
const DIAG_AE = 'P.int+P.sin+P.ree+I.tex+I.voc+R.con+R.ari+E.des+E.dis+E.est+G.pyt+G.rti+B.ava+B.mod+B.dim+M.sup+M.met+M.pln+C.prj';

const PLANO = [
  { n: 0, de: '2026-12-30', ate: '2027-01-03', titulo: 'Diagnóstico', foco: ['Medir o ponto de partida nas matérias comuns, em Certo ou Errado e em A–E', 'Conhecer o app: blocos, caderno de erros e leitura'],
    dias: { qua: `${DIAG} CE20 Diagnóstico C/E, parte 1`, qui: `${DIAG_AE} AE15 Diagnóstico A–E, parte 1`, sab: `${DIAG} CE20 Diagnóstico C/E, parte 2`, dom: `${DIAG_AE} AE15 Diagnóstico A–E, parte 2` } },
  { n: 1, titulo: 'Bloco comum', foco: ['Estatística descritiva e probabilidade', 'SQL: consultas, junções, janelas e comandos', 'LGPD, arts. 1º a 10'],
    dias: { seg: 'E.des CE10; B.con+B.ddl AE6; L.con CE10', ter: 'L.con CE10; E.des AE5; P.int+P.coe CE8', qua: 'B.con CE8; L.bas CE10; I.tex+I.voc AE6', qui: 'E.pro CE10; B.ava AE5; P.cla+P.sin AE6', sex: 'L.bas CE8; B.ava+B.ddl CE8; R.pro+R.con AE5', sab: '@anpd-r1; E.pro+E.des AE5; P.pon+P.con CE6' } },
  { n: 2, titulo: 'Bloco comum', foco: ['Distribuições, estimação e testes de hipóteses', 'Modelagem relacional, transações e índices', 'LGPD, arts. 11 a 22'],
    dias: { seg: 'E.dis CE8; B.mod AE5; L.sen CE8', ter: 'E.est CE9; L.sen CE8; P.int+P.coe AE6', qua: 'B.mod CE10; E.dis+E.est AE6; I.tex+I.voc AE6', qui: 'E.tes CE8; L.dir CE12; P.sin+P.cra CE8', sex: 'B.tra CE8; E.tes+E.est AE6; R.ari+R.geo AE6', sab: '@anpd-s1; B.tra+B.mod AE6; P.ree AE6' } },
  { n: 3, titulo: 'Bloco comum', foco: ['Correlação, regressão linear e ANOVA', 'Python para dados e preparação', 'LGPD, arts. 23 a 45, e a resolução do encarregado'],
    dias: { seg: 'E.reg CE10; G.pyt AE5; L.pub CE10', ter: 'G.pyd CE10; E.reg AE5; P.coe+P.cra CE8', qua: 'L.tra+L.age CE10; V.exp CE8; I.tex+I.voc AE6', qui: 'G.pyd+G.alg CE10; E.reg+E.est AE5; P.con+P.cla AE6', sex: 'L.age CE10; G.pyt+G.pyd AE6; R.pro+R.sit AE6', sab: '@bacen-q1; V.exp+E.reg AE5; P.int CE8' } },
  { n: 4, titulo: 'Bloco comum', foco: ['Modelos supervisionados, métricas e validação', 'Modelagem dimensional e data warehouse', 'LGPD, do art. 46 ao fim'],
    dias: { seg: 'M.fun CE10; B.dim AE5; L.san CE10', ter: 'M.sup CE10; A.dw+B.dim AE5; P.sin+P.pon CE8', qua: 'L.san+L.anp CE10; M.met AE6; I.tex+I.voc AE6', qui: 'M.met CE10; B.dim CE8; P.ree+P.int AE6', sex: 'A.dw+B.dim CE8; M.sup AE6; R.con+R.ari AE6', sab: '@anpd-r2; L.anp CE8; M.fun+M.met AE5' } },
  { n: 5, titulo: 'Bloco comum', foco: ['Agrupamento, associação e redes neurais', 'Data lake, mesh, Big Data e NoSQL', 'Lei 8.112: deveres, proibições, penalidades e PAD'],
    dias: { seg: 'M.nao CE10; A.lak+A.big AE5; S.dis CE10', ter: 'M.red CE10; S.dis AE6; P.coe+P.con CE8', qua: 'A.big+A.lak CE10; M.nao AE6; I.tex+I.voc AE6', qui: 'S.reg CE10; M.red AE5; P.cla+P.sin AE6', sex: 'B.nos+A.big CE8; M.red CE8; R.geo+R.sit AE6', sab: '@anpd-s2; S.dis+S.reg CE8; B.nos+A.big AE5' } },
  { n: 6, titulo: 'Bloco comum', foco: ['LLM, RAG, prompts e agentes', 'BI, visualização, governança e qualidade', 'Improbidade e conflito de interesses', 'Carnaval: o que não couber vai para a semana seguinte'],
    dias: { seg: 'M.pln CE10; V.vis AE5; S.imp CE10', ter: 'M.rag CE10; S.imp AE5', qua: 'D.qua+D.dam CE10; M.pln AE6; I.tex+I.voc AE6', qui: 'V.ind+V.vis CE10; M.rag AE5; S.cdi CE8', sex: 'D.ia+M.mlo CE10; D.dam+D.qua AE5; P.ree+P.int AE6', sab: '#sim-comum', dom: '@bacen-q2' } },
  { n: 7, titulo: 'Matérias de cada prova', foco: ['Regulação I: falhas de mercado, teorias e Lei das Agências', 'Economia I: microeconomia e mercados', 'ETL, Airflow e Kafka', 'R e tidyverse'],
    dias: { seg: 'X.teo CE10; A.etl AE5; G.rti CE8', ter: 'N.mic CE10; X.age CE10; P.pon+P.cra CE8', qua: 'A.etl+A.str CE10; G.rti AE6; I.tex+I.voc AE6', qui: 'X.age CE10; N.mer CE10; A.str+A.etl AE5', sex: 'N.mer+X.teo CE10; G.rti AE6; R.pro+R.con AE6', sab: '@anpd-r3; X.age+X.teo CE10; E.reg+E.tes CE8' } },
  { n: 8, titulo: 'Matérias de cada prova', foco: ['Regulação II: impacto regulatório, agenda, LINDB e Liberdade Econômica', 'Economia II: setor público', 'Spark, Hadoop e nuvem', 'R para análise e modelos'],
    dias: { seg: 'X.air CE10; A.big AE5; N.pub CE8', ter: 'X.lin CE10; G.rti+G.rmo AE6; P.sin+P.coe CE8', qua: 'A.nuv+A.big CE10; X.air CE10; I.tex+I.voc AE6', qui: 'N.pub+N.mer CE10; A.nuv AE5; L.con+L.bas CE8', sex: 'X.air+X.lin CE10; G.rmo AE5; R.ari+R.sit AE6', sab: '@anpd-s3; M.sup+M.met AE6; P.ree+P.con AE6' } },
  { n: 9, titulo: 'Matérias de cada prova', foco: ['Estatística avançada I: logística, GLM, painel e séries', 'Direito Administrativo I: princípios, atos e poderes', 'ECA Digital e Decreto 12.880'],
    dias: { seg: 'E.glm AE5; T.pri CE10; L.eca CE10', ter: 'E.ser AE5; T.ato CE10; P.int+P.cla CE8', qua: 'L.eca CE10; E.glm AE5; I.tex+I.voc AE6', qui: 'T.pod CE10; E.ser AE5; B.ava+B.tra AE5', sex: 'L.eca CE10; T.ato+T.pod CE10; R.geo+R.con AE6', sab: '@bacen-q3; E.glm+E.ser AE6; M.pln+M.rag CE8' } },
  { n: 10, titulo: 'Matérias de cada prova', foco: ['Estatística avançada II: sobrevivência, inferência causal e valores extremos', 'Direito Administrativo II: Lei 9.784, controle e LAI', 'Marco Civil e decretos de 2026'],
    dias: { seg: 'E.sob AE5; T.pro CE10; L.mar CE10', ter: 'E.cau AE5; T.lai CE10; P.pon+P.con CE8', qua: 'L.mar CE10; E.ext AE5; I.tex+I.voc AE6', qui: 'T.ctr CE10; E.cau+E.sob AE5; T.lai+T.pro CE8', sex: 'L.mar CE10; T.pro+T.ctr CE8; R.pro+R.ari AE6', sab: '#sim-anpd-1; @anpd-r4; @anpd-s4' } },
  { n: 11, titulo: 'Matérias de cada prova', foco: ['tidymodels, Power BI e DAX', 'Git, Docker, MLOps e segurança da informação', 'Decisão, políticas públicas e projetos', 'Lei 12.846, Código de Ética, Regimento da ANPD e redação oficial'],
    dias: { seg: 'G.rmo AE5; S.cor AE5; S.eti CE10', ter: 'V.pbi AE6; L.anp CE10; G.git AE5', qua: 'D.seg CE10; C.dec AE5; I.tex+I.voc AE6', qui: 'C.pol AE5; C.prj AE5; P.ofi CE10', sex: 'G.git+M.mlo AE6; L.anp CE8; R.sit+R.con AE6', sab: '#sim-bacen-1', dom: '@bacen-q4' } },
  { n: 12, titulo: 'Simulados e segunda passada', foco: ['Voltar aos tópicos em que você mais perde pontos', 'Lei seca da ANPD', 'Sexta-feira Santa mais leve'],
    dias: { seg: '? AE8 bacen; ? CE12 anpd; X.teo+X.age+X.air CE8', ter: '? CE12 anpd; L.con+L.bas+L.sen+L.san CE10; I.tex+I.voc AE6', qua: '? AE8 bacen; T.ato+T.pro+T.lai CE10; P.int+P.sin CE8', qui: '? CE12 anpd; E.glm+E.sob+E.cau AE6; R.pro+R.ari AE6', sex: '? CE10 anpd', sab: '#sim-anpd-2; @anpd-r5; @anpd-s5' } },
  { n: 13, titulo: 'Simulados e segunda passada', foco: ['Segunda passada, com mais peso no BACEN', 'Ensaio geral no domingo, nos horários da prova'],
    dias: { seg: '? AE8 bacen; ? CE10 anpd; L.eca+L.mar CE8', ter: '? AE8 bacen; E.glm+E.ser+E.cau+E.ext AE6; X.air+X.lin CE8', qua: '? AE8 bacen; ? CE10 anpd; I.tex+I.voc AE6', qui: '? AE8 bacen; G.rti+G.rmo AE6; L.age+L.san CE8', sex: '? AE8 bacen; R.pro+R.con AE6; P.ree+P.int AE6', sab: '? AE8 bacen', dom: '#sim-bacen-2; @bacen-q5; @bacen-q6' } },
  { n: 14, titulo: 'Reta final BACEN', foco: ['Só A–E, mais 15 itens de lei da ANPD por dia para não esfriar', 'Sábado de descanso'],
    dias: { seg: '? AE10 bacen; L.con+L.bas+L.sen CE15', ter: 'E.tes+E.reg+E.glm+E.cau AE8; I.tex+I.voc AE6; L.eca CE15', qua: '? AE10 bacen; P.int+P.ree+P.sin AE8; L.mar+L.anp CE15', qui: '? AE10 bacen; S.dis+S.imp+S.cor AE8; X.age+X.air CE15', sex: '? AE6 bacen; L.san+L.age CE15' } },
  { n: 15, titulo: 'Reta final ANPD', foco: ['Só Certo ou Errado: leis, regulação e treino de deixar em branco', 'Discursivas até quarta', 'Sábado de descanso'],
    dias: { seg: 'L.eca+L.mar CE15; X.teo+X.age+X.air CE12; ? CE10 anpd', ter: 'L.con+L.bas+L.sen+L.dir CE12; T.ato+T.pod+T.pro CE12; @anpd-r6', qua: '? CE12 anpd; N.mic+N.mer+N.pub CE10; @anpd-s6', qui: '? CE12 anpd; L.anp+L.eca CE12; M.met+M.rag+M.pln CE10', sex: '? CE12 anpd; X.air+X.lin+L.san CE12' } },
];
const SIMULADOS = [
  { id: 'sim-comum', data: '2027-02-13', titulo: 'Bloco comum', concurso: 'comum', formato: 'misto', detalhe: '60 itens C/E e 30 questões A–E das matérias que caem nas duas provas', minutos: 210 },
  { id: 'sim-anpd-1', data: '2027-03-13', titulo: 'ANPD 1', concurso: 'anpd-2027', formato: 'CE', detalhe: 'ANATEL 2024, com ética e proteção de dados no lugar de inglês e Direito Constitucional; 5 horas com os dois textos', minutos: 220 },
  { id: 'sim-bacen-1', data: '2027-03-20', titulo: 'BACEN 1', concurso: 'bacen-2027', formato: 'AE', detalhe: '90 questões na proporção do edital, 5 horas', minutos: 300 },
  { id: 'sim-anpd-2', data: '2027-03-27', titulo: 'ANPD 2', concurso: 'anpd-2027', formato: 'CE', detalhe: '120 itens na proporção do edital, 5 horas com os dois textos', minutos: 220 },
  { id: 'sim-bacen-2', data: '2027-04-04', titulo: 'Ensaio geral BACEN', concurso: 'bacen-2027', formato: 'AE', detalhe: '90 questões na proporção do edital, das 8h às 13h; a discursiva é das 16h às 20h', minutos: 300 },
];
// Mini-simulados: nos sábados sem simulado grande, alternando as provas. Ficam abertos até a sexta seguinte e não tiram nada do dia.
const MINIS = [['2027-01-09', 'anpd', 30], ['2027-01-16', 'bacen', 20], ['2027-01-23', 'anpd', 30], ['2027-01-30', 'bacen', 20], ['2027-02-06', 'anpd', 30], ['2027-02-20', 'bacen', 20], ['2027-02-27', 'anpd', 30], ['2027-03-06', 'bacen', 20]]
  .map(([data, c, itens]) => ({ id: 'mini-' + data, data, concurso: c + '-2027', itens, minutos: Math.round(itens * (c === 'anpd' ? 1.9 : 3.3)) }));
const MARCOS = [
  { data: '2027-01-04', texto: 'abre a inscrição do BACEN, às 16h' }, { data: '2027-01-25', texto: 'último dia de inscrição da ANPD, até 18h' }, { data: '2027-02-04', texto: 'último dia de inscrição do BACEN, até 18h' },
  { data: '2027-02-05', texto: 'último dia para pagar o BACEN' }, { data: '2027-02-19', texto: 'último dia para pagar a ANPD' }, { data: '2027-04-02', texto: 'locais de prova da ANPD' }, { data: '2027-04-05', texto: 'locais de prova do BACEN' },
  { data: '2027-04-11', texto: 'prova do BACEN, objetiva às 8h e discursiva às 16h' }, { data: '2027-04-18', texto: 'prova da ANPD, à tarde' },
];

const ORDEM = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'], mais = (d, n) => new Date(Date.parse(d + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10), erros = [];
const topico = a => { const [d, t] = a.split('.'), x = T[d]?.[1][t]; if (!x || !tax.disciplinas.find(y => y.id === T[d][0])?.topicos.some(y => y.id === x)) erros.push('tópico ' + a); return `${T[d]?.[0]}/${x}`; };
const dias = {}, semanas = [], cobertos = new Set(), soma = {};
for (const s of PLANO) {
  const de = s.de || mais('2027-01-04', (s.n - 1) * 7), ate = s.ate || mais(de, 6), base = s.de ? mais(s.de, -ORDEM.indexOf('qua')) : de; let ce = 0, ae = 0;
  semanas.push({ n: s.n, de, ate, titulo: s.titulo, foco: s.foco });
  for (const [dia, txt] of Object.entries(s.dias)) {
    const data = mais(base, ORDEM.indexOf(dia)); if (data < de || data > ate) erros.push(`semana ${s.n}: ${dia} fora do intervalo`);
    dias[data] = txt.split(';').map((b, i) => {
      b = b.trim(); const id = `s${String(s.n).padStart(2, '0')}-${dia}-${i + 1}`;
      if (b[0] === '@') { const t = temas.find(x => x.id === b.slice(1)); if (!t) return erros.push('tema ' + b); if (t.dia !== data) erros.push(`${b}: tema diz ${t.dia}, plano diz ${data}`); return { id, tipo: 'discursiva', tema: t.id, titulo: 'Discursiva ' + (t.concurso.startsWith('anpd') ? 'ANPD' : 'BACEN'), detalhe: t.titulo, minutos: t.concurso.startsWith('anpd') ? 60 : 80 }; }
      if (b[0] === '#') { const x = SIMULADOS.find(y => y.id === b.slice(1)); if (x?.data !== data) erros.push(`${b}: data do simulado não bate`); return { id, tipo: 'simulado', simulado: x.id, titulo: 'Simulado: ' + x.titulo, detalhe: x.detalhe, minutos: x.minutos }; }
      const m = b.match(/^(\S+) (CE|AE)(\d+)(?: (.+))?$/); if (!m) return erros.push('bloco ' + b);
      const [, ts, formato, q, resto] = m, qtd = +q; formato === 'CE' ? ce += qtd : ae += qtd;
      if (ts === '?') return { id, tipo: 'questoes', adaptativo: resto + '-2027', topicos: [], formato, qtd, titulo: 'Seus pontos fracos', detalhe: `Tópicos em que você mais perde pontos no ${resto.toUpperCase()}` .replace('no ANPD', 'na ANPD') };
      const topicos = ts.split('+').map(topico); topicos.forEach(t => cobertos.add(t));
      return { id, tipo: 'questoes', topicos, formato, qtd, ...(resto ? { titulo: resto, detalhe: `${topicos.length} tópicos das duas provas`, fixo: true } : {}) };
    }).filter(Boolean);
  }
  soma[s.n] = [ce, ae];
}
for (const m of MINIS) { if (new Date(m.data + 'T12:00Z').getUTCDay() !== 6) erros.push(`${m.id}: não é sábado`); if (SIMULADOS.some(s => s.data === m.data)) erros.push(`${m.id}: já há simulado grande no dia`); }
const faltam = tax.disciplinas.flatMap(d => d.topicos.map(t => `${d.id}/${t.id}`)).filter(t => !cobertos.has(t));
if (faltam.length) erros.push('tópicos do edital sem nenhum dia: ' + faltam.join(', '));
for (const t of temas) if (!Object.values(dias).flat().some(b => b.tema === t.id)) erros.push('tema fora do plano: ' + t.id);
if (erros.length) { console.log(erros.map(e => 'ERRO  ' + e).join('\n')); process.exit(1); }
const total = Object.values(soma).reduce((s, [a, b]) => s + a + b, 0), cheias = Object.entries(soma).filter(([n]) => n >= 1 && n <= 11).map(([, [a, b]]) => a + b);
writeFileSync(join(RAIZ, 'conteudo/cronograma/bacen-anpd-2027.json'), JSON.stringify({ id: 'bacen-anpd-2027', inicio: '2026-12-30', inicio_reta: '2027-04-05', meta_semanal: Math.round(cheias.reduce((a, b) => a + b, 0) / cheias.length / 5) * 5, semanas, marcos: MARCOS, simulados: SIMULADOS, minis: MINIS, dias }));
console.log(`${Object.keys(dias).length} dias, ${Object.values(dias).flat().length} blocos, ${total} questões. Todos os ${cobertos.size} tópicos têm dia marcado.`);
console.log('por semana (C/E + A–E): ' + Object.entries(soma).map(([n, [a, b]]) => `S${n} ${a}+${b}`).join(' · '));
