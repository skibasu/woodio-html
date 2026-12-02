import gsap from 'gsap';

const interval = 10000;

// A curved edge with fine, irregular bands like the grain on a walnut board.
function grainPath(progress, direction) {
  const edge = -0.15 + 1.3 * progress;
  const points = Array.from({ length: 49 }, (_, i) => {
    const y = i / 48;
    const x = edge + 0.045 * Math.sin(y * 18) + 0.018 * Math.sin(y * 43 + 0.8);
    return `${direction > 0 ? x : 1 - x},${y}`;
  });
  const start = direction > 0 ? 0 : 1;
  return `M${start},0 L${points.join(' L')} L${start},1 Z`;
}

export function createPortfolioPagination(portfolio, motion) {
  const grids = [...portfolio.querySelectorAll('[data-gallery-page]')];
  const controls = portfolio.querySelector('.portfolio-pagination');
  const buttons = [...controls.querySelectorAll('[data-portfolio-page]')];
  const autoplay = controls.querySelector('.portfolio-autoplay');
  const path = portfolio.querySelector('#portfolio-grain path');
  let current = 0;
  let timer;
  let transition;
  let playing = !motion.matches;
  let generation = 0;

  function schedule() {
    clearTimeout(timer);
    if (playing && !portfolio.hidden && !document.hidden) {
      timer = setTimeout(() => select(1 - current), interval);
    }
  }

  function updateControls() {
    buttons.forEach((button, index) => {
      if (index === current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    autoplay.textContent = playing ? 'Pause autoplay' : 'Play autoplay';
  }

  function show(index) {
    grids.forEach((grid, position) => {
      grid.hidden = position !== index;
      grid.inert = false;
      grid.classList.remove('grain-entering');
      grid.style.removeProperty('opacity');
    });
    current = index;
    updateControls();
  }

  async function select(index) {
    if (index === current || portfolio.hidden) return;
    clearTimeout(timer);
    const request = ++generation;
    transition?.progress(1);
    const next = grids[index];
    next.classList.add('grain-entering');
    next.inert = true;
    const animate = !motion.matches && CSS.supports('clip-path', 'url(#portfolio-grain)');
    path.setAttribute('d', grainPath(0, index > current ? 1 : -1));
    next.style.opacity = '0';
    next.hidden = false;
    await Promise.allSettled([...next.querySelectorAll('img')].map(img => {
      img.loading = 'eager';
      return img.decode();
    }));
    if (request !== generation || portfolio.hidden) return;
    if (!animate || motion.matches) {
      show(index);
      schedule();
      return;
    }
    const progress = { value: 0 };
    const direction = index > current ? 1 : -1;
    transition = gsap.timeline({
      onComplete: () => { transition = undefined; show(index); schedule(); }
    })
      .to(next, { opacity: 1, duration: 0.32, ease: 'power1.out' }, 0)
      .to(progress, {
        value: 1, duration: 1, ease: 'sine.inOut',
        onUpdate: () => path.setAttribute('d', grainPath(progress.value, direction))
      }, 0);
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => select(index)));
  autoplay.addEventListener('click', () => {
    playing = !playing;
    updateControls();
    schedule();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      playing = false;
      transition?.progress(1);
      updateControls();
    }
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  controls.hidden = false;
  updateControls();

  return {
    sync() {
      if (portfolio.hidden) {
        generation++;
        transition?.kill();
        transition = undefined;
        show(current);
      }
      schedule();
    },
  };
}
