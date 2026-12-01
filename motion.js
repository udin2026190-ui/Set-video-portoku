'use strict';

(() => {
  const music = document.querySelector('#musik');
  const mainControl = document.querySelector('.music-control');
  const controls = [mainControl];
  // Keep playback reachable inside native modal dialogs, including on small screens.
  for (const header of document.querySelectorAll('.sheet-head, .drawer-head')) {
    const control = mainControl.cloneNode(true);
    header.insertBefore(control, header.querySelector('.close-btn'));
    controls.push(control);
  }

  let allowFirstGesture = true;
  function syncMusic() {
    const playing = !music.paused && !music.ended && !music.error;
    const label = music.error ? 'Musik gagal dimuat' : playing ? 'Jeda musik' : 'Putar musik';
    for (const control of controls) {
      control.classList.toggle('playing', playing);
      control.title = label;
      control.setAttribute('aria-label', label);
      control.querySelector('.music-label').textContent = label;
    }
  }

  function playMusic() {
    if (music.error) music.load();
    music.play().catch(syncMusic);
  }

  function firstGesture(event) {
    if (!allowFirstGesture || event.target.closest('.music-control')) return;
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    if (music.paused) playMusic();
  }

  for (const control of controls) {
    control.addEventListener('click', () => {
      allowFirstGesture = false;
      if (music.paused) playMusic();
      else music.pause();
    });
  }
  music.addEventListener('playing', () => {
    allowFirstGesture = false;
    syncMusic();
  });
  for (const name of ['pause', 'play', 'ended', 'error']) music.addEventListener(name, syncMusic);
  document.addEventListener('touchend', firstGesture, { capture: true, passive: true });
  document.addEventListener('click', firstGesture, true);
  document.addEventListener('keydown', firstGesture, true);
  music.volume = .58;
  syncMusic();
  playMusic();

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('pointerdown', event => {
    if (motionPreference.matches || !event.isPrimary || event.button !== 0) return;
    const ring = document.createElement('span');
    ring.className = 'touch-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = event.clientX + 'px';
    ring.style.top = event.clientY + 'px';
    (event.target.closest('dialog[open]') || document.body).append(ring);
    ring.addEventListener('animationend', () => ring.remove(), { once: true });
    setTimeout(() => ring.remove(), 600);
  }, { passive: true });
})();

(() => {
  const film = document.querySelector('#film');
  const button = document.querySelector('#filmToggle');
  const seek = document.querySelector('#filmSeek');
  const clock = document.querySelector('#filmClock');
  const title = document.querySelector('#filmTitle');
  const scenes = Array.from(document.querySelectorAll('[data-scene]'))
    .sort((a, b) => Number(a.dataset.scene) - Number(b.dataset.scene))
    .map(card => card.querySelector('strong').textContent.trim());
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let wantsPlay = !motion.matches;
  let visible = false;
  let scrubbing = false;

  const format = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  function updateTime() {
    const duration = Number.isFinite(film.duration) ? film.duration : scenes.length * 4;
    const time = film.currentTime;
    seek.max = duration;
    if (!scrubbing) seek.value = time;
    clock.textContent = format(time) + ' / ' + format(duration);
    seek.setAttribute('aria-valuetext', format(time) + ' dari ' + format(duration));
    const scene = Math.min(scenes.length - 1, Math.floor(time / 4));
    if (title.textContent !== scenes[scene]) title.textContent = scenes[scene];
  }
  function updateButton() {
    button.textContent = film.paused ? '▶' : 'Ⅱ';
    button.title = film.paused ? 'Putar film' : 'Jeda film';
    button.setAttribute('aria-label', button.title);
  }
  function updatePlayback() {
    if (wantsPlay && visible && !document.hidden && !document.querySelector('dialog[open]')) {
      film.play().catch(updateButton);
    } else {
      film.pause();
    }
  }
  film.controls = false;
  film.muted = true;
  document.querySelector('.film-tools').hidden = false;
  button.addEventListener('click', () => {
    wantsPlay = film.paused;
    visible = true;
    updatePlayback();
  });
  seek.addEventListener('input', () => {
    scrubbing = true;
    if (film.readyState) film.currentTime = Number(seek.value);
  });
  seek.addEventListener('change', () => { scrubbing = false; updateTime(); });
  film.addEventListener('loadedmetadata', updateTime);
  film.addEventListener('timeupdate', updateTime);
  film.addEventListener('play', updateButton);
  film.addEventListener('pause', updateButton);
  film.addEventListener('error', () => {
    button.disabled = true;
    seek.disabled = true;
    title.textContent = 'Film gagal dimuat. Foto dapat dibuka di bawah.';
  });
  motion.addEventListener('change', () => { wantsPlay = !motion.matches; updatePlayback(); });
  document.addEventListener('visibilitychange', updatePlayback);
  const modalObserver = new MutationObserver(updatePlayback);
  document.querySelectorAll('dialog').forEach(dialog => modalObserver.observe(dialog, {attributes: true, attributeFilter: ['open']}));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      updatePlayback();
    }, {threshold: 0}).observe(film.closest('.film-player'));
  } else {
    visible = true;
    updatePlayback();
  }
  updateButton();
})();
