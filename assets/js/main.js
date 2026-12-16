(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Nadpis chladne po písmenách. Čítačka dostane celý text.
  const h1 = document.querySelector('[data-cool]');
  if (h1 && !calm) {
    const text = h1.textContent;
    const sr = Object.assign(document.createElement('span'), { className: 'sr', textContent: text });
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i);
      s.textContent = c;
      vis.append(s);
    });
    h1.replaceChildren(sr, vis);
  }

  // Lišta sa ukáže, keď odíde tlačidlo z úvodu.
  const bar = document.querySelector('[data-bar]');
  new IntersectionObserver(([e]) => {
    bar.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0);
  }).observe(document.querySelector('[data-hero-call]'));

  // Služba v strede obrazovky je horúca, ostatné chladnú.
  const mid = { rootMargin: '-45% 0px -54% 0px' };
  const rowIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('hot', e.isIntersecting)), mid);
  $$('.row').forEach(r => rowIO.observe(r));

  // Aktívna položka v lište.
  const links = $$('.bar-nav a');
  const secIO = new IntersectionObserver(es => es.forEach(e => {
    const a = links.find(l => l.hash === '#' + e.target.id);
    if (e.isIntersecting) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }), mid);
  links.forEach(l => secIO.observe(document.querySelector(l.hash)));

  // Menu na mobile sa po kliknutí na odkaz zavrie.
  const menu = document.getElementById('menu');
  $$('a', menu).forEach(a => a.addEventListener('click', () => menu.hidePopover?.()));

  // Kopírovanie e-mailu
  const status = document.querySelector('[data-status]');
  if (navigator.clipboard) $$('[data-copy]').forEach(b => {
    const label = b.textContent;
    b.hidden = false;
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        b.textContent = 'E\u2011mail je skopírovaný';
      } catch {
        b.textContent = 'Nepodarilo sa, označte adresu ručne';
      }
      status.textContent = b.textContent;
      setTimeout(() => { b.textContent = label; status.textContent = ''; }, 2600);
    });
  });
})();
