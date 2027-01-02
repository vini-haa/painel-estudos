// Duas versões da mesma discursiva: o que foi escrito não some, o que foi apagado não volta. Uso: node --test testes/juntar.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { juntarTexto, juntarVersoes, melhorBase, mesmoConteudo, ondeFica, proximaVersao, sabeTudo } from '../js/regras/juntar.js';

const sorteio = semente => { let s = semente; return n => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n; };

test('tela parada no computador: o que o celular escreveu e o que se digita agora ficam os dois', () => {
  const base = 'A proteção de dados é um direito.', celular = base + ' O titular pode pedir acesso.', aqui = base + ' E a ANPD fiscaliza.';
  assert.equal(juntarTexto(aqui, celular, base), base + ' O titular pode pedir acesso. E a ANPD fiscaliza.');
});
test('voltou ao celular e digitou no meio da frase, antes de sincronizar', () => {
  const base = 'Texto até aqui'; assert.equal(juntarTexto(base + ' X', base + ' e mais isto.', base), base + ' e mais isto. X');
});
test('mudanças em frases diferentes valem todas, mesmo cruzadas', () => {
  const b = 'O prazo é de dez dias. A multa é de cinco por cento. O juiz decide em trinta dias.';
  assert.equal(juntarTexto(b.replace('cinco', 'dez'), b.replace('dez dias', 'quinze dias').replace('trinta', 'sessenta'), b), 'O prazo é de quinze dias. A multa é de dez por cento. O juiz decide em sessenta dias.');
  assert.equal(juntarTexto('Um recurso foi provido. Fim.', 'Início. Um recurso foi provido.', 'Um recurso foi provido.'), 'Início. Um recurso foi provido. Fim.');
});
test('na mesma frase: pontos diferentes valem os dois; o mesmo ponto fica nas duas formas', () => {
  const b = 'O controlador responde pelo dano causado ao titular.'; assert.equal(juntarTexto(b.replace('O controlador', 'A empresa'), b.replace('titular', 'cidadão'), b), 'A empresa responde pelo dano causado ao cidadão.');
  const r = juntarTexto(b.replace('dano', 'prejuízo'), b.replace('dano', 'abalo'), b); assert.match(r, /prejuízo/); assert.match(r, /abalo/);
});
test('o que um lado apagou não volta, quando se sabe qual era a versão em comum', () => {
  assert.equal(juntarTexto('Fica. Sai.', 'Fica.', 'Fica. Sai.'), 'Fica.'); assert.equal(juntarTexto('Fica. Sai. Entra.', 'Fica.', 'Fica. Sai.'), 'Fica. Entra.');
  assert.equal(juntarTexto('', 'Rascunho ruim. Mais uma.', 'Rascunho ruim.'), 'Mais uma.'); assert.equal(juntarTexto('A primeira. Um recurso foi provido.', 'A primeira. O recurso foi provido.', 'A primeira. Sai esta. O recurso foi provido.'), 'A primeira. Um recurso foi provido.');
});
test('sem versão em comum: cada frase inteira, uma vez', () => {
  assert.equal(juntarTexto('Início. Parágrafo do celular.', 'Início. Parágrafo do computador.'), 'Início. Parágrafo do computador. Parágrafo do celular.');
  assert.equal(juntarTexto('Início.\nParágrafo do celular.\nFim.', 'Início.\nParágrafo do computador.\nFim.'), 'Início.\nParágrafo do computador.\nParágrafo do celular.\nFim.');
  assert.equal(juntarTexto('Início. Mais.', 'Início.'), 'Início. Mais.'); assert.equal(juntarTexto('', 'Só lá.'), 'Só lá.'); assert.equal(juntarTexto('Só aqui.', null), 'Só aqui.'); assert.equal(juntarTexto('Frase continuada até o fim.', 'Frase continuada'), 'Frase continuada até o fim.');
});
test('duas frases que terminam igual não perdem o final', () => {
  const a = 'Primeiro, a LGPD protege dados pessoais. Depois, a ANPD fiscaliza o tratamento de dados pessoais.', b = 'A ANPD pode aplicar sanções. Também cuida do vazamento de dados pessoais.';
  for (const r of [juntarTexto(a, b), juntarTexto(b, a)]) for (const f of [...a.split(/(?<=\.) /), ...b.split(/(?<=\.) /)]) assert.ok(r.includes(f), r);
});
test('reabriu o app sem a versão em comum: o miolo do texto não se repete', () => {
  const miolo = Array.from({ length: 12 }, (_, i) => `O requisito ${i + 1} protege o titular.`).join(' '), r = juntarTexto('Abertura nova. ' + miolo, miolo + ' Fecho novo.'); for (let i = 1; i <= 12; i++) assert.equal(r.split(`requisito ${i} `).length, 2, r); assert.ok(r.startsWith('Abertura nova.') && r.endsWith('Fecho novo.'));
});
test('6.000 pares sorteados: o que cada lado escreveu está lá inteiro, uma vez, e o que se apagou não volta', () => {
  const dado = sorteio(7); let n = 0; const frase = () => `f${++n} ${'abcdefgh'[dado(8)]}${dado(99)} de dados pessoais.`;
  for (let k = 0; k < 3000; k++) {
    const sep = dado(2) ? ' ' : '\n', base = Array.from({ length: dado(6) }, frase), lado = () => { const l = [...base], novas = [], fora = []; for (let m = 1 + dado(2); m--;) { const f = frase(); novas.push(f); l.splice(dado(l.length + 1), 0, f); } if (base.length > 2 && !dado(3)) { const i = l.indexOf(base[dado(base.length)]); if (i >= 0) fora.push(...l.splice(i, 1)); } return { t: l.join(sep), novas, fora }; }, a = lado(), b = lado();
    for (const c of [base.join(sep), null]) { const r = juntarTexto(a.t, b.t, c), v = f => r.split(f).length - 1; for (const f of [...a.novas, ...b.novas]) assert.equal(v(f), 1, JSON.stringify([c, a.t, b.t, r])); if (c !== null) for (const f of [...a.fora, ...b.fora]) assert.equal(v(f), 0, JSON.stringify([c, a.t, b.t, r])); for (const f of base) assert.ok(v(f) <= 1); }
  }
});
test('"art. 5º" não parte a frase em duas', () => {
  assert.equal(juntarTexto('Vale o art. 7º da lei.', 'Vale o art. 11 da lei.'), 'Vale o art. 11 da lei.\nVale o art. 7º da lei.');
});
test('um acrescentou antes da frase que o outro corrigiu, e um trocou a frase que o outro corrigiu', () => {
  const b = 'O prazo é de dez dias. O juiz decide sobre dados pessoais.';
  assert.equal(juntarTexto('Início. ' + b, b.replace('dez', 'quinze'), b), 'Início. O prazo é de quinze dias. O juiz decide sobre dados pessoais.');
  assert.equal(juntarTexto('O prazo é de dez dias. A ANPD pune o vazamento de dados pessoais.', b.replace('pessoais.', 'pessoais sensíveis.'), b), 'O prazo é de dez dias. A ANPD pune o vazamento de dados pessoais. O juiz decide sobre dados pessoais sensíveis.');
  // um corrigiu as duas últimas frases e escreveu outra; o outro continuou a última: nada se repete, e o que se digita agora fica no fim
  const c = 'A multa é de cinco por cento. O titular pode pedir'; assert.equal(juntarTexto('A multa é de cinco por cento. O titular pode pedir a correção dos dados', 'A multa é de dez por cento. O titular pode pedir acesso. A ANPD fiscaliza.', c), 'A multa é de dez por cento. O titular pode pedir acesso. A ANPD fiscaliza. a correção dos dados');
});
test('20.000 pares com correções, acréscimos e frases apagadas dos dois lados: nada digitado some, nada se repete', () => {
  const dado = sorteio(41); let n = 0; const nova = () => 'w' + (++n), frase = () => `A ${nova()} ${nova()} ${nova()} ${nova()} ${nova()} ${nova()} ${nova()} ${nova()}.`;
  for (let k = 0; k < 20000; k++) {
    const sep = dado(2) ? ' ' : '\n', base = Array.from({ length: 1 + dado(5) }, frase);
    const lado = () => { const l = base.map(f => ({ f, de: f })), pos = [], inteiras = [], mexeu = new Set(), fora = new Set();
      for (let m = 1 + dado(3); m--;) { const op = dado(4), i = dado(l.length || 1), x = l[i];
        if (op === 0 || !x) { const f = frase(); inteiras.push(f); l.splice(dado(l.length + 1), 0, { f }); }
        else if (op === 1 && x.de && !mexeu.has(x.de)) { const p = x.f.split(' '), w = nova(); pos.push(w); p[1 + dado(7)] = w; x.f = p.join(' '); mexeu.add(x.de); }
        else if (op === 2 && x.de && !mexeu.has(x.de)) { const w = nova(); pos.push(w); x.f = x.f.replace('.', ` ${w}.`); mexeu.add(x.de); }
        else if (op === 3 && x.de && !mexeu.has(x.de) && l.length > 1) { l.splice(i, 1); fora.add(x.de); mexeu.add(x.de); } }
      return { t: l.map(x => x.f).join(sep), pos, inteiras, mexeu, fora }; }, a = lado(), b = lado(), r = juntarTexto(a.t, b.t, base.join(sep)), onde = JSON.stringify([base.join(sep), a.t, b.t, r]), vezes = w => r.split(new RegExp(`\\b${w}\\b`)).length - 1;
    for (const w of [...a.pos, ...b.pos]) assert.equal(vezes(w), 1, w + onde);
    for (const f of [...a.inteiras, ...b.inteiras]) assert.equal(r.split(f).length, 2, onde);
    for (const f of base) { const um = a.mexeu.has(f), dois = b.mexeu.has(f); if (!um && !dois) assert.equal(r.split(f).length, 2, onde); if ((a.fora.has(f) && !dois) || (b.fora.has(f) && !um) || (a.fora.has(f) && b.fora.has(f))) assert.equal(vezes(f.split(' ')[1]), 0, onde); }
  }
});
test('os dois mudaram a mesma frase longa em vários pontos: cada palavra entra no seu lugar, uma vez', () => {
  const b = 'a proteção de dados depende de base legal e de transparência com o titular';
  assert.equal(juntarTexto('hoje a proteção de dados depende de base legal e de transparência com o titular e com a ANPD', 'a proteção forte de dados depende de base legal clara e de transparência com o titular sempre', b), 'hoje a proteção forte de dados depende de base legal clara e de transparência com o titular sempre e com a ANPD');
});
test('os dois acrescentaram no mesmo ponto: palavra igual não some, e trecho longo igual no começo entra uma vez', () => {
  const b = 'a multa vale'; assert.equal(juntarTexto(b + ' e o titular pede', b + ' e a ANPD fiscaliza', b), 'a multa vale e a ANPD fiscaliza e o titular pede');
  const longo = ' para quem trata dados sem base'; assert.equal(juntarTexto(b + longo + ' e de modo justo', b + longo + ' sempre de forma clara', b), b + longo + ' sempre de forma clara e de modo justo');
  const c = 'o titular pede acesso e a lei garante o direito dele'; assert.equal(juntarTexto('agora o titular pede acesso e a lei garante sem custo e de graça o direito dele', 'o titular pede acesso e a lei garante em dias e de pronto o direito dele todo', c), 'agora o titular pede acesso e a lei garante sem custo e de graça em dias e de pronto o direito dele todo');
});
test('a palavra que um deixou pela metade: um a completa, o outro acrescenta depois dela, e a frase não se repete', () => {
  const b = 'o controlador responde pelo tratam'; assert.equal(juntarTexto(b + 'ento irregular', b + ' e pela guarda', b), b + 'ento irregular e pela guarda'); assert.equal(juntarTexto(b + ' e pela guarda', b + 'ento irregular', b), b + 'ento irregular e pela guarda');
  const c = 'O controlador responde pelo dano causado.'; assert.equal(juntarTexto(c.replace('dano', 'prejuízo'), c.replace('dano', 'abalo'), c), 'O controlador responde pelo abalo causado.\nO controlador responde pelo prejuízo causado.');
});
test('palavra incompleta: é de quem a continua, e a frase do outro aparelho não se repete', () => {
  const b = 'Base. Trech', la = 'Base. Trecho do celular. Trech'; assert.equal(juntarTexto(la + 'o meu. Mais um.', la, b), la + 'o meu. Mais um.'); assert.equal(juntarTexto(la + ' e mais. Outro.', la, b), la + ' e mais. Outro.');
});
test('o cursor vai com a letra: 20.000 textos em que o outro aparelho escreve no meio da digitação', () => {
  const dado = sorteio(77), frase = k => `${'AOEU'[dado(4)]} ${k}${dado(30)} ${k}${dado(9)} de dados.`; let soubePouco = 0;
  for (let k = 0; k < 20000; k++) {
    const base = Array.from({ length: 1 + dado(6) }, () => frase('b')), l = [...base]; for (let m = 1 + dado(2); m--;) l.splice(dado(l.length + 1), 0, frase('x')); const outro = l.join(' '), antes = base.slice(0, 1 + dado(base.length)).join(' '), resto = base.join(' ').slice(antes.length), dig = ' ' + 'AOEU'[dado(4)] + (dado(2) ? ' w' + k : '').slice(0, dado(7));
    const meu = antes + dig + resto, c = (antes + dig).length, junto = juntarTexto(meu, outro, base.join(' ')), p = ondeFica(meu, c, outro, base.join(' '), junto); if (p < 0) { soubePouco++; continue; }
    assert.ok(junto.slice(0, p).endsWith(dig.trimStart()), JSON.stringify([base.join(' '), outro, meu, c, junto, p]));
  }
  assert.ok(soubePouco < 400, soubePouco + ' sem resposta');
});
test('o mesmo número corrigido nos dois não vira um terceiro, e a linha não se parte', () => {
  const b = 'O prazo é de 30 dias.', r = juntarTexto(b.replace('30', '35'), b.replace('30', '20'), b); assert.ok(r.includes('20 dias') && r.includes('35 dias') && !r.includes('25 dias'), r);
  assert.equal(juntarTexto('O titular pode pedir acesso sempre\nOutro tópico', 'O cidadão pode solicitar acesso\nOutro tópico', 'O titular pode pedir acesso\nOutro tópico'), 'O cidadão pode solicitar acesso sempre\nOutro tópico');
});
test('frase nova começada na frente de outra: a correção do outro lado vale, e a apagada não volta', () => {
  const b = 'Uma. O prazo vale para todos? Outra.'; assert.equal(juntarTexto('Uma. O controlador O prazo vale para todos? Outra.', 'Uma. O dever vale para todos? Outra.', b), 'Uma. O controlador O dever vale para todos? Outra.');
  assert.equal(juntarTexto('Uma. O controlador O prazo vale para todos? Outra.', 'Uma. Outra.', b), 'Uma. O controlador Outra.'); assert.equal(juntarTexto('Uma. Outra.', 'Uma. Frase nova no mO prazo vale para todos? Outra.', b), 'Uma. Frase nova no m Outra.');
  assert.equal(juntarTexto('Uma. O prazo legal vale para todos? Outra.', 'Uma. Outra.', b), 'Uma. O prazo legal vale para todos? Outra.', 'quem corrigiu a frase não perde a correção');
});
test('texto corrido, sem ponto, com emoji e \\r\\n: nenhuma palavra some', () => {
  const dado = sorteio(23), pal = () => ['dado', 'não', 'é', '😀', 'ação', 'x' + dado(99), 'LGPD'][dado(7)];
  for (let k = 0; k < 3000; k++) { const t = n => Array.from({ length: n }, pal).join(dado(5) ? ' ' : '\r\n'), base = t(dado(8)), poe = () => { const p = dado(2) ? base.length : 0; return [base.slice(0, p), t(1 + dado(4)), base.slice(p)].filter(Boolean).join(' '); }, a = poe(), b = poe(); for (const c of [base, null]) { const r = juntarTexto(a, b, c), tem = new Set(r.split(/\s+/)); assert.deepEqual([...a.split(/\s+/), ...b.split(/\s+/)].filter(w => w && !tem.has(w)), [], JSON.stringify([c, a, b, r])); } }
});
test('texto longo não trava a tela', () => { const corrido = Array.from({ length: 500 }, (_, i) => 'palavra' + i).join(' '), z = Date.now(); juntarTexto('x ' + corrido + ' y', 'z ' + corrido.replace('palavra300 ', '') + ' w', corrido); assert.ok(Date.now() - z < 400, Date.now() - z + ' ms, texto corrido'); const t = Array.from({ length: 900 }, (_, i) => `Frase número ${i} do texto.`).join(' '), i = Date.now(); juntarTexto('Novo. ' + t, t + ' Fim.', t); juntarTexto('Novo. ' + t, t + ' Fim.'); assert.ok(Date.now() - i < 400, Date.now() - i + ' ms'); });

