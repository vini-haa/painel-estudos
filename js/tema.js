// Roda antes da página aparecer, para não piscar no tema errado.
(() => {
  const escuro = matchMedia('(prefers-color-scheme: dark)');
  self.aplicarTema = () => {
    const t = localStorage.getItem('tema') || 'auto';
    document.documentElement.dataset.tema = t === 'auto' ? (escuro.matches ? 'escuro' : 'claro') : t;
  };
  aplicarTema();
  escuro.addEventListener('change', aplicarTema);
})();
