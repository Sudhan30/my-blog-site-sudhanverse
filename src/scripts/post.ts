// Reading aids on a post page: progress line, code copy, heading anchor copy, the contents
// gauge, image zoom and the lazy video player. Everything respects reduced motion.

const content = document.getElementById('article-content');
const liveRegion = document.getElementById('post-status');
const announce = (text: string) => {
  if (!liveRegion) return;
  liveRegion.textContent = '';
  window.setTimeout(() => { liveRegion.textContent = text; }, 20);
};

// Reading progress through the article text. The header is not pinned, so the offset is 0.
const bar = document.getElementById('reading-progress');
if (bar && content) {
  const update = () => {
    const {top, height} = content.getBoundingClientRect();
    const viewport = Math.max(1, innerHeight);
    const progress = top > 0 ? 0 : Math.min(1, -top / Math.max(1, height - viewport));
    bar.style.transform = `scaleX(${progress})`;
  };
  update();
  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', update);
  new ResizeObserver(update).observe(content);
}

// Copy buttons on code blocks. The markdown pipeline emits them hidden, so they do nothing
// with scripts off. They show once the click handler is bound.
content?.querySelectorAll<HTMLButtonElement>('button.code-copy').forEach(btn => { btn.hidden = false; });
content?.addEventListener('click', async event => {
  const btn = (event.target as Element).closest<HTMLButtonElement>('button.code-copy');
  if (!btn || !content.contains(btn)) return;
  const code = btn.closest('figure.code-block')?.querySelector('pre');
  if (!code) return;
  try {
    await navigator.clipboard.writeText((code.querySelector('code') ?? code).textContent ?? '');
  } catch {
    return; // clipboard unavailable
  }
  btn.textContent = 'Copied';
  announce('Code copied');
  window.setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
});

// Heading anchors copy their link and show "Copied" next to the heading
content?.querySelectorAll<HTMLAnchorElement>('.heading-anchor').forEach(anchor => {
  anchor.addEventListener('click', async () => {
    const url = new URL(anchor.href, window.location.href).toString();
    try {
      await navigator.clipboard.writeText(url);
      anchor.dataset.copied = 'true';
      announce('Link copied');
      window.setTimeout(() => delete anchor.dataset.copied, 1400);
    } catch {
      /* clipboard unavailable */
    }
  });
});

// Contents is the gauge. The links and section ids arrive with the HTML.
const contents = document.querySelector<HTMLDetailsElement>('#article-contents');
if (contents && content) {
  const wide = matchMedia('(min-width: 1160px)');
  const summary = contents.querySelector<HTMLElement>('summary');
  // From 1160px the list always shows: no marker, no collapse, out of the tab order.
  const setLayout = () => {
    contents.open = wide.matches;
    if (summary) {
      if (wide.matches) summary.tabIndex = -1;
      else summary.removeAttribute('tabindex');
    }
  };
  setLayout();
  wide.addEventListener('change', setLayout);

  const mark = contents.querySelector<HTMLElement>('.gauge-mark');
  const links = Array.from(contents.querySelectorAll<HTMLAnchorElement>('ol a'));
  const sections = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  let shown = -2;

  const keepInView = (link: HTMLElement) => {
    if (contents.scrollHeight <= contents.clientHeight + 1) return;
    const box = contents.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    const inset = (contents.querySelector('summary')?.offsetHeight ?? 32) + 8; // room for the pinned "Contents" line
    if (item.top < box.top + inset) contents.scrollTop += item.top - box.top - inset;
    else if (item.bottom > box.bottom - 16) contents.scrollTop += item.bottom - box.bottom + 16;
  };

  const place = (current: number) => {
    if (!mark) return;
    const link = links[current];
    if (!link || !link.offsetHeight) {
      mark.style.transform = 'translateY(0) scaleY(0)';
      return;
    }
    // The mark is a 1px tall box; scaleY gives it the link's height, so only transform animates.
    mark.style.transform = `translateY(${link.offsetTop}px) scaleY(${link.offsetHeight})`;
  };

  const currentSection = (force = false) => {
    let current = -1;
    for (const [index, heading] of sections.entries()) {
      if (heading && heading.getBoundingClientRect().top <= 96) current = index;
    }
    if (current === shown && !force) return;
    shown = current;
    links.forEach((link, index) => {
      link.dataset.state = index < current ? 'past' : index === current ? 'current' : 'ahead';
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    place(current);
    if (wide.matches) {
      if (current >= 0) keepInView(links[current]);
      else contents.scrollTop = 0; // above the first section: show the list from its start
    }
  };

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; currentSection(); });
  };
  currentSection(true);
  // Enable the glide only after the first placement so the mark does not slide in on load.
  requestAnimationFrame(() => mark?.classList.add('is-ready'));
  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', () => currentSection(true));
  contents.addEventListener('toggle', () => {
    if (wide.matches && !contents.open) contents.open = true;
    currentSection(true);
  });
  summary?.addEventListener('click', event => { if (wide.matches) event.preventDefault(); });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(onScroll, {rootMargin: '-72px 0px -60% 0px'});
    sections.forEach(heading => { if (heading) observer.observe(heading); });
  }
}

