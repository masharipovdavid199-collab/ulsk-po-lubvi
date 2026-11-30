(function () {
  'use strict';

  const config = window.contestSiteConfig;
  if (!config) return;

  document.querySelectorAll('[data-partner]').forEach((heading) => {
    const url = config.partners[heading.dataset.partner];
    if (!url) return;

    const link = document.createElement('a');
    link.className = 'partner-link';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.append(...heading.childNodes);
    heading.append(link);
  });

  document.querySelectorAll('[data-recap]').forEach((frame) => {
    setupRecap(frame, config.films[frame.dataset.recap]);
  });

  function setupRecap(frame, film) {
    const source = film?.source;
    if (!source?.src) return;

    let src;
    try {
      src = new URL(source.src, document.baseURI);
    } catch {
      return;
    }
    const vkHosts = ['vk.com', 'vk.ru', 'vkvideo.ru'];
    const isVk = source.type === 'vk' && vkHosts.includes(src.hostname)
      && src.pathname === '/video_ext.php';
    const isRutube = source.type === 'rutube' && src.hostname === 'rutube.ru'
      && src.pathname.startsWith('/play/embed/');
    const isMp4 = source.type === 'mp4' && src.pathname.toLowerCase().endsWith('.mp4');
    if (!isMp4 && !(src.protocol === 'https:' && (isVk || isRutube))) return;

    const status = frame.querySelector('.recap-status');
    const trigger = frame.querySelector('.recap-trigger');
    const cover = frame.querySelector('.recap-cover');
    const heading = document.getElementById(frame.getAttribute('aria-labelledby'));
    const title = `Часть ${frame.dataset.recap}. ${heading.textContent}`;
    const setRatio = (width, height) => {
      if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
        frame.style.setProperty('--recap-ratio', `${width}/${height}`);
      }
    };
    setRatio(...(film.aspectRatio || []));

    if (film.poster) {
      cover.addEventListener('error', () => { cover.hidden = true; }, { once: true });
      cover.src = film.poster;
      cover.hidden = false;
    }
    status.hidden = true;
    trigger.hidden = false;

    trigger.addEventListener('click', () => {
      trigger.hidden = true;
      status.hidden = true;

      if (isMp4) {
        const video = document.createElement('video');
        video.controls = true;
        video.playsInline = true;
        video.preload = 'none';
        video.poster = film.poster || '';
        video.setAttribute('aria-label', title);
        video.addEventListener('play', () => {
          document.querySelectorAll('[data-recap] video').forEach((other) => {
            if (other !== video && !other.paused) other.pause();
          });
        });
        video.addEventListener('loadedmetadata', () => setRatio(video.videoWidth, video.videoHeight), { once: true });
        video.addEventListener('error', () => {
          video.remove();
          trigger.hidden = false;
          status.textContent = 'Видео не загрузилось. Попробуйте ещё раз.';
          status.classList.add('is-error');
          status.hidden = false;
          trigger.focus();
        }, { once: true });
        video.src = src.href;
        frame.append(video);
        video.focus();
        video.play().catch(() => { /* Native controls remain available. */ });
        return;
      }

      src.searchParams.delete('autoplay');
      src.searchParams.delete('autoStart');
      const embed = document.createElement('iframe');
      embed.src = src.href;
      embed.title = title;
      embed.allow = 'fullscreen; picture-in-picture; encrypted-media';
      embed.allowFullscreen = true;
      frame.append(embed);
      embed.focus();
    });
  }
}());
