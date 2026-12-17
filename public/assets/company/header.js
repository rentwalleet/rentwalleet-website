const header = document.querySelector('.walleet-header');
const menuToggle = header.querySelector('.walleet-menu-toggle');
const navigation = header.querySelector('.walleet-header-nav');
const inquiry = header.querySelector('.walleet-inquiry');
const inquiryDialog = document.getElementById('inquiry-dialog');

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.hidden = false;
menuToggle.addEventListener('click', () => {
  setMenu(menuToggle.getAttribute('aria-expanded') === 'false');
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuToggle.focus();
  }
});
window.matchMedia('(max-width: 680px)').addEventListener('change', () => setMenu(false));

inquiry.addEventListener('click', () => {
  inquiryDialog.showModal();
});
inquiryDialog.querySelector('.walleet-inquiry-close').addEventListener('click', () => inquiryDialog.close());

function scrollPosition() {
  const page = document.scrollingElement;
  return Math.max(0, Math.min(window.scrollY, page.scrollHeight - page.clientHeight));
}

let previousScroll = scrollPosition();
window.addEventListener('scroll', () => {
  const currentScroll = scrollPosition();
  if (currentScroll <= header.offsetHeight) {
    header.classList.remove('is-hidden');
  } else if (Math.abs(currentScroll - previousScroll) >= 6) {
    const scrollingDown = currentScroll > previousScroll;
    if (scrollingDown && !header.querySelector(':focus-visible') && !inquiryDialog.open) setMenu(false);
    header.classList.toggle('is-hidden', scrollingDown);
  } else {
    return;
  }
  previousScroll = currentScroll;
}, { passive: true });
