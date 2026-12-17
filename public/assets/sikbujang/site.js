const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.getElementById('service-nav');

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
}

menuToggle.hidden = false;
menuToggle.addEventListener('click', () => {
  setMenu(menuToggle.getAttribute('aria-expanded') === 'false');
});
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuToggle.focus();
  }
});
matchMedia('(max-width: 680px)').addEventListener('change', () => setMenu(false));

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
