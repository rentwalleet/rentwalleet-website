const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const video = document.querySelector('.home-hero-video');
const partnerRows = document.querySelector('.home-partner-rows');
const partnerSets = [...partnerRows.querySelectorAll('.home-partner-set')];
const revealTargets = document.querySelectorAll('[data-reveal]');
const services = document.getElementById('services');
const serviceTitle = document.getElementById('services-title');
const supportsObservation = 'IntersectionObserver' in window;
let heroInView = !supportsObservation;
let partnersInView = !supportsObservation;
let servicesInView = !supportsObservation;
let typingTimer;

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
  partnerSets.forEach((set, index) => {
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
      // The shorter third row needs one more repeat at desktop card sizes.
      if (index === 2) {
        const extraCopy = copy.cloneNode(true);
        extraCopy.classList.add('home-partner-extra');
        movingTrack.append(extraCopy);
      }
    }
  });
}

function syncMotion() {
  const canAnimate = !document.hidden && !motionPreference.matches;
  partnerRows.classList.toggle('is-moving', canAnimate && partnersInView);
  services.classList.toggle('is-flight-visible', canAnimate && servicesInView);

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

if (supportsObservation) {
  const visibility = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.target === video.parentElement) heroInView = entry.isIntersecting;
      else if (entry.target === partnerRows) partnersInView = entry.isIntersecting;
      else servicesInView = entry.isIntersecting;
    });
    syncMotion();
  });
  visibility.observe(video.parentElement);
  visibility.observe(partnerRows);
  visibility.observe(services);

  if (!motionPreference.matches) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        reveal.unobserve(target);
        target.classList.remove('is-pending-reveal');
        if (motionPreference.matches) return;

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

function updateMotionPreference() {
  stopTyping();
  if (motionPreference.matches) revealTargets.forEach(target => target.classList.remove('is-pending-reveal'));
  updatePartnerTracks();
  syncMotion();
}

if (motionPreference.addEventListener) motionPreference.addEventListener('change', updateMotionPreference);
else motionPreference.addListener(updateMotionPreference);
document.addEventListener('visibilitychange', syncMotion);
updatePartnerTracks();
syncMotion();
