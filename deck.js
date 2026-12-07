(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const stages = [...document.querySelectorAll('#stages a')];
  const dots = document.getElementById('page-dots');
  const page = document.getElementById('page');
  const previous = document.getElementById('previous');
  const next = document.getElementById('next');
  const sourceLink = document.getElementById('source-link');
  const dialog = document.getElementById('technical-dialog');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogContent = document.getElementById('dialog-content');

  let current = 0;
  const dotLinks = slides.map((slide, index) => {
    const link = document.createElement('a');
    link.href = '#slide=' + (index + 1);
    link.setAttribute('aria-label', '第 ' + (index + 1) + ' 页 · ' + slide.dataset.label);
    link.title = slide.dataset.label;
    dots.append(link);
    return link;
  });

  function displaySlide() {
    const match = /^#slide=(\d+)$/.exec(location.hash);
    const requested = match ? Number(match[1]) : 1;
    const index = Math.min(Math.max(requested, 1), slides.length) - 1;
    const changed = current !== index;
    current = index;

    slides.forEach((slide, slideIndex) => { slide.hidden = slideIndex !== current; });
    dotLinks.forEach((link, linkIndex) => {
      link.removeAttribute('aria-current');
      if (linkIndex === current) link.setAttribute('aria-current', 'page');
    });
    for (const link of stages) {
      link.removeAttribute('aria-current');
      if (link.dataset.stage === slides[current].dataset.stage) link.setAttribute('aria-current', 'location');
    }
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    page.textContent = (current + 1) + ' / ' + slides.length;
    sourceLink.href = 'details.html?from=' + (current + 1) + '#sources';
    if (changed) window.scrollTo(0, 0);
  }

  function advance(offset) {
    const target = current + offset;
    if (target >= 0 && target < slides.length) location.hash = 'slide=' + (target + 1);
  }

  previous.addEventListener('click', () => advance(-1));
  next.addEventListener('click', () => advance(1));
  window.addEventListener('hashchange', displaySlide);
  document.addEventListener('keydown', event => {
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.closest('input, select, textarea, [contenteditable]')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      advance(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  for (const button of document.querySelectorAll('[data-dialog]')) {
    button.addEventListener('click', () => {
      const template = document.getElementById(button.dataset.dialog);
      const contents = template.content.cloneNode(true);
      const heading = contents.querySelector('h3');
      dialogTitle.textContent = heading.textContent;
      heading.remove();
      dialogContent.replaceChildren(contents);
      dialog.showModal();
    });
  }

  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    }
  });

  displaySlide();
})();