test('uma versão só toma o lugar da outra se conhece tudo o que cada tela gravou nela', () => {
  const r = (v, x = {}) => ({ checklist: { _v: v }, ...x });
  assert.ok(sabeTudo(r({ pc: 3, cel: 1 }), r({ pc: 3 }))); assert.ok(!sabeTudo(r({ pc: 2, cel: 1 }), r({ pc: 3 }))); assert.ok(!sabeTudo(r({ pc: 9 }), r({ cel: 1 }))); assert.ok(sabeTudo({}, {}), 'registro antigo, sem contagem: vale o mais novo, como sempre');
  assert.deepEqual(proximaVersao(r({ cel: 4, pc: 2 }), 'pc', 8), { cel: 4, pc: 8 }); assert.deepEqual(proximaVersao({ checklist: {} }, 'pc', 1), { pc: 1 });
  const velha = r({ pc: 1 }), boa = r({ pc: 1, cel: 3 }), so = r({ pc: 9 }); assert.equal(melhorBase(r({ pc: 2, cel: 3 }), r({ pc: 1, cel: 4 }), [boa, velha, so]), boa, 'a que sabe mais, em qualquer ordem da lista'); assert.equal(melhorBase(r({ pc: 2 }), r({ cel: 1 }), [boa]), null);
});
test('as duas telas juntam e chegam ao mesmo resultado, que não precisa ser gravado outra vez', () => {
  const dado = sorteio(11), frase = k => ` ${k}${dado(999)} ${k}${dado(999)}.`;
  for (let k = 0; k < 800; k++) {
    const base = { texto: Array.from({ length: dado(4) }, () => frase('b')).join('').trim(), checklist: { _v: { a: 1, b: 1 } }, atualizado_em: '2027-01-02T10:00:00.000Z' }, quando = n => `2027-01-02T10:00:0${n}.000Z`;
    const a = { ...base, texto: base.texto + frase('x'), checklist: { _v: { a: 2, b: 1 } }, atualizado_em: quando(dado(3)) }, b = { ...base, texto: base.texto + frase('y'), checklist: { _v: { b: 2, a: 1 } }, atualizado_em: quando(dado(3)) };
    for (const c of [base, null]) { const um = juntarVersoes(a, b, c), dois = juntarVersoes(b, a, c); assert.ok(mesmoConteudo(um, dois), JSON.stringify([um.texto, dois.texto])); assert.deepEqual(um.checklist._v, { a: 2, b: 2 }); }
  }
  assert.ok(mesmoConteudo({ texto: 'x', encerrada_em: '2027-01-02T10:00:00Z', nota_conteudo: 14, checklist: { 0: 1, _guia: { a: 1, b: 2 }, _v: { q: 1 } } }, { texto: 'x', encerrada_em: '2027-01-02T07:00:00-03:00', nota_conteudo: '14.00', checklist: { _v: {}, _guia: { b: 2, a: 1 }, 0: 1 } }), 'o servidor devolve chaves em outra ordem, número como texto e hora com outro fuso');
});
test('terminado e com nota num aparelho: a frase digitada no outro entra, e a avaliação continua', () => {
  const base = { texto: 'Texto.', encerrada_em: null, nota_conteudo: null, atualizado_em: '2027-01-03T09:00:00Z', checklist: { _v: { pc: 1, cel: 1 } } };
  const fim = { ...base, encerrada_em: '2027-01-03T10:00:00Z', nota_conteudo: 14, linhas: 9, atualizado_em: '2027-01-03T10:00:00Z', checklist: { 0: 1, _v: { pc: 4, cel: 1 } } }, cel = { ...base, texto: 'Texto. Mais uma.', atualizado_em: '2027-01-03T10:05:00Z', checklist: { _v: { pc: 1, cel: 2 } } };
  for (const b of [base, null]) for (const r of [juntarVersoes(cel, fim, b), juntarVersoes(fim, cel, b)]) { assert.equal(r.encerrada_em, fim.encerrada_em); assert.equal(r.nota_conteudo, 14); assert.equal(r.texto, 'Texto. Mais uma.'); assert.equal(r.checklist[0], 1); assert.deepEqual(r.checklist._v, { pc: 4, cel: 2 }); }
});
test('treino guiado: roteiro e parágrafo se somam, e vale a etapa de quem gravou por último', () => {
  const g = (quando, etapa, roteiro, paragrafo, x = {}) => ({ texto: null, atualizado_em: `2027-01-02T${quando}:00Z`, checklist: { _guia: { etapa, roteiro, paragrafo, cobre: [], item: 0, ...x } } });
  const r = juntarVersoes(g('11:00', 2, 'Tese\nDo celular', '', { cobre: [1] }), g('10:00', 1, 'Tese\nDo computador', 'Parágrafo.'));
  assert.equal(r.checklist._guia.roteiro, 'Tese\nDo computador\nDo celular'); assert.equal(r.checklist._guia.paragrafo, 'Parágrafo.'); assert.deepEqual(r.checklist._guia.cobre, [1]); assert.equal(r.checklist._guia.etapa, 2); assert.equal(r.texto, null);
  for (const r of [juntarVersoes(g('11:00', 1, 'Tese', ''), g('10:00', 3, 'Tese', 'Par.')), juntarVersoes(g('10:00', 3, 'Tese', 'Par.'), g('11:00', 1, 'Tese', ''))]) assert.equal(r.checklist._guia.etapa, 3, 'a tela parada no roteiro não leva de volta quem já avançou');
});
