// Roda antes da página aparecer, para não piscar no tema, no menu ou na largura errada.
(() => {
  const raiz = document.documentElement, escuro = matchMedia('(prefers-color-scheme: dark)');
  self.aplicarTema = () => {
    const t = localStorage.getItem('tema') || 'auto';
    raiz.dataset.tema = t === 'auto' ? (escuro.matches ? 'escuro' : 'claro') : t;
  };
  aplicarTema();
  escuro.addEventListener('change', aplicarTema);
  // só valem no computador (o CSS ignora no celular): menu recolhido e largura da leitura ao lado
  raiz.classList.toggle('menu-curto', localStorage.getItem('menu') === 'curto');
  const larg = parseInt(localStorage.getItem('larg-leitura'), 10); if (larg) raiz.style.setProperty('--larg-leitura', larg + 'px');
})();
