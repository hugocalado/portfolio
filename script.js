const autoplayVideos = Array.from(document.querySelectorAll('[data-autoplay-video]'));

function startMutedAutoplay(video) {
  video.autoplay = true;
  video.loop = true;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.controls = false;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.removeAttribute('controls');

  if (!video.paused) {
    setVideoPlaybackState(video, true);
    return;
  }
  if (video.dataset.playAttempt === 'pending') return;

  video.dataset.playAttempt = 'pending';
  let playRequest;
  try {
    playRequest = video.play();
  } catch {
    delete video.dataset.playAttempt;
    return;
  }

  if (playRequest?.then) {
    playRequest.then(
      () => {
        delete video.dataset.playAttempt;
        setVideoPlaybackState(video, !video.paused);
      },
      () => {
        delete video.dataset.playAttempt;
        setVideoPlaybackState(video, false);
      },
    );
  } else {
    delete video.dataset.playAttempt;
  }
}

function setVideoPlaybackState(video, isPlaying) {
  video.closest('[data-autoplay-frame]')?.classList.toggle('is-video-playing', isPlaying);
}

autoplayVideos.forEach((video) => {
  video.addEventListener('loadedmetadata', () => startMutedAutoplay(video));
  video.addEventListener('canplay', () => startMutedAutoplay(video));
  video.addEventListener('playing', () => setVideoPlaybackState(video, true));
  video.addEventListener('pause', () => setVideoPlaybackState(video, false));
  video.addEventListener('error', () => setVideoPlaybackState(video, false));
  startMutedAutoplay(video);

  if ('IntersectionObserver' in window) {
    const videoVisibility = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) startMutedAutoplay(video);
    }, { threshold: 0.05 });
    videoVisibility.observe(video);
  }
});

function retryVideoAutoplay() {
  autoplayVideos.forEach(startMutedAutoplay);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) retryVideoAutoplay();
});
window.addEventListener('pageshow', retryVideoAutoplay);

['pointerdown', 'touchstart', 'keydown'].forEach((eventName) => {
  document.addEventListener(eventName, () => {
    retryVideoAutoplay();
  }, { once: true, passive: eventName !== 'keydown' });
});

const menuButton = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('#site-nav');
const menuLabel = menuButton?.querySelector('.menu-toggle-label');
const mobileNav = window.matchMedia('(max-width: 680px)');

function setMenuOpen(isOpen) {
  if (!menuButton || !siteNav) return;
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
  if (menuLabel) menuLabel.textContent = isOpen ? 'Fechar' : 'Menu';
  siteNav.classList.toggle('is-open', isOpen);
  siteNav.inert = mobileNav.matches && !isOpen;
  if (mobileNav.matches) siteNav.setAttribute('aria-hidden', String(!isOpen));
  else siteNav.removeAttribute('aria-hidden');
  document.body.classList.toggle('menu-open', isOpen);
}

setMenuOpen(false);
const closeMenuOnViewportChange = () => setMenuOpen(false);
if (mobileNav.addEventListener) mobileNav.addEventListener('change', closeMenuOnViewportChange);
else mobileNav.addListener(closeMenuOnViewportChange);

menuButton?.addEventListener('click', () => {
  setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});

siteNav?.addEventListener('click', (event) => {
  const clickedLink = event.target instanceof Element ? event.target.closest('a') : null;
  if (mobileNav.matches && clickedLink && menuButton?.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuButton?.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuButton.focus();
  }
});

const ticker = document.querySelector('.ticker');
const tickerTrack = ticker?.querySelector('.ticker-track');
const tickerTemplate = tickerTrack?.querySelector('.ticker-group')?.cloneNode(true);
let lastTickerWidth = 0;
let lastTickerGroupWidth = 0;

