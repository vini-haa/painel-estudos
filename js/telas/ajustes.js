import { h, aviso, baixar, plural, icone, confirmou } from '../ui.js';
import { E, avisar, ajustes, salvarAjustes, configurarNuvem, entrar, sair as sairDaConta, sincronizar, backup, restaurar, apagarTudo, HORAS_PADRAO } from '../estado.js';
import { Q, importarLote, atualizarQuestoes, enviarQuestoes, enviarSeMudou } from '../dados/conteudo.js';
import { NOMES_DIA, diaDe } from '../regras/datas.js';

export const titulo = 'Ajustes';
let instalar = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (location.hash.startsWith('#/ajustes')) render(document.getElementById('tela')); });

const horasPorSemana = l => l.reduce((s, x) => s + x, 0).toLocaleString('pt-BR') + ' h por semana';
const quando = iso => iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'nunca';

export function render(el) {
  const a = ajustes(), n = E.nuvem, tema = localStorage.getItem('tema') || 'auto', conf = JSON.parse(sessionStorage.getItem('conf') || 'null');
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  el.innerHTML = h`<div class="cab"><h1 class="repete">Ajustes</h1></div>
    <section class="folha"><h2>Conta e sincronização</h2>
      ${n.email ? h`<p>Entrou como <strong>${n.email}</strong>.</p><p class="fraco menor">${n.estado === 'offline' ? 'Sem internet agora.' : n.estado === 'erro' ? `Problema no envio: ${n.erro}` : `Última sincronização: ${quando(n.quando)}.`} ${E.pendentes ? `${plural(E.pendentes, 'registro', 'registros')} para enviar.` : 'Nada pendente.'}${E.recusados ? ` ${plural(E.recusados, 'registro foi recusado', 'registros foram recusados')} pelo servidor.` : ''}</p>
          <div class="linha solta"><button type="button" class="bt" data-acao="sincronizar">Sincronizar agora</button><button type="button" class="bt" data-acao="sair">Sair</button></div>`
        : h`<p class="fraco menor">${n.erro || (n.configurada ? 'Entre com o e-mail e a senha que você criou no Supabase. O que já foi feito aqui sobe junto.' : 'Sem conta, tudo funciona e fica guardado só neste aparelho. Para juntar celular e computador, conecte o seu projeto do Supabase.')}</p>
          ${!n.configurada || conf ? h`<form data-envia="nuvem" class="pilha"><label class="campo">Project URL<input name="url" type="url" required placeholder="https://xxxx.supabase.co" autocomplete="off"></label><label class="campo">Publishable key<input name="chave" required placeholder="sb_publishable_…" autocomplete="off"></label><div class="linha solta"><button class="bt cheio">Conectar</button>${n.configurada && h`<button type="button" class="liga" data-acao="manter-projeto">Voltar</button>`}</div></form>`
            : h`<form data-envia="entrar" class="pilha"><label class="campo">E-mail<input name="email" type="email" required autocomplete="username"></label><label class="campo">Senha<input name="senha" type="password" required autocomplete="current-password"></label><div class="linha solta"><button class="bt cheio">Entrar</button><button type="button" class="liga" data-acao="trocar-projeto">Trocar o projeto</button></div></form>`}`}</section>

    <section class="folha"><h2>Banco de questões</h2><p>${Q.lista.length ? h`<strong class="n">${plural(Q.lista.length, 'questão', 'questões')}</strong> neste aparelho.` : 'Nenhuma questão neste aparelho.'} <span class="fraco menor">${Q.lista.length ? `${Q.lista.filter(q => q.origem === 'prova').length} de provas, ${Q.lista.filter(q => q.origem === 'inedita').length} inéditas, ${Q.lista.filter(q => q.situacao !== 'ok').length} fora do sorteio por dúvida no gabarito.` : ''}</span></p><p class="fraco menor" id="lote-msg"></p>
      <div class="linha solta"><label class="bt">Importar lote<input type="file" accept="application/json,.json" hidden data-muda="lote"></label><button type="button" class="bt" data-acao="procurar">Procurar questões novas</button>${n.email && Q.lista.length > 0 && Q.origem !== 'nuvem' && h`<button type="button" class="bt" data-acao="subir">Enviar para o outro aparelho</button>`}</div></section>

    <section class="folha"><h2>Horas de estudo</h2><p class="fraco menor">O tamanho dos blocos acompanha estas horas. Hoje: <strong class="n" id="horas-total">${horasPorSemana(a.horas)}</strong>.</p>
      <div class="grade" style="grid-template-columns:repeat(auto-fit,minmax(92px,1fr))">${[1, 2, 3, 4, 5, 6, 0].map(d => h`<label class="campo">${NOMES_DIA[d]}<input type="number" min="0" max="14" step="0.5" data-muda="horas" data-d="${d}" value="${a.horas[d]}"></label>`)}</div>
      <button type="button" class="liga" id="horas-volta" data-acao="horas-padrao" ${a.horas.join() === HORAS_PADRAO.join() && 'hidden'}>Voltar para 16 h</button></section>

    <section class="folha"><h2>Sua letra na discursiva</h2><p class="fraco menor">Copie este parágrafo à mão, numa folha pautada, e diga quantas linhas ele ocupou. O app usa isso para contar as linhas do texto digitado.</p>
      <blockquote style="margin:0;padding-left:14px;border-left:3px solid var(--linha);font-family:var(--leitura)">${AMOSTRA}</blockquote>
      <label class="campo" style="max-width:220px">Linhas que ocupou<input type="number" min="2" max="20" step="0.5" data-muda="letra" placeholder="ex.: 5"></label><p class="menor fraco">Hoje: <span id="letra-hoje">${a.caracteresPorLinha}</span> caracteres por linha.</p></section>

    <section class="folha"><h2>Certo ou Errado</h2><label class="linha" style="cursor:pointer"><input type="checkbox" data-muda="palpite" ${a.palpite && 'checked'} style="width:20px;height:20px;accent-color:var(--tinta)"><span class="cresce">Perguntar o meu palpite quando eu deixar em branco</span></label><p class="fraco menor">É um toque a mais. Com ele, o painel sabe se o branco está poupando ou custando pontos.</p></section>

    <section class="folha"><h2>Motivos de erro</h2><label class="campo">Um por linha<textarea data-muda="motivos" rows="7">${a.motivos.join('\n')}</textarea></label></section>

    <section class="folha"><h2>Aparência e instalação</h2><div class="fichas" role="group" aria-label="Tema">${[['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([v, t]) => h`<button type="button" data-acao="tema" data-v="${v}" aria-pressed="${tema === v}">${t}</button>`)}</div>
      ${instalado ? h`<p class="fraco menor">App instalado neste aparelho.</p>` : instalar ? h`<button type="button" class="bt" data-acao="instalar">Instalar neste aparelho</button>` : h`<p class="fraco menor">Para instalar: no iPhone, abra no Safari, use Compartilhar, Adicionar à Tela de Início, e só entre na conta depois, pelo ícone (o app instalado não enxerga o que ficou no Safari). No Android e no computador, use Instalar no menu do Chrome ou do Edge.</p>`}
      <p class="mini" id="offline">Verificando o modo offline…</p></section>

    <section class="folha"><h2>Backup</h2><p class="fraco menor">Um arquivo com respostas, erros, revisões e discursivas. As questões e os PDFs não entram.</p>
      <div class="linha solta"><button type="button" class="bt" data-acao="exportar">Exportar</button><label class="bt">Restaurar<input type="file" accept="application/json,.json" hidden data-muda="restaurar"></label><button type="button" class="bt perigo" data-acao="apagar">Apagar tudo deste aparelho</button></div></section>`.s;
  estadoOffline();
}
const AMOSTRA = 'A proteção de dados pessoais é um direito fundamental. Quem trata esses dados deve informar a finalidade, usar só o necessário e adotar medidas de segurança. O titular pode pedir acesso, correção e eliminação, nos limites da lei, e a autoridade nacional fiscaliza o cumprimento dessas regras em todo o país.';

