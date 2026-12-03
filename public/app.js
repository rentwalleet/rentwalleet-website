const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const siteHeader = document.querySelector('.site-header');
if (siteHeader) {
  const scrollPosition = () => {
    const page = document.scrollingElement;
    return Math.max(0, Math.min(window.scrollY, page.scrollHeight - page.clientHeight));
  };
  let previousScroll = scrollPosition();

  window.addEventListener('scroll', () => {
    const currentScroll = scrollPosition();
    if (currentScroll <= siteHeader.offsetHeight) {
      siteHeader.classList.remove('is-hidden');
    } else if (Math.abs(currentScroll - previousScroll) >= 6) {
      siteHeader.classList.toggle('is-hidden', currentScroll > previousScroll);
    } else {
      return;
    }
    previousScroll = currentScroll;
  }, { passive: true });
}

document.querySelectorAll('[data-store]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    window.alert('임대리 앱은 출시 준비 중입니다.');
  });
});

document.querySelectorAll('.site-footer .social-links a').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    window.alert('SNS 채널은 준비 중입니다.');
  });
});

// 카카오 채널 URL. 채널 주소가 변경되면 여기에서 수정하세요.
// 미설정 상태에서는 외부 샘플 채널로 연결하지 않고 준비 중 안내를 표시합니다.
const KAKAO_URL = 'https://pf.kakao.com/_WxcNmX';
const kakaoButton = document.getElementById('kakao-button');
const contactDialog = document.getElementById('contact-dialog');
if (kakaoButton && contactDialog) {
  kakaoButton.addEventListener('click', () => {
    if (KAKAO_URL) window.open(KAKAO_URL, '_blank', 'noopener,noreferrer');
    else contactDialog.showModal();
  });
  contactDialog.querySelector('.dialog-close').addEventListener('click', () => contactDialog.close());
  contactDialog.addEventListener('click', event => {
    const box = contactDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) contactDialog.close();
  });
}

// 배너는 기본 수동 재생. ▶ 버튼으로만 자동 재생을 시작합니다.
// 키보드 포커스/마우스 호버/탭 비활성화/화면 밖에서는 일시 정지합니다.
const hero = document.querySelector('.hero');
if (hero) {
  const slides = [...document.querySelectorAll('.hero-slide')];
  const dots = [...document.querySelectorAll('[data-slide]')];
  const toggle = document.querySelector('.slide-toggle');
  const count = document.querySelector('.slide-count');
  let active = 0;
  let autoplay = false;
  let hovered = false;
  let focused = false;
  let inView = true;
  let timer;
  function showSlide(index) {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.hidden = i !== active;
      slide.inert = i !== active;
      slide.classList.toggle('is-active', i === active);
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === active);
      dot.setAttribute('aria-current', String(i === active));
    });
    count.innerHTML = `0${active + 1} <span>/ 0${slides.length}</span>`;
  }
  function syncTimer() {
    clearInterval(timer);
    if (autoplay && !hovered && !focused && !document.hidden && inView && !reduceMotion.matches) {
      timer = setInterval(() => showSlide(active + 1), 6500);
    }
  }
  dots.forEach(dot => dot.addEventListener('click', () => { showSlide(Number(dot.dataset.slide)); syncTimer(); }));
  toggle.addEventListener('click', () => {
    autoplay = !autoplay;
    toggle.setAttribute('aria-pressed', String(autoplay));
    toggle.setAttribute('aria-label', autoplay ? '배너 자동 재생 정지' : '배너 자동 재생 시작');
    toggle.textContent = autoplay ? '\uC790\uB3D9 \uC7AC\uC0DD \uC815\uC9C0' : '\uC790\uB3D9 \uC7AC\uC0DD';
    syncTimer();
  });
  hero.addEventListener('mouseenter', () => { hovered = true; syncTimer(); });
  hero.addEventListener('mouseleave', () => { hovered = false; syncTimer(); });
  hero.addEventListener('focusin', () => { focused = true; syncTimer(); });
  hero.addEventListener('focusout', () => { requestAnimationFrame(() => { focused = hero.contains(document.activeElement); syncTimer(); }); });
  document.addEventListener('visibilitychange', syncTimer);
  reduceMotion.addEventListener('change', syncTimer);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { inView = entries[0].isIntersecting; syncTimer(); }).observe(hero);
  }
}

