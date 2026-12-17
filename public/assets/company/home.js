const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const video = document.querySelector('.home-hero-video');
const motionButton = document.querySelector('.home-motion');
const partnerRows = document.querySelector('.home-partner-rows');
const partnerSets = [...partnerRows.querySelectorAll('.home-partner-set')];
const revealTargets = document.querySelectorAll('[data-reveal]');
const serviceTitle = document.getElementById('services-title');
const inquiryDialog = document.getElementById('inquiry-dialog');
const supportsObservation = 'IntersectionObserver' in window;
let heroInView = !supportsObservation;
let partnersInView = !supportsObservation;
let pausedByVisitor = false;
let typingTimer;

document.querySelector('.home-inquiry').addEventListener('click', () => inquiryDialog.showModal());

document.querySelectorAll('.site-footer .social-links a').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    window.alert('SNS 채널은 준비 중입니다.');
  });
});

const partnerCounts = partnerSets.map(set => set.children.length);
const logos = partnerSets.flatMap(set => [...set.children]);
for (let index = logos.length - 1; index > 0; index--) {
  const next = Math.floor(Math.random() * (index + 1));
  [logos[index], logos[next]] = [logos[next], logos[index]];
}

let start = 0;
partnerSets.forEach((set, index) => {
  const count = partnerCounts[index];
  set.replaceChildren(...logos.slice(start, start + count));
  start += count;
});

function updatePartnerTracks() {
  partnerSets.forEach(set => {
    const track = set.parentElement;
    if (motionPreference.matches && track.classList.contains('home-partner-track')) {
      track.replaceWith(set);
    } else if (!motionPreference.matches && !track.classList.contains('home-partner-track')) {
      const movingTrack = document.createElement('div');
      movingTrack.className = 'home-partner-track';
      const copy = set.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      set.replaceWith(movingTrack);
      movingTrack.append(set, copy);
    }
  });
}

function syncMotion() {
  const canAnimate = !document.hidden && !pausedByVisitor && !motionPreference.matches;
  partnerRows.classList.toggle('is-moving', canAnimate && partnersInView);

  if (!canAnimate || !heroInView || navigator.connection?.saveData) {
    video.pause();
    return;
  }

  if (!video.hasAttribute('src')) {
    video.muted = true;
    video.src = video.dataset.src;
  }
  if (video.paused) {
    video.play().catch(() => {
      // Autoplay restrictions leave the hero legible over its static background.
    });
  }
}

function stopTyping() {
  clearInterval(typingTimer);
  serviceTitle.classList.remove('is-typing');
  serviceTitle.querySelector('.home-typed')?.remove();
}

function typeHeading() {
  const typed = document.createElement('span');
  typed.className = 'home-typed';
  typed.setAttribute('aria-hidden', 'true');

  const lines = [...serviceTitle.querySelector('.home-type-text').children].map(line => {
    const output = document.createElement('span');
    typed.append(output);
    return { letters: Array.from(line.textContent), output };
  });
  serviceTitle.append(typed);
  serviceTitle.classList.add('is-typing');

  let lineIndex = 0;
  let letterIndex = 0;
  lines[0].output.classList.add('is-current');
  typingTimer = setInterval(() => {
    const { letters, output } = lines[lineIndex];
    output.textContent += letters[letterIndex++];
    if (letterIndex < letters.length) return;

    output.classList.remove('is-current');
    lineIndex++;
    letterIndex = 0;
    if (lineIndex === lines.length) stopTyping();
    else lines[lineIndex].output.classList.add('is-current');
  }, 68);
}

motionButton.hidden = false;
motionButton.addEventListener('click', () => {
  pausedByVisitor = !pausedByVisitor;
  motionButton.setAttribute('aria-pressed', String(pausedByVisitor));
  motionButton.setAttribute('aria-label', pausedByVisitor
    ? '배경 영상과 로고 움직임 재생'
    : '배경 영상과 로고 움직임 일시 정지');
  if (pausedByVisitor) stopTyping();
  syncMotion();
});

if (supportsObservation) {
  const visibility = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.target === video.parentElement) heroInView = entry.isIntersecting;
      else partnersInView = entry.isIntersecting;
    });
    syncMotion();
  });
  visibility.observe(video.parentElement);
  visibility.observe(partnerRows);

  if (!motionPreference.matches) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        reveal.unobserve(target);
        target.classList.remove('is-pending-reveal');
        if (motionPreference.matches || pausedByVisitor) return;

        target.classList.add('is-revealed');
        if (target === serviceTitle) typeHeading();
      });
    }, { threshold: .14 });

    revealTargets.forEach(target => {
      target.classList.add('is-pending-reveal');
      reveal.observe(target);
    });
  }
}

motionPreference.addEventListener('change', () => {
  stopTyping();
  if (motionPreference.matches) revealTargets.forEach(target => target.classList.remove('is-pending-reveal'));
  updatePartnerTracks();
  syncMotion();
});
document.addEventListener('visibilitychange', syncMotion);
updatePartnerTracks();
syncMotion();
