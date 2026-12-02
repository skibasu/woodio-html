import gsap from 'gsap';
import filmTiming from './workshop-film-timing.json';

// One encoded take joins the 3× rewind directly to the moving camera footage.
// Every handoff waits for a decoded frame before exposing the next video.
export function createWorkshopFilm(home, poster) {
  const layer = document.createElement('div');
  layer.className = 'workshop-film';
  layer.setAttribute('aria-hidden', 'true');
  const shade = document.createElement('div');
  shade.className = 'workshop-film-shade';
  const createVideo = (name, src) => {
    const video = document.createElement('video');
    video.dataset.take = name;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = src;
    video.setAttribute('aria-hidden', 'true');
    layer.append(video);
    return video;
  };
  const journey = createVideo('portfolio', '/media/portfolio-continuous.mp4');
  const rewindJourney = createVideo('rewind-portfolio', '/media/portfolio-journey-reverse.mp4');
  layer.append(shade);
  document.body.append(layer);
  const videos = [journey, rewindJourney];
  let controller, activeVideo, playback, destroyed = false;

  function wait(video, event, signal, timeout = 15000) {
    return new Promise((resolve, reject) => {
      let timer;
      const cleanup = () => { clearTimeout(timer); video.removeEventListener(event, done); video.removeEventListener('error', fail); signal?.removeEventListener('abort', fail); };
      const done = () => { cleanup(); resolve(); };
      const fail = () => { cleanup(); reject(new Error('Video transport unavailable')); };
      video.addEventListener(event, done, { once: true });
      video.addEventListener('error', fail, { once: true });
      signal?.addEventListener('abort', fail, { once: true });
      timer = setTimeout(fail, timeout);
      if (signal?.aborted) fail();
    });
  }
  async function ready(video, signal) {
    if (video.error) throw new Error('Film unavailable');
    if (video.readyState < 2) await wait(video, 'loadeddata', signal);
  }
  async function seek(video, time, signal) {
    await ready(video, signal);
    video.pause();
    const target = Math.max(0, Math.min(time, video.duration - 1 / 24));
    if (Math.abs(video.currentTime - target) > .005) {
      const decoded = wait(video, 'seeked', signal);
      video.currentTime = target;
      await decoded;
    }
    // Give the decoded frame a compositor turn without swapping to a poster.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (signal.aborted) throw new Error('Transport cancelled');
  }
  function display(video) {
    activeVideo = video;
    videos.forEach(item => { item.style.opacity = item === video ? '1' : '0'; });
    layer.style.visibility = 'visible';
    layer.style.opacity = '1';
  }
  async function playToEnd(video, signal, onProgress) {
    let lastProgress = 0;
    const update = () => {
      const progress = video.currentTime / video.duration;
      if (progress >= lastProgress) { lastProgress = progress; onProgress?.(progress); }
    };
    video.addEventListener('timeupdate', update);
    const finished = wait(video, 'ended', signal, 60000);
    finished.catch(() => {}); // A rejected play() must not leave an unhandled ended waiter.
    try { await video.play(); await finished; onProgress?.(1); }
    finally { video.removeEventListener('timeupdate', update); video.pause(); }
  }
  function visibility() {
    if (!activeVideo || !playback) return;
    if (document.hidden) activeVideo.pause();
    else activeVideo.play().catch(() => controller?.abort());
  }
  document.addEventListener('visibilitychange', visibility);

  return {
    async play({ toPortfolio, change, fromPage, onEnter }) {
      controller = new AbortController();
      const signal = controller.signal;
      let committed = false, entranceStarted = false;
      const enter = () => { if (!entranceStarted) { entranceStarted = true; onEnter?.(); } };
      const portfolioContent = document.querySelector('.portfolio-content');
      const homeContent = document.querySelectorAll('.hero-content, .hero-bottom');
      const commit = () => { if (!committed) { change(); committed = true; } };
      try {
        shade.style.backgroundImage = getComputedStyle(document.querySelector('.hero-shade')).backgroundImage;
        if (toPortfolio) {
          // Reuse the same video element held on Portfolio after the previous visit.
          layer.insertBefore(journey, shade);
          // Acknowledge the click now, while the reverse frame is decoding.
          gsap.to(homeContent, { opacity: 0, x: -55, duration: .85, ease: 'power2.out' });
          await ready(journey, signal);
          // Seek directly to the matching Home phase of the baked 3× rewind.
          // Its camera segment follows in this same stream: no ended/play seam.
          const time = Math.min(home.currentTime, home.duration - home.currentTime);
          const start = Math.max(0, filmTiming.rewindEnd - time / 3);
          await seek(journey, start, signal);
          journey.playbackRate = 1;
          display(journey);
          home.pause();
          fromPage.classList.add('film-departing');
          playback = true;
          const resetHome = seek(home, 0, signal);
          resetHome.catch(() => {});
          await playToEnd(journey, signal, () => {
            const progress = (journey.currentTime - filmTiming.rewindEnd) / filmTiming.journeyDuration;
            if (progress < .6 || committed) return;
            commit();
            const portfolio = document.querySelector('#portfolio');
            portfolio.classList.add('film-arriving');
            enter();
          });
          await resetHome;
          // Keep the decoded final video frame as Portfolio's background.
          // Reparent, expose the scene and hide the overlay in one compositor turn.
          const scene = document.querySelector('.portfolio-scene');
          scene.append(journey);
          journey.style.opacity = '1';
          document.querySelector('#portfolio').classList.remove('film-arriving');
          layer.style.visibility = 'hidden';
        } else {
          // Decode both hidden destinations before the return shot begins.
          await Promise.all([seek(home, 0, signal), seek(rewindJourney, 0, signal)]);
          rewindJourney.playbackRate = .85;
          display(rewindJourney);
          fromPage.classList.add('film-departing');
          playback = true;
          gsap.to(portfolioContent, { y: -20, opacity: 0, duration: .65, ease: 'power2.out' });
          await playToEnd(rewindJourney, signal);
          commit();
          // Resume under the held return frame, before removing the overlay.
          await home.play().catch(() => {});
        }
        commit();
        if (!toPortfolio) {
          try { await poster.decode(); } catch { /* Home video is already prepared. */ }
          await gsap.to(layer, { opacity: 0, duration: .12, ease: 'none' });
        }
      } catch (error) {
        if (!destroyed) { commit(); if (toPortfolio) enter(); }
      } finally {
        playback = false;
        activeVideo = null;
        videos.forEach(video => video.pause());
        layer.style.visibility = 'hidden';
        document.querySelectorAll('.film-departing,.film-arriving').forEach(page => page.classList.remove('film-departing','film-arriving'));
        gsap.killTweensOf(homeContent);
        gsap.killTweensOf(portfolioContent);
        gsap.set(homeContent, { clearProps: 'opacity,transform' });
        gsap.set(portfolioContent, { clearProps: 'opacity,transform' });
      }
    },
    destroy() {
      destroyed = true;
      controller?.abort();
      document.removeEventListener('visibilitychange', visibility);
      videos.forEach(video => { video.pause(); video.removeAttribute('src'); video.load(); video.remove(); });
      layer.remove();
    }
  };
}