function fillTicker() {
  if (!ticker || !tickerTrack || !tickerTemplate) return;

  const groupWidth = tickerTrack.querySelector('.ticker-group')?.getBoundingClientRect().width;
  const tickerWidth = ticker.getBoundingClientRect().width;
  if (!groupWidth || !tickerWidth) return;
  if (Math.abs(tickerWidth - lastTickerWidth) < 1 && Math.abs(groupWidth - lastTickerGroupWidth) < 1) return;

  const groupsPerCycle = Math.max(2, Math.ceil(tickerWidth / groupWidth));
  const makeCycle = () => {
    const cycle = document.createElement('div');
    cycle.className = 'ticker-cycle';
    for (let index = 0; index < groupsPerCycle; index += 1) {
      cycle.append(tickerTemplate.cloneNode(true));
    }
    return cycle;
  };
  const firstCycle = makeCycle();
  const secondCycle = makeCycle();
  tickerTrack.replaceChildren(firstCycle, secondCycle);

  const cycleWidth = firstCycle.getBoundingClientRect().width;
  if (!cycleWidth) return;
  tickerTrack.style.setProperty('--ticker-distance', `${-cycleWidth}px`);
  lastTickerWidth = tickerWidth;
  lastTickerGroupWidth = groupWidth;
  ticker.classList.add('is-ready');
}

fillTicker();
if ('ResizeObserver' in window) {
  const tickerResizeObserver = new ResizeObserver(fillTicker);
  tickerResizeObserver.observe(ticker);
} else {
  window.addEventListener('resize', fillTicker, { passive: true });
}
document.fonts?.ready.then(() => {
  lastTickerGroupWidth = 0;
  fillTicker();
});

const galleryDialog = document.querySelector('#portfolio-gallery');
const galleryOpenButton = document.querySelector('[data-gallery-open]');
const galleryCloseButton = galleryDialog?.querySelector('[data-gallery-close]');
const galleryImage = galleryDialog?.querySelector('[data-gallery-image]');
const galleryCounter = galleryDialog?.querySelector('[data-gallery-counter]');
const galleryStage = galleryDialog?.querySelector('[data-gallery-stage]');
const gallerySlides = [
  { src: 'assets/portfolio-gallery-01.webp', alt: 'Prancha de apresentação pessoal do portfólio de Hugo Calado.' },
  { src: 'assets/portfolio-gallery-02.webp', alt: 'Prancha sobre Hugo Calado, sua formação, experiência e ferramentas.' },
  { src: 'assets/portfolio-gallery-03.webp', alt: 'Prancha de portfólio com projetos de identidade visual.' },
  { src: 'assets/portfolio-gallery-04.webp', alt: 'Prancha com identidades visuais e aplicações de marcas.' },
  { src: 'assets/portfolio-gallery-05.webp', alt: 'Prancha com projetos de identidade visual para diferentes marcas.' },
  { src: 'assets/portfolio-gallery-06.webp', alt: 'Prancha de peças para redes sociais da Santos Store.' },
  { src: 'assets/portfolio-gallery-07.webp', alt: 'Prancha de peças para redes sociais da Bora Viver Bem.' },
  { src: 'assets/portfolio-gallery-08.webp', alt: 'Prancha de peças para redes sociais da Frei Caneca FM.' },
  { src: 'assets/portfolio-gallery-09.webp', alt: 'Prancha de peças para redes sociais da Lubs.' },
  { src: 'assets/portfolio-gallery-10.webp', alt: 'Prancha de pôsteres e ilustrações para o Criarh.' },
  { src: 'assets/portfolio-gallery-11.webp', alt: 'Prancha com ilustrações e aplicação editorial.' },
  { src: 'assets/portfolio-gallery-13.webp', alt: 'Prancha de embalagem para Eleva Neurobots.' },
  { src: 'assets/portfolio-gallery-12.webp', alt: 'Prancha com projetos de embalagens para Neurobots.' },
  { src: 'assets/portfolio-gallery-14.png', alt: 'Prancha final de agradecimento do portfólio de Hugo Calado.' },
];
let activeGalleryIndex = 0;
const preloadedGalleryImages = new Set();