async function estadoOffline() {
  const el = document.getElementById('offline'); if (!el) return;
  const nomes = 'caches' in self ? (await caches.keys()).filter(k => k.startsWith('painel-')) : [];
  const n = nomes.length ? (await (await caches.open(nomes[0])).keys()).length : 0;
  const uso = await navigator.storage?.estimate?.().catch(() => null);
  el.textContent = n ? `Pronto para usar sem internet: ${n} arquivos guardados${uso ? `, ${(uso.usage / 1048576).toFixed(1).replace('.', ',')} MB em uso` : ''}.` : 'O modo offline ainda não está pronto. Recarregue a página uma vez.';
}
const de = () => location.hash.startsWith('#/ajustes') ? render(document.getElementById('tela')) : avisar('remoto');   // a pessoa pode ter trocado de tela enquanto baixava
const EM_PORTUGUES = [[/invalid login/i, 'E-mail ou senha não conferem.'], [/not confirmed/i, 'Este e-mail ainda não foi confirmado. No Supabase, abra Authentication, Users e confirme o usuário.'], [/rate limit|too many/i, 'Muitas tentativas seguidas. Espere alguns minutos.'], [/bucket not found/i, 'Falta criar a pasta privada: rode o 2-arquivos.sql no Supabase.']];
const erro = e => aviso(EM_PORTUGUES.find(([r]) => r.test(e.message))?.[1] || e.message || 'Algo deu errado.', { tempo: 7000 });
const diz = t => { const m = document.getElementById('lote-msg'); if (m) m.textContent = t; };

/** Traz as questões da conta ou, neste computador, manda para ela as da pasta acervo. */
async function questoesEmDia() {
  try { const baixou = await atualizarQuestoes(diz); if (baixou) de(); return { baixou, enviou: await enviarSeMudou(diz) }; }
  finally { diz(''); }
}
const SEM_QUESTOES = 'Sua conta ainda não tem as questões. Abra o painel no computador e entre com este mesmo e-mail: elas sobem sozinhas.';

