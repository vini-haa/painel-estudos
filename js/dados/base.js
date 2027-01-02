// Banco do aparelho (IndexedDB). Sem import/export de propósito: o service worker também carrega este arquivo.
(() => {
  const NOME = 'painel-estudos', VERSAO = 1;
  const TABELAS = ['sessoes', 'tentativas', 'erros', 'revisoes', 'discursivas', 'ajustes'];
  let conexao = null;

  function abrir() {
    return conexao ||= new Promise((ok, ko) => {
      const r = indexedDB.open(NOME, VERSAO);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const t of TABELAS) d.createObjectStore(t, { keyPath: 'id' });
        d.createObjectStore('fila', { keyPath: 'chave' });       // o que falta enviar: { chave, tabela, id, n }
        d.createObjectStore('meta');                             // login, cursores, preferências deste aparelho
        d.createObjectStore('banco', { keyPath: 'caminho' });    // questões baixadas
        d.createObjectStore('arquivos', { keyPath: 'id' });      // PDFs
      };
      r.onsuccess = () => {
        r.result.onversionchange = () => { r.result.close(); conexao = null; };
        r.result.onclose = () => { conexao = null; };   // o sistema derrubou a conexão (acontece no iPhone, com o app em segundo plano): a próxima leitura abre outra
        ok(r.result);
      };
      r.onerror = () => { conexao = null; ko(r.error); };
    });
  }

  const pronto = req => new Promise((ok, ko) => { req.onsuccess = () => ok(req.result); req.onerror = () => ko(req.error); });

  async function transacao(lojas, modo, fn) {
    let tx; try { tx = (await abrir()).transaction(lojas, modo); } catch { conexao = null; tx = (await abrir()).transaction(lojas, modo); }   // conexão caída sem aviso: abre de novo, uma vez
    return new Promise((ok, ko) => {
      let saida;
      tx.oncomplete = () => ok(saida);
      tx.onerror = () => ko(tx.error);
      tx.onabort = () => ko(tx.error || new Error('gravação cancelada'));
      Promise.resolve(fn(nome => tx.objectStore(nome))).then(v => { saida = v; }, e => { try { tx.abort(); } catch { /* já terminou */ } ko(e); });
    });
  }

  const ler = (loja, chave) => transacao([loja], 'readonly', s => pronto(s(loja).get(chave)));
  const todos = loja => transacao([loja], 'readonly', s => pronto(s(loja).getAll()));
  const gravar = (loja, valor, chave) => transacao([loja], 'readwrite', s => { chave === undefined ? s(loja).put(valor) : s(loja).put(valor, chave); });
  const apagar = (loja, chave) => transacao([loja], 'readwrite', s => { s(loja).delete(chave); });
  const limpar = loja => transacao([loja], 'readwrite', s => { s(loja).clear(); });

  let conta = 0;
  const entrada = (tabela, id) => ({ chave: tabela + ':' + id, tabela, id, n: Date.now() + '-' + (++conta) });

  /** Grava as linhas e as põe na fila de envio na mesma transação: ou as duas coisas, ou nenhuma. */
  function salvar(pares) {
    const lojas = [...new Set(pares.map(p => p[0])), 'fila'];
    return transacao(lojas, 'readwrite', s => {
      for (const [tabela, linha] of pares) { s(tabela).put(linha); s('fila').put(entrada(tabela, linha.id)); }
    });
  }

  self.Base = { TABELAS, abrir, pronto, transacao, ler, todos, gravar, apagar, limpar, salvar, entrada };
})();
