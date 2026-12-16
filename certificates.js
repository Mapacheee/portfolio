(() => {
  const viewer = document.getElementById('certificate-viewer');
  if (!viewer?.showModal) return;

  const title = viewer.querySelector('h1');
  const preview = viewer.querySelector('.certificate-preview');
  const fullSize = viewer.querySelector('.certificate-full');
  const english = document.documentElement.lang === 'en';

  for (const link of document.querySelectorAll('.certificate-link')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();

      title.textContent = link.dataset.title;
      fullSize.href = link.href;
      const image = new Image();
      image.alt = link.getAttribute('aria-label');
      image.addEventListener('error', () => {
        image.replaceWith(english ? 'Could not load the certificate.' : 'No se pudo cargar el certificado.');
      });
      preview.replaceChildren(image);
      image.src = link.href;
      link.focus({ preventScroll: true });
      viewer.showModal();
    });
  }
})();
