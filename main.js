'use strict';

const select = (selector, root = document) => root.querySelector(selector);
const selectAll = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const drawer = select('#drawer');
const menuButton = select('.menu-toggle');
const sheet = select('#sheet');
const galleryCards = selectAll('.gallery-card');
const sheetImage = select('#sheetImage');
const stage = select('.sheet-stage');
const thumbs = select('.thumb-strip');
let album = galleryCards;
let page = 0;

function closeDialog(dialog, immediately = false) {
  if (!dialog.open) return;
  if (immediately || reducedMotion.matches) {
    dialog.close();
    return;
  }
  if (dialog.classList.contains('leaving')) return;
  dialog.classList.add('leaving');
  Promise.allSettled(dialog.getAnimations().map(animation => animation.finished)).then(() => {
    if (dialog.classList.contains('leaving')) dialog.close();
  });
}

for (const dialog of [drawer, sheet]) {
  select('.close-btn', dialog).addEventListener('click', () => closeDialog(dialog));
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('close', () => dialog.classList.remove('leaving'));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) closeDialog(dialog);
  });
}

menuButton.addEventListener('click', () => {
  drawer.showModal();
  menuButton.setAttribute('aria-expanded', 'true');
});
drawer.addEventListener('close', () => menuButton.setAttribute('aria-expanded', 'false'));
selectAll('.nav-link', drawer).forEach(link => link.addEventListener('click', () => closeDialog(drawer, true)));
window.matchMedia('(min-width:891px)').addEventListener('change', event => {
  if (event.matches) closeDialog(drawer, true);
});

const navLinks = selectAll('.nav-link');
const sections = selectAll('.section-anchor');
const progress = select('#scrollProgress');
let currentSection = '';
let scheduled = false;
function updateScroll() {
  scheduled = false;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
  progress.style.transform = 'scaleX(' + fraction + ')';
  const marker = Math.min(220, window.innerHeight * .27);
  const activeSection = sections.filter(section => section.getBoundingClientRect().top <= marker).pop() || sections[0];
  const id = fraction >= .999 ? sections[sections.length - 1].id : activeSection.id;
  if (id === currentSection) return;
  currentSection = id;
  navLinks.forEach(link => {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function queueScrollUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateScroll);
}
window.addEventListener('scroll', queueScrollUpdate, { passive: true });
window.addEventListener('resize', queueScrollUpdate);
if ('ResizeObserver' in window) new ResizeObserver(queueScrollUpdate).observe(document.body);
updateScroll();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.style.setProperty('--lag', Math.min(order++, 4) * 45 + 'ms');
      entry.target.classList.add('arrived');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.02 });
  selectAll('.hero-meta > div, .intro-strip-inner, .section-heading, .about-image-wrap, .about-copy, .principle-card, .faith-intro, .hadith-card, .business-brand-panel, .business-detail-heading, .business-proof, .business-footnote, .product-card, .experience-item, .experience-aside, .education-item, .skills-intro, .skill-group, .language-row, .gallery-card, .filter-bar, .achievements-heading, .achievement-item, .appreciation-card, .contact-copy, .contact-row, .contact-location, .footer-main').forEach(el => observer.observe(el));
}
const ticker = select('.ticker');
select('.ticker-control').addEventListener('click', event => {
  const paused = ticker.classList.toggle('paused');
  event.currentTarget.setAttribute('aria-pressed', String(paused));
  event.currentTarget.setAttribute('aria-label', paused ? 'Putar pita berjalan' : 'Jeda pita berjalan');
  event.currentTarget.textContent = paused ? '▶' : 'Ⅱ';
});

selectAll('.map-toggle').forEach(button => {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => {
    const opening = panel.hidden;
    const frame = select('iframe', panel);
    if (opening && !frame.hasAttribute('src')) frame.src = frame.dataset.src;
    panel.hidden = !opening;
    button.setAttribute('aria-expanded', String(opening));
    button.textContent = opening ? 'Tutup peta −' : 'Lihat peta ＋';
  });
});

