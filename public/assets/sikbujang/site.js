const heroVideo = document.querySelector('.hero-video');

if (heroVideo) {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  let heroInView = !('IntersectionObserver' in window);
  let videoSource = heroVideo.dataset.src;

  function syncHeroVideo() {
    const canPlay = heroInView && !document.hidden && !motionPreference.matches && !connection?.saveData;
    heroVideo.autoplay = canPlay;
    if (!canPlay) {
      heroVideo.pause();
      return;
    }

    heroVideo.muted = true;
    if (heroVideo.getAttribute('src') !== videoSource) heroVideo.src = videoSource;
    if (heroVideo.paused) {
      heroVideo.play().catch(error => {
        if (error.name === 'NotAllowedError') document.addEventListener('click', syncHeroVideo, { once: true });
      });
    }
  }

  heroVideo.addEventListener('error', () => {
    if (videoSource === heroVideo.dataset.src) {
      videoSource = heroVideo.dataset.fallbackSrc;
      syncHeroVideo();
    }
  });
  heroVideo.addEventListener('playing', () => document.removeEventListener('click', syncHeroVideo));

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      heroInView = entry.isIntersecting;
      syncHeroVideo();
    }).observe(heroVideo.parentElement);
  }

  document.addEventListener('visibilitychange', syncHeroVideo);
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', syncHeroVideo);
  else motionPreference.addListener(syncHeroVideo);
  connection?.addEventListener?.('change', syncHeroVideo);
  syncHeroVideo();
}

const faqInput = document.getElementById('faq-query');

if (faqInput) {
  const filters = document.querySelector('.faq-filters');
  const count = document.querySelector('.faq-count');
  const empty = document.querySelector('.faq-empty');
  const entries = [...document.querySelectorAll('.faq-list details')].map((element) => ({
    element,
    topic: element.dataset.topic,
    text: normalize(element.textContent),
  }));
  let activeTopic = 'all';

  function normalize(text) {
    return text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  }

  function updateResults() {
    const query = normalize(faqInput.value);
    let visibleCount = 0;

    for (const { element, topic, text } of entries) {
      const matchesTopic = activeTopic === 'all' || topic === activeTopic;
      element.hidden = !matchesTopic || !text.includes(query);
      if (element.hidden) {
        element.open = false;
      } else {
        visibleCount += 1;
      }
    }

    count.textContent = `질문 ${visibleCount}개`;
    empty.hidden = visibleCount > 0;
  }

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;

    filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    activeTopic = button.dataset.filter;
    updateResults();
  });
  faqInput.addEventListener('input', updateResults);
  faqInput.closest('.faq-search').hidden = false;
  filters.hidden = false;
  count.hidden = false;
  updateResults();
}

document.querySelectorAll('.site-footer .social-links a').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    window.alert('SNS 채널은 준비 중입니다.');
  });
});