function preloadGalleryImage(index) {
  const slide = gallerySlides[index];
  if (!slide || preloadedGalleryImages.has(slide.src)) return;
  const preloadImage = new Image();
  preloadImage.src = slide.src;
  preloadedGalleryImages.add(slide.src);
}

function renderGallerySlide() {
  if (!galleryImage || !galleryCounter) return;
  const slide = gallerySlides[activeGalleryIndex];
  galleryImage.src = slide.src;
  galleryImage.alt = slide.alt;
  galleryCounter.textContent = `${String(activeGalleryIndex + 1).padStart(2, '0')} / ${String(gallerySlides.length).padStart(2, '0')}`;
  preloadGalleryImage((activeGalleryIndex + 1) % gallerySlides.length);
  preloadGalleryImage((activeGalleryIndex - 1 + gallerySlides.length) % gallerySlides.length);
}

function moveGallerySlide(direction) {
  activeGalleryIndex = (activeGalleryIndex + direction + gallerySlides.length) % gallerySlides.length;
  renderGallerySlide();
}

if (galleryDialog && galleryOpenButton && galleryImage && galleryCounter) {
  galleryOpenButton.addEventListener('click', () => {
    activeGalleryIndex = 0;
    renderGallerySlide();
    galleryDialog.showModal();
    galleryCloseButton?.focus({ preventScroll: true });
  });

  galleryCloseButton?.addEventListener('click', () => galleryDialog.close());
  galleryDialog.querySelector('[data-gallery-prev]')?.addEventListener('click', () => moveGallerySlide(-1));
  galleryDialog.querySelector('[data-gallery-next]')?.addEventListener('click', () => moveGallerySlide(1));
  galleryDialog.addEventListener('click', (event) => {
    if (event.target === galleryDialog) galleryDialog.close();
  });
  galleryDialog.addEventListener('close', () => galleryOpenButton.focus({ preventScroll: true }));
  galleryDialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveGallerySlide(-1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveGallerySlide(1);
    }
  });

  let touchStart = null;
  galleryStage?.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  galleryStage?.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
      moveGallerySlide(deltaX < 0 ? 1 : -1);
    }
    touchStart = null;
  }, { passive: true });
}

const scrollRevealTargets = [...document.querySelectorAll('[data-scroll-reveal]')];
const scrollRevealGroups = [...document.querySelectorAll('[data-scroll-stagger]')];
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let scrollRevealObserver = null;

scrollRevealGroups.forEach((group) => {
  const staggerStep = Number(group.dataset.scrollStagger) || 60;
  [...group.children].forEach((child, index) => {
    child.dataset.scrollReveal = 'item';
    child.style.setProperty('--scroll-reveal-delay', `${Math.min(index * staggerStep, 320)}ms`);
    scrollRevealTargets.push(child);
  });
});

scrollRevealTargets.forEach((element) => {
  const delay = Number(element.dataset.scrollDelay);
  if (Number.isFinite(delay) && delay > 0) {
    element.style.setProperty('--scroll-reveal-delay', `${delay}ms`);
  }
});

function initializeScrollReveals() {
  scrollRevealObserver?.disconnect();
  document.documentElement.classList.remove('has-scroll-reveal');

  if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
    scrollRevealTargets.forEach((element) => element.classList.add('is-visible'));
    return;
  }

  scrollRevealTargets.forEach((element) => element.classList.remove('is-visible'));
  document.documentElement.classList.add('has-scroll-reveal');
  scrollRevealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0.12 });

  scrollRevealTargets.forEach((element) => scrollRevealObserver.observe(element));
}

initializeScrollReveals();
reducedMotionQuery.addEventListener?.('change', (event) => {
  if (event.matches) {
    scrollRevealObserver?.disconnect();
    document.documentElement.classList.remove('has-scroll-reveal');
    scrollRevealTargets.forEach((element) => element.classList.add('is-visible'));
  }
});