const filterButtons = selectAll('[data-filter]');
filterButtons.forEach(button => button.addEventListener('click', () => {
  filterButtons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  const category = button.dataset.filter;
  galleryCards.forEach((card, index) => {
    card.hidden = category !== 'Semua' && card.dataset.category !== category;
    if (!card.hidden && !reducedMotion.matches) {
      card.animate([{ opacity: .25, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 210, delay: (index % 3) * 22 });
    }
  });
  select('#galleryCount').textContent = galleryCards.filter(card => !card.hidden).length + ' foto';
}));

function pad(value) { return String(value).padStart(2, '0'); }

function showPage(index, direction = 0) {
  page = (index + album.length) % album.length;
  const card = album[page];
  const image = select('img', card);
  sheetImage.src = card.getAttribute('href');
  sheetImage.alt = image.alt;
  select('#sheetTitle').textContent = select('strong', card).textContent;
  select('#sheetCaption').textContent = card.dataset.caption;
  select('#sheetCategory').textContent = card.dataset.category;
  select('#sheetPage').textContent = album.length > 1 ? pad(page + 1) + ' / ' + pad(album.length) : 'FOTO';
  Array.from(thumbs.children).forEach((thumb, i) => thumb.setAttribute('aria-pressed', String(i === page)));
  const thumb = thumbs.children[page];
  thumbs.scrollTo({ left: thumbs.scrollLeft + thumb.getBoundingClientRect().left -
    thumbs.getBoundingClientRect().left - (thumbs.clientWidth - thumb.offsetWidth) / 2,
    behavior: reducedMotion.matches || !direction ? 'instant' : 'smooth' });
  if (direction && !reducedMotion.matches) {
    sheetImage.getAnimations().forEach(animation => animation.cancel());
    const entryFrames = [
      { opacity: .3, transform: 'translateX(' + (direction * 34) + 'px) scale(.98)' },
      { opacity: .25, transform: 'scale(1.055)' },
      { clipPath: direction > 0 ? 'inset(0 80% 0 0)' : 'inset(0 0 0 80%)' }
    ];
    sheetImage.animate([entryFrames[page % entryFrames.length],
      { opacity: 1, transform: 'none', clipPath: 'inset(0)' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
const slideButton = select('#toggleSlides');
let slideTimer;
function stopSlides() {
  clearInterval(slideTimer);
  slideTimer = undefined;
  slideButton.textContent = '▶';
  slideButton.title = 'Putar tayangan foto';
  slideButton.setAttribute('aria-label', slideButton.title);
}
function startSlides() {
  stopSlides();
  if (!sheet.open || album.length < 2) return;
  slideButton.textContent = 'Ⅱ';
  slideButton.title = 'Jeda tayangan foto';
  slideButton.setAttribute('aria-label', slideButton.title);
  slideTimer = setInterval(() => showPage(page + 1, 1), 4600);
}
function stepPhoto(index, direction) {
  if (album.length < 2) return;
  stopSlides();
  showPage(index, direction);
}
slideButton.addEventListener('click', () => slideTimer === undefined ? startSlides() : stopSlides());
sheet.addEventListener('close', stopSlides);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSlides(); });

function openPhoto(card, collection) {
  album = collection;
  thumbs.replaceChildren(...album.map((entry, index) => {
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.setAttribute('aria-label', 'Foto ' + (index + 1) + ' — ' + select('strong', entry).textContent);
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = entry.getAttribute('href');
    thumb.append(img);
    thumb.addEventListener('click', () => stepPhoto(index, Math.sign(index - page)));
    return thumb;
  }));
  sheet.classList.toggle('solo', album.length === 1);
  sheet.showModal();
  showPage(album.indexOf(card));
  sheet.scrollTop = 0;
}
for (const link of selectAll('.gallery-card, [data-photo]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hasAttribute('data-solo')) {
      openPhoto(link, [link]);
      return;
    }
    openPhoto(link, galleryCards.filter(entry => !entry.hidden));
    if (!reducedMotion.matches) startSlides();
  });
}
select('#prevPhoto').addEventListener('click', () => stepPhoto(page - 1, -1));
select('#nextPhoto').addEventListener('click', () => stepPhoto(page + 1, 1));
sheet.addEventListener('keydown', event => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  stepPhoto(page + step, step);
});
let gesture = null;
stage.addEventListener('touchstart', event => {
  gesture = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
stage.addEventListener('touchcancel', () => { gesture = null; });
stage.addEventListener('touchend', event => {
  if (!gesture) return;
  const dx = event.changedTouches[0].clientX - gesture.clientX;
  const dy = event.changedTouches[0].clientY - gesture.clientY;
  gesture = null;
  if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
  const step = dx < 0 ? 1 : -1;
  stepPhoto(page + step, step);
}, { passive: true });
