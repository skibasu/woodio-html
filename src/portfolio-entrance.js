import gsap from 'gsap';

// Match Home: 1.2 s travel, 0.6 s fade, 0.15 s delay/stagger.
export function createPortfolioEntrance(scope) {
  const text = scope.querySelectorAll('.portfolio-intro > *');
  const cards = scope.querySelectorAll('[data-gallery-page]:not([hidden]) .project');
  scope.dataset.entrance = 'running';
  return gsap.timeline({ onComplete: () => { scope.dataset.entrance = 'complete'; } })
    .fromTo(text, { y: -30 }, { y: 0, duration: 1.2, stagger: .15, ease: 'power3.out' }, .15)
    .fromTo(text, { opacity: 0 }, { opacity: 1, duration: .6, stagger: .15, ease: 'power3.out' }, .15)
    .fromTo(cards, { y: 30 }, { y: 0, duration: 1.2, stagger: .15, ease: 'power3.out' }, 1.5)
    .fromTo(cards, { opacity: 0 }, { opacity: 1, duration: .6, stagger: .15, ease: 'power3.out' }, 1.5)
    .set([...text, ...cards], { clearProps: 'opacity,transform' });
}
