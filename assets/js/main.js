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

  // Vzdialená sekcia: skok s krátkym prelínaním, aby sa nešlo cez celý rez. Blízka: plynulý posun.
  const go = (hash, behavior) => {
    const el = document.querySelector(hash);
    if (location.hash !== hash) history.pushState(null, '', hash);
    el.scrollIntoView({ behavior });
    // klávesnica a čítačka pokračujú od cieľovej sekcie
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  };
  $$('a[href^="#"]:not(.skip)').forEach(a => a.addEventListener('click', e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const away = Math.abs(document.querySelector(a.hash).getBoundingClientRect().top);
    e.preventDefault();
    if (calm) go(a.hash, 'instant');
    else if (away < innerHeight * 1.5) go(a.hash, 'smooth');
    else if (!document.startViewTransition) go(a.hash, 'instant');
    else document.startViewTransition(() => go(a.hash, 'instant')).ready.catch(() => {}); // rýchly ďalší klik preruší prelínanie
  }));

  // Kopírovanie e-mailu
  const status = document.querySelector('[data-status]');
  const say = (b, label, text) => {
    b.textContent = status.textContent = text;
    clearTimeout(b.t);
    b.t = setTimeout(() => { b.textContent = label; status.textContent = ''; }, 2600);
  };

  // Objednávka e-mailom: bez poštovej aplikácie mailto nič neurobí, preto výber možností.
  const order = document.querySelector('[data-order]');
  const ways = document.getElementById('order-ways');
  if (order && ways) {
    const mail = new URL(order.href);
    const to = mail.pathname;
    const part = k => decodeURIComponent((mail.search.match(new RegExp('[?&]' + k + '=([^&]*)')) || [])[1] || '');
    const subject = part('subject'), body = part('body');
    const q = o => Object.entries(o).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
    const way = n => ways.querySelector(`[data-way="${n}"]`);
    way('app').href = order.href;
    way('gmail').href = 'https://mail.google.com/mail/?' + q({ view: 'cm', fs: 1, to, su: subject, body });
    way('outlook').href = 'https://outlook.office.com/mail/deeplink/compose?' + q({ to, subject, body });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = order.className;
    btn.innerHTML = order.innerHTML + '<svg class="btn-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M2.5 5.5 8 11l5.5-5.5"/></svg>';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', ways.id);
    btn.addEventListener('click', () => {
      ways.hidden = !ways.hidden;
      btn.setAttribute('aria-expanded', String(!ways.hidden));
    });
    order.replaceWith(btn);

    const copy = way('copy'), label = copy.textContent;
    copy.addEventListener('click', async () => {
      const text = `Komu: ${to}\nPredmet: ${subject}\n\n${body.replace(/\r\n/g, '\n')}`;
      try {
        await navigator.clipboard.writeText(text);
        say(copy, label, 'Skopírované, vložte to do e‑mailu');
      } catch {
        say(copy, label, `Nepodarilo sa, napíšte na ${to}`);
      }
    });
  }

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
