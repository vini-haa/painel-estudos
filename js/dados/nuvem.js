// Conversa com o Supabase por fetch: login, fila de envio, novidades e arquivos privados.
// Sem import/export de propósito: o service worker também carrega este arquivo.
(() => {
  const B = self.Base;
  const SO_ENTRA = new Set(['tentativas', 'revisoes']);     // tabelas em que nada muda depois de gravado
  const ORDEM = ['ajustes', 'sessoes', 'tentativas', 'erros', 'revisoes', 'discursivas'];
  // só estas colunas sobem: um campo a mais no aparelho não pode derrubar o envio
  const COLUNAS = {
    sessoes: ['id', 'tipo', 'concurso', 'formato', 'bloco_id', 'questoes', 'iniciada_em', 'encerrada_em', 'atualizado_em'],
    tentativas: ['id', 'sessao_id', 'questao_id', 'concurso', 'formato', 'resposta', 'correta', 'chute', 'tempo_seg', 'respondida_em'],
    erros: ['id', 'questao_id', 'disciplina', 'topico', 'motivo', 'anotacao', 'regra', 'criado_em', 'excluido', 'atualizado_em'],
    revisoes: ['id', 'erro_id', 'tentativa_id', 'acertou', 'feita_em'],
    discursivas: ['id', 'tema_id', 'concurso', 'tipo', 'meio', 'texto', 'linhas', 'limite_linhas', 'tempo_seg', 'nota_conteudo', 'erros_lingua', 'checklist', 'iniciada_em', 'encerrada_em', 'excluido', 'atualizado_em'],
    ajustes: ['id', 'dados', 'atualizado_em'],
  };
  const LOTE = 200, PAGINA = 500, FOLGA_MS = 120000;

  class SemRede extends Error {}
  class SemLogin extends Error {}

  const config = () => B.ler('meta', 'config');
  const sessao = () => B.ler('meta', 'sessao');

  async function pedir(caminho, { metodo = 'GET', corpo, cabecalhos = {}, token, tipo = 'json' } = {}) {
    const c = await config();
    if (!c?.url || !c?.chave) throw new SemLogin('nuvem não configurada');
    const h = { apikey: c.chave, ...cabecalhos };
    if (token) h.Authorization = 'Bearer ' + token;
    if (corpo !== undefined && !(corpo instanceof Blob)) { h['Content-Type'] = 'application/json'; corpo = JSON.stringify(corpo); }
    let r;
    try { r = await fetch(c.url.replace(/\/+$/, '') + caminho, { method: metodo, headers: h, body: corpo, cache: 'no-store' }); }
    catch { throw new SemRede('Sem conexão com a nuvem. Confira a internet e tente de novo.'); }
    if (!r.ok) {
      let j = {}; try { j = await r.json(); } catch { /* resposta sem JSON */ }
      const e = new Error(j.error_description || j.msg || j.message || j.error || 'erro ' + r.status);
      e.status = +j.statusCode || r.status;   // a parte de arquivos responde 400 a tudo e põe o código certo no corpo
      throw e;
    }
    if (tipo === 'nada' || r.status === 204) return null;
    return tipo === 'blob' ? r.blob() : r.json();
  }

  const guardarSessao = d => B.gravar('meta', { token: d.access_token, renovar: d.refresh_token, vence: Date.now() + d.expires_in * 1000, uid: d.user.id, email: d.user.email }, 'sessao');

  async function entrar(email, senha) {
    const d = await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', corpo: { email, password: senha } });
    const antes = await B.ler('meta', 'dono');
    if (antes && antes !== d.user.id) throw new Error('Este aparelho tem dados de outra conta. Exporte o backup e limpe os dados antes de trocar.');
    await B.gravar('meta', d.user.id, 'dono');
    await guardarSessao(d);
  }

  async function sair() {
    const s = await sessao();
    if (s) await pedir('/auth/v1/logout?scope=local', { metodo: 'POST', token: s.token, tipo: 'nada' }).catch(() => {});
    await B.apagar('meta', 'sessao');
  }

  const comTrava = fn => self.navigator?.locks ? navigator.locks.request('painel-login', fn) : fn();

  /** Token válido. Só um pedido de renovação por vez, mesmo com duas abas e o service worker abertos. */
  async function token(forcar = false) {
    const s = await sessao();
    if (!s) throw new SemLogin('sem login');
    if (!forcar && s.vence - Date.now() > 60000) return s.token;
    return comTrava(async () => {
      const atual = await sessao();
      if (!atual) throw new SemLogin('sem login');
      if (atual.token !== s.token && atual.vence - Date.now() > 60000) return atual.token;
      try {
        const d = await pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', corpo: { refresh_token: atual.renovar } });
        await guardarSessao(d);
        return d.access_token;
      } catch (e) {
        if (e.status >= 400 && e.status < 500 && e.status !== 429) { await B.apagar('meta', 'sessao'); throw new SemLogin('login vencido'); }
        throw e;
      }
    });
  }

  async function autenticado(caminho, opcoes = {}) {
    try { return await pedir(caminho, { ...opcoes, token: await token() }); }
    catch (e) { if (e.status === 401 || (e.status === 403 && caminho.startsWith('/storage/'))) return pedir(caminho, { ...opcoes, token: await token(true) }); throw e; }
  }

  const enviar = (tabela, linhas) => autenticado(`/rest/v1/${tabela}?on_conflict=user_id,id`, {
    metodo: 'POST', tipo: 'nada', corpo: linhas.map(l => Object.fromEntries(COLUNAS[tabela].map(c => [c, l[c] ?? (c === 'excluido' || c === 'chute' ? false : c === 'checklist' || c === 'dados' ? {} : null)]))),
    cabecalhos: { Prefer: `resolution=${SO_ENTRA.has(tabela) ? 'ignore' : 'merge'}-duplicates,return=minimal` },
  });

  /** Subiu: sai da fila só o que não mudou enquanto o envio acontecia. A discursiva que subiu passa a ser a versão em comum com a nuvem. pares = [[item da fila, linha], ...] */
  const baixarDaFila = pares => B.transacao(['fila', 'meta'], 'readwrite', async s => {
    for (const [i, linha] of pares) {
      if (linha && i.tabela === 'discursivas') s('meta').put(linha, 'comum:' + i.id);
      const agora = await B.pronto(s('fila').get(i.chave)); if (agora && agora.n === i.n) s('fila').delete(i.chave);
    }
  });

  /** Grava neste aparelho o que veio da nuvem. Devolve as linhas que mudaram alguma coisa aqui. */
  const guardarLinhas = (tabela, linhas) => B.transacao([tabela, 'fila', 'meta'], 'readwrite', async s => {
    const aplicadas = [];
    for (const { user_id, recebido_em, ...linha } of linhas) {
      const local = await B.pronto(s(tabela).get(linha.id));
      if (local && SO_ENTRA.has(tabela)) continue;
      if (tabela === 'discursivas') {
        // entre a daqui e a que chegou, decide o estado.js, nesta mesma gravação: fechar o app no meio não deixa só uma das duas.
        // comum: a versão que a nuvem tinha e este aparelho já conhecia. É dela que parte a próxima junção, mesmo depois de fechar o app
        const chave = 'comum:' + linha.id, r = local ? self.Nuvem.decidir(local, linha, await B.pronto(s('meta').get(chave))) : { linha };
        s('meta').put(linha, chave); if (!r) continue;
        s(tabela).put(r.linha); if (r.sobe) s('fila').put(B.entrada(tabela, linha.id)); aplicadas.push({ ...r.linha, junta: !!r.sobe }); continue;
      }
      if (local && new Date(local.atualizado_em) >= new Date(linha.atualizado_em)) continue;   // a daqui é igual ou mais nova
      s(tabela).put(linha); aplicadas.push(linha);
    }
    return aplicadas;
  });

  /**
   * Discursiva só sobe por cima da versão que este aparelho já viu. Se a nuvem tem outra, o app a busca e junta antes, e o que sobe já leva o que os dois escreveram.
   * Sem entregar (no service worker, que não sabe juntar), ela fica na fila até o app abrir. Devolve os itens que podem subir.
   */
  async function conferir(todos, naFila, entregar) {
    const itens = todos.filter(i => /^[0-9a-f-]{36}$/i.test(i.id)); if (!itens.length) return todos;   // id estragado (backup editado) faria o servidor recusar a pergunta inteira: segue para o envio, que recusa só ele
    const hora = r => Date.parse(r.atualizado_em), pedido = (campos, l) => autenticado(`/rest/v1/discursivas?select=${campos}&id=in.(${l.map(i => i.id).join(',')})`);
    const la = new Map((await pedido('id,atualizado_em', itens)).map(r => [r.id, hora(r)])), vistas = await B.transacao(['meta'], 'readonly', s => Promise.all(itens.map(i => B.pronto(s('meta').get('comum:' + i.id)))));
    const outras = itens.filter((i, k) => la.has(i.id) && la.get(i.id) !== (vistas[k] && hora(vistas[k]))); if (!outras.length) return todos;
    if (!entregar) return todos.filter(i => !outras.includes(i));
    const novas = await guardarLinhas('discursivas', await pedido('*', outras)); if (novas.length) await entregar({ discursivas: novas });
    return (await naFila()).filter(i => i.tabela === 'discursivas');   // a que foi juntada ganhou outra entrada na fila
  }

  /**
   * tudo: inclui o que o servidor recusou antes. Um erro passageiro não pode deixar uma resposta presa no aparelho para sempre.
   * entregar: recebe a discursiva que mudou na nuvem, já juntada com a daqui.
   */
  async function enviarFila(tudo = false, entregar = null) {
    const naFila = async () => (await B.todos('fila')).filter(i => tudo || !i.recusado), fila = await naFila();
    let enviadas = 0;   // quantas linhas subiram: é por aqui que o service worker sabe se há o que avisar
    for (const tabela of ORDEM) {
      let itens = fila.filter(i => i.tabela === tabela);
      if (tabela === 'discursivas' && itens.length) itens = await conferir(itens, naFila, entregar);
      for (let k = 0; k < itens.length; k += LOTE) {
        const parte = itens.slice(k, k + LOTE);
        const linhas = await B.transacao([tabela], 'readonly', s => Promise.all(parte.map(i => B.pronto(s(tabela).get(i.id)))));
        const pares = parte.map((i, n) => [i, linhas[n]]), validas = pares.filter(p => p[1]);
        try {
          if (validas.length) await enviar(tabela, validas.map(p => p[1]));
          await baixarDaFila(pares); enviadas += validas.length;
        } catch (e) {
          if (!(e.status >= 400 && e.status < 500) || [401, 403, 408, 429].includes(e.status)) throw e;
          // uma linha ruim não pode travar as outras: tenta uma a uma e marca a recusada
          for (const [i, linha] of validas) {
            try { await enviar(tabela, [linha]); await baixarDaFila([[i, linha]]); enviadas++; }
            catch (x) { if (!(x.status >= 400 && x.status < 500)) throw x; await B.gravar('fila', { ...i, recusado: x.message }); }
          }
        }
      }
    }
    return enviadas;
  }

  /** entregar: recebe o que chegou ({ tabela: linhas }), página a página. Se a rede cair no meio, o que já entrou no aparelho também está na tela. */
  async function buscarNovidades(entregar) {
    for (const tabela of ORDEM) {
      const cursor = await B.ler('meta', 'cursor:' + tabela);
      const desde = cursor ? new Date(new Date(cursor).getTime() - FOLGA_MS).toISOString() : '1970-01-01T00:00:00Z';
      let ultimo = cursor, pos = 0, pagina;
      do {
        pagina = await autenticado(`/rest/v1/${tabela}?select=*&recebido_em=gt.${encodeURIComponent(desde)}&order=recebido_em.asc,id.asc&limit=${PAGINA}&offset=${pos}`);
        pos += pagina.length;
        const novas = await guardarLinhas(tabela, pagina); if (novas.length) await entregar({ [tabela]: novas });
        if (pagina.length) ultimo = pagina.at(-1).recebido_em;
      } while (pagina.length === PAGINA);
      if (ultimo && ultimo !== cursor) await B.gravar('meta', ultimo, 'cursor:' + tabela);
    }
  }

  // ---------- arquivos privados: <uid>/banco/... e <uid>/pdf/... ----------
  const dono = async () => { const s = await sessao(); if (!s) throw new SemLogin('sem login'); return s.uid; };
  const endereco = async c => `/storage/v1/object/acervo/${await dono()}/${c.split('/').map(encodeURIComponent).join('/')}`;
  const baixarArquivo = async (c, tipo = 'blob', semCache = false) => autenticado(await endereco(c) + (semCache ? '?cacheNonce=' + Date.now() : ''), { tipo });
  const enviarArquivo = async (c, blob) => autenticado(await endereco(c), { metodo: 'POST', corpo: blob, tipo: 'nada', cabecalhos: { 'x-upsert': 'true', 'Content-Type': blob.type || 'application/octet-stream' } });
  const apagarArquivo = async c => autenticado(await endereco(c), { metodo: 'DELETE', tipo: 'nada' });
  const listarArquivos = async pasta => autenticado('/storage/v1/object/list/acervo', { metodo: 'POST', corpo: { prefix: `${await dono()}/${pasta}`, limit: 200, offset: 0 } });

  self.Nuvem = { SemRede, SemLogin, config, sessao, entrar, sair, enviarFila, buscarNovidades, baixarArquivo, enviarArquivo, apagarArquivo, listarArquivos };
})();
