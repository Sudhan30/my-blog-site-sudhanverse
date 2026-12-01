// Small behaviours every page needs. Plain DOM code, no framework.

const root = document.documentElement;

// Both toggles report whether the dark theme is on. The boot script fires blog-theme on load and on a system change.
const themeButtons = ['theme-toggle', 'theme-toggle-menu'].map(id => document.getElementById(id));
const syncPressed = () => {
  const dark = root.getAttribute('data-theme') === 'dark';
  themeButtons.forEach(button => button?.setAttribute('aria-pressed', String(dark)));
};
window.addEventListener('blog-theme', syncPressed);
syncPressed();

// Theme toggle: an explicit choice is remembered; otherwise the system setting wins.
const toggleTheme = () => {
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  (window as {__blogTheme?: string}).__blogTheme = next;
  window.dispatchEvent(new Event('blog-theme'));
  try {
    localStorage.setItem('blog-theme-manual', next);
  } catch {
    /* private mode */
  }
};
// One toggle in the header row, one in the menu panel (under 960px); only one is ever visible.
document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
document.getElementById('theme-toggle-menu')?.addEventListener('click', toggleTheme);

// Mobile menu
const menuBtn = document.getElementById('mobile-menu-btn');
const nav = document.getElementById('main-nav');
if (menuBtn && nav) {
  const setOpen = (open: boolean) => {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) nav.querySelector('a')?.focus();
  };
  menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('click', e => {
    const t = e.target as Node;
    if (nav.classList.contains('open') && !nav.contains(t) && !menuBtn.contains(t)) setOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setOpen(false);
      menuBtn.focus();
    }
  });
}

// Live like and comment counts on listing cards, so cached HTML stays fresh
const cards = document.querySelectorAll<HTMLElement>('[data-engagement-slug]');
if (cards.length) {
  fetch('/api/posts/stats')
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      const stats = data?.stats || {};
      cards.forEach(el => {
        const s = stats[el.dataset.engagementSlug || ''];
        if (!s || !Number.isInteger(s.likes) || !Number.isInteger(s.comments)) return;
        // Counts rule: a stat that is 0 stays hidden, and the whole element stays hidden when both are 0.
        const show = (selector: string, value: number) => {
          const count = el.querySelector(selector);
          if (!count) return;
          count.textContent = String(value);
          const stat = (count.closest('.eng-stat') as HTMLElement | null) ?? (count as HTMLElement);
          stat.hidden = value === 0;
        };
        show('.eng-likes', s.likes);
        show('.eng-comments', s.comments);
        el.hidden = s.likes === 0 && s.comments === 0;
      });
    })
    .catch(() => {});
}