// Reveal below-banner content once; the company footer is outside main.
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const selector = 'h2, h3, p, ul:not(.check-list), a, article, details, .card-scene, .app-stage, .tax-number, .benefit-strip > div, .feature-rows > div, .download-art';
  const candidates = [...document.querySelectorAll('main section:not(.hero), .download-section')]
    .flatMap(section => [...section.querySelectorAll(selector)]);
  const candidateSet = new Set(candidates);
  const targets = candidates.filter(element => {
    for (let parent = element.parentElement; parent && parent.tagName !== 'SECTION'; parent = parent.parentElement) {
      if (candidateSet.has(parent)) return false;
    }
    return true;
  });
  const stepList = document.querySelector('.steps');
  const steps = [...(stepList?.children ?? [])];
  let nextStep = 0;

  function reveal(element) {
    element.classList.add('is-visible');
    revealObserver.unobserve(element);
  }

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const stepIndex = steps.indexOf(entry.target);
      if (stepIndex === -1) {
        reveal(entry.target);
        return;
      }
      // A fast scroll can bring a later step into view first.
      while (nextStep <= stepIndex) reveal(steps[nextStep++]);
    });
  }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
  stepList?.classList.add('is-sequenced');
  targets.forEach(element => {
    element.classList.add('scroll-fade');
    revealObserver.observe(element);
  });
  reduceMotion.addEventListener('change', event => {
    if (!event.matches) return;
    stepList?.classList.remove('is-sequenced');
    targets.forEach(element => element.classList.add('is-visible'));
    revealObserver.disconnect();
  });
}

const taxRate = document.querySelector('.tax-rate-value');
if (taxRate && 'IntersectionObserver' in window && !reduceMotion.matches) {
  const taxRateObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    taxRateObserver.disconnect();
    if (reduceMotion.matches) return;

    const track = taxRate.querySelector('.tax-rate-track');
    const finalNumber = Number(track.textContent);
    const numbers = document.createDocumentFragment();
    for (let number = 1; number <= finalNumber; number++) {
      const row = document.createElement('span');
      row.textContent = number;
      numbers.append(row);
    }
    track.replaceChildren(numbers);
    taxRate.classList.add('is-rolling');
  });
  taxRateObserver.observe(taxRate);
  reduceMotion.addEventListener('change', event => {
    if (!event.matches) return;
    taxRateObserver.disconnect();
    taxRate.classList.remove('is-rolling');
  });
}

// Typewriter timings follow Kokonut UI's Typing Text (MIT).
const checkList = document.querySelector('.check-list');
if (checkList && 'IntersectionObserver' in window && !reduceMotion.matches) {
  const typingInterval = 50;
  const startDelay = 200;
  let nextRowStart = 0;
  const rows = [...checkList.querySelectorAll('li')].map(row => {
    const letters = Array.from(row.querySelector('.check-list-text').textContent);
    const typed = document.createElement('span');
    typed.className = 'check-list-typing';
    typed.setAttribute('aria-hidden', 'true');
    row.append(typed);

    const start = nextRowStart;
    nextRowStart += startDelay + letters.length * typingInterval + 100;
    return { row, letters, typed, start };
  });
  let frame;
  function finishTyping() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    reduceMotion.removeEventListener('change', finishTyping);
    checkList.classList.remove('is-typing');
    for (const { row, typed } of rows) {
      row.classList.remove('is-typing-row');
      typed.remove();
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .65) return;
    observer.disconnect();

    let startedAt;
    function type(time) {
      startedAt ??= time;
      const elapsed = time - startedAt;
      for (const { row, letters, typed, start } of rows) {
        if (elapsed < start) break;
        row.classList.add('is-typing-row');
        const count = Math.floor((elapsed - start - startDelay) / typingInterval) + 1;
        const text = letters.slice(0, Math.max(0, count)).join('');
        if (typed.textContent !== text) typed.textContent = text;
      }
      if (elapsed < nextRowStart) frame = requestAnimationFrame(type);
      else finishTyping();
    }
    frame = requestAnimationFrame(type);
  }, { threshold: .65 });
  checkList.classList.add('is-typing');
  observer.observe(checkList);
  reduceMotion.addEventListener('change', finishTyping);
}

// The button and its contents use separate springs for the magnetic effect.
const storeRow = document.querySelector('#download .store-buttons');
const magneticPointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');