export const acoes = {
  async sincronizar() { await sincronizar(true); de(); aviso(E.nuvem.estado === 'ok' ? 'Tudo sincronizado.' : E.nuvem.estado === 'offline' ? 'Sem internet. O envio acontece quando voltar.' : E.nuvem.erro || 'Não deu certo.'); },
  async sair() { await sairDaConta(); de(); }, 'trocar-projeto'() { sessionStorage.setItem('conf', '1'); de(); }, 'manter-projeto'() { sessionStorage.removeItem('conf'); de(); },
  async procurar() { try { const { baixou, enviou } = await questoesEmDia(); de(); aviso(baixou ? 'Questões atualizadas.' : enviou ? 'As questões foram para a sua conta.' : !Q.lista.length && E.nuvem.email ? SEM_QUESTOES : 'Nada novo por enquanto.', { tempo: 5000 }); } catch (e) { erro(e); } },
  async subir() { try { await enviarQuestoes(diz); aviso('Pronto. No outro aparelho, abra o app com internet.'); } catch (e) { erro(e); } finally { diz(''); } },
  tema(b) { b.dataset.v === 'auto' ? localStorage.removeItem('tema') : localStorage.setItem('tema', b.dataset.v); self.aplicarTema(); de(); },
  async instalar() { instalar.prompt(); await instalar.userChoice; instalar = null; de(); },
  async 'horas-padrao'() { await salvarAjustes({ horas: HORAS_PADRAO }); de(); },
  exportar() { baixar(`painel-estudos-${diaDe()}.json`, JSON.stringify(backup())); },
  async apagar(b) { if (!confirmou(b, E.pendentes && E.nuvem.email ? `Confirmar: ${E.pendentes} ainda não enviados` : 'Confirmar: apagar tudo')) return; await apagarTudo(); location.hash = '#/hoje'; location.reload(); },
};
/** Muda só um pedaço da tela: refazer tudo apagaria o que a pessoa já está digitando no campo seguinte. */
const so = (id, muda) => { const x = document.getElementById(id); if (x) muda(x); };
export const mudancas = {
  async palpite(i) { await salvarAjustes({ palpite: i.checked }); },
  async lote(i) { try { const n = await importarLote(i.files[0], diz); de(); aviso(`${plural(n, 'questão', 'questões')} no aparelho.`); } catch (e) { diz(''); erro(e); } },
  async horas(i) { const l = [...ajustes().horas]; l[+i.dataset.d] = Math.max(0, Math.min(14, +i.value.replace(',', '.') || 0)); i.value = l[+i.dataset.d]; await salvarAjustes({ horas: l }); so('horas-total', x => { x.textContent = horasPorSemana(l); }); so('horas-volta', x => { x.hidden = l.join() === HORAS_PADRAO.join(); }); },
  async letra(i) { const n = +i.value; if (n >= 2) { await salvarAjustes({ caracteresPorLinha: Math.max(35, Math.min(110, Math.round(AMOSTRA.length / n))) }); so('letra-hoje', x => { x.textContent = ajustes().caracteresPorLinha; }); aviso('Guardado.'); } },
  async motivos(t) { const l = [...new Set(t.value.split('\n').map(x => x.trim()).filter(Boolean))]; if (l.length) { await salvarAjustes({ motivos: l }); aviso('Motivos guardados.'); } },
  async restaurar(i) { try { const { entraram: n, fora } = await restaurar(JSON.parse(await i.files[0].text())), sobra = fora ? ` ${plural(fora, 'registro estava estragado e ficou', 'registros estavam estragados e ficaram')} de fora.` : ''; de(); aviso((n ? `${plural(n, 'registro restaurado', 'registros restaurados')}.` : fora ? 'Nada foi restaurado.' : 'O aparelho já tinha tudo desse backup.') + sobra, { tempo: fora ? 8000 : 3500 }); } catch (e) { erro(e instanceof SyntaxError ? new Error('Este arquivo não é um backup do painel.') : e); } },
};
export const envios = {
  async nuvem(f) {
    const url = f.url.value.trim(), chave = f.chave.value.trim();
    if (chave.startsWith('sb_secret_') || /service_role/.test(chave)) return aviso('Essa é a chave secreta. Use a Publishable key.', { tempo: 7000 });
    await configurarNuvem(url, chave); sessionStorage.removeItem('conf'); de();
  },
  async entrar(f) {
    const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Entrando…';
    try { await entrar(f.email.value.trim(), f.senha.value); de(); aviso(E.nuvem.estado === 'ok' ? 'Entrou. Suas respostas já estão sincronizadas.' : 'Entrou, mas a sincronização ainda não terminou. Veja o motivo abaixo.', { tempo: 5000 }); }
    catch (e) { b.disabled = false; b.textContent = 'Entrar'; return erro(e); }
    try {
      const { baixou, enviou } = await questoesEmDia();
      if (baixou) aviso(`${plural(Q.lista.length, 'questão pronta', 'questões prontas')} neste aparelho.`, { tempo: 5000 });
      else if (enviou) aviso('As questões também foram para a sua conta. No outro aparelho, entre com este mesmo e-mail.', { tempo: 7000 });
      else if (!Q.lista.length) aviso(SEM_QUESTOES, { tempo: 9000 });
    } catch (e) { erro(e); }
  },
};
export { icone };