// Click an image to see it larger. The dialog body scrolls both ways.
const zoom = document.getElementById('image-zoom') as HTMLDialogElement | null;
const zoomBody = zoom?.querySelector<HTMLElement>('.zoom-body');
if (zoom && zoomBody) {
  // The picture exists only while the dialog is open, so no img without a source is ever in the page.
  let zoomImg: HTMLImageElement | undefined;
  const dropImage = () => { zoomImg?.remove(); zoomImg = undefined; };
  let trigger: HTMLButtonElement | undefined;
  const zoomable = document.querySelectorAll<HTMLImageElement>('#article-content img, .media-cover img');
  zoomable.forEach(image => {
    if (image.closest('a, button') || !image.closest('figure, .media-box')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'zoom-trigger';
    button.setAttribute('aria-label', image.alt ? 'Enlarge ' + image.alt : 'Enlarge image');
    image.replaceWith(button);
    button.append(image);
    button.addEventListener('click', () => {
      trigger = button;
      dropImage();
      zoomImg = document.createElement('img');
      zoomImg.alt = image.alt;
      zoomImg.classList.toggle('is-diagram', image.classList.contains('is-diagram'));
      zoomImg.src = image.currentSrc || image.src;
      zoomBody.replaceChildren(zoomImg);
      zoom.showModal();
      zoomBody.scrollTo(0, 0);
    });
  });
  zoom.addEventListener('close', () => {
    dropImage();
    trigger?.focus({preventScroll: true});
  });
  // Close from the backdrop, the picture or the button. A click on a scrollbar keeps it open.
  zoom.addEventListener('click', event => {
    const target = event.target as Element;
    if (target === zoom || target === zoomImg || target.closest('.zoom-close')) zoom.close();
  });
}

// Lazy video player: zero video bytes before Play. The native player takes the poster's place
// inside the same 16 by 9 box, so nothing moves.
const recording = document.querySelector<HTMLAnchorElement>('[data-play-recording]');
if (recording) {
  recording.setAttribute('role', 'button');
  const play = () => {
    const box = recording.closest('.media-box');
    if (!box) return;
    const player = document.createElement('video');
    player.controls = true;
    player.playsInline = true;
    player.preload = 'metadata';
    player.src = recording.href;
    if (recording.dataset.captions) {
      const captions = document.createElement('track');
      captions.kind = 'captions';
      captions.label = 'English';
      captions.srclang = 'en';
      captions.src = recording.dataset.captions;
      captions.default = true;
      player.append(captions);
    }
    box.replaceChildren(player);
    player.focus();
    void player.play().catch(() => player.focus());
  };
  recording.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    play();
  });
  recording.addEventListener('keydown', event => {
    if (event.key !== ' ') return;
    event.preventDefault();
    play();
  });
}
