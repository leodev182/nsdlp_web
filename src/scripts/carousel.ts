// Botones y contador de los carruseles ([data-carousel]): portada y Galería.
document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((root) => {
  const track = root.querySelector('ul')!;
  const count = root.querySelector('[data-count]');
  const total = track.children.length;
  const current = () => Math.round(track.scrollLeft / track.clientWidth);

  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((btn) =>
    btn.addEventListener('click', () => {
      // Da la vuelta al llegar a un extremo.
      const next = (current() + Number(btn.dataset.step) + total) % total;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollTo({ left: next * track.clientWidth, behavior: calm ? 'instant' : 'smooth' });
    })
  );

  track.addEventListener('scroll', () => {
    const text = `${current() + 1} de ${total}`;
    if (count && count.textContent !== text) count.textContent = text;
  }, { passive: true });
});

export {};