if (storeRow) {
  const spring = (value, stiffness, damping) => ({ value, target: value, velocity: 0, stiffness, damping });
  const buttons = [...storeRow.querySelectorAll('.store-button')].map(button => ({
    button,
    label: button.querySelector('.store-button-label'),
    x: spring(0, 170, 13),
    y: spring(0, 170, 13),
    labelX: spring(0, 220, 15),
    labelY: spring(0, 220, 15),
    scale: spring(1, 400, 18)
  }));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  let animation = 0;
  let previousTime = 0;
  let pressed = null;

  function setTargets(entry, dx, dy, pull) {
    entry.x.target = clamp(dx * .32 * pull, -9, 9);
    entry.y.target = clamp(dy * .38 * pull, -10, 10);
    entry.labelX.target = clamp(dx * .14 * pull, -4, 4);
    entry.labelY.target = clamp(dy * .18 * pull, -5, 5);
    entry.scale.target = entry === pressed ? .94 : 1 + .06 * pull;
  }

  function advance(state, dt) {
    state.velocity += ((state.target - state.value) * state.stiffness - state.velocity * state.damping) * dt;
    state.value += state.velocity * dt;
    const moving = Math.abs(state.target - state.value) > .001 || Math.abs(state.velocity) > .001;
    if (!moving) {
      state.value = state.target;
      state.velocity = 0;
    }
    return moving;
  }

  function frame(time) {
    const dt = previousTime ? Math.min((time - previousTime) / 1000, 1 / 30) : 1 / 60;
    previousTime = time;
    let moving = false;
    for (const entry of buttons) {
      for (const state of [entry.x, entry.y, entry.labelX, entry.labelY, entry.scale]) {
        if (advance(state, dt)) moving = true;
      }
      const x = clamp(entry.x.value, -10, 10);
      const y = clamp(entry.y.value, -12, 12);
      const scale = clamp(entry.scale.value, .9, 1.08);
      entry.button.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
      entry.label.style.transform = `translate(${entry.labelX.value}px,${entry.labelY.value}px)`;
      if (!x && !y && scale === 1) entry.button.style.removeProperty('transform');
      if (!entry.labelX.value && !entry.labelY.value) entry.label.style.removeProperty('transform');
    }
    animation = moving ? requestAnimationFrame(frame) : 0;
    if (!moving) previousTime = 0;
  }

  function scheduleFrame() {
    if (!animation) animation = requestAnimationFrame(frame);
  }

  function updatePointer(event) {
    if (!magneticPointer.matches || reduceMotion.matches || event.pointerType !== 'mouse') return;
    const positions = buttons.map(entry => {
      const bounds = entry.button.parentElement.getBoundingClientRect();
      const dx = event.clientX - (bounds.left + bounds.width / 2);
      const dy = event.clientY - (bounds.top + bounds.height / 2);
      return { entry, dx, dy, distance: Math.hypot(dx, dy) };
    });
    const hovered = event.target.closest('.store-button');
    const nearest = positions.find(({ entry }) => entry === pressed || (!pressed && entry.button === hovered))
      ?? positions.reduce((a, b) => a.distance <= b.distance ? a : b);
    for (const position of positions) {
      const { entry, dx, dy, distance } = position;
      const pull = position === nearest && distance < 130 ? 1 - distance / 130 * .35 : 0;
      setTargets(entry, dx, dy, pull);
    }
    scheduleFrame();
  }

  function release(event) {
    if (!pressed) return;
    pressed.scale.velocity = event.type === 'pointerup' ? 3 : 0;
    pressed = null;
    if (event.type === 'pointerup' && storeRow.closest('.download-section').contains(event.target)) {
      updatePointer(event);
    } else {
      relax();
    }
  }

  function relax() {
    buttons.forEach(entry => setTargets(entry, 0, 0, 0));
    scheduleFrame();
  }

  function reset() {
    cancelAnimationFrame(animation);
    animation = previousTime = 0;
    pressed = null;
    for (const entry of buttons) {
      setTargets(entry, 0, 0, 0);
      for (const state of [entry.x, entry.y, entry.labelX, entry.labelY, entry.scale]) {
        state.value = state.target;
        state.velocity = 0;
      }
      entry.button.style.removeProperty('transform');
      entry.label.style.removeProperty('transform');
    }
  }

  const downloadSection = storeRow.closest('.download-section');
  downloadSection.addEventListener('pointermove', updatePointer);
  downloadSection.addEventListener('pointerleave', relax);
  storeRow.addEventListener('pointerdown', event => {
    if (!magneticPointer.matches || reduceMotion.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
    pressed = buttons.find(entry => entry.button.contains(event.target)) ?? null;
    if (pressed) updatePointer(event);
  });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', reset);
  reduceMotion.addEventListener('change', reset);
  magneticPointer.addEventListener('change', reset);
}
