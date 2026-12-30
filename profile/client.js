(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s),
    all = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement,
    cfg = JSON.parse($('#payload').textContent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storage = {
    get(k) {
      try {
        return localStorage.getItem('sudeep.' + k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('sudeep.' + k, v);
      } catch {}
    },
  };
  let mode = 0,
    paused = reduced.matches || storage.get('motion') === 'off',
    started = performance.now(),
    heroVisible = true;
  const face = $('#face'),
    point = { x: -1000, y: -1000 },
    tint = ['#ff6253', '#ad82ff', '#64e3af', '#ffae52'];
  const rand = (i) => Math.abs(Math.sin(i * 123.4567 + 78.233) * 45291.321) % 1;
  const tau = Math.PI * 2,
    clamp = (v) => Math.max(0, Math.min(1, v)),
    ease = (v) => 1 - (1 - clamp(v)) ** 3;
  const swatches = {
    dark: ['#84161a', '#b32b27', '#e33831', '#f9584b', '#ff7e6a', '#ffac97', '#ffdbca'],
    light: ['#650d10', '#902421', '#b12821', '#de4132', '#ef6355', '#ff907a', '#ffc4a9'],
  };
  function fit(el, width, height) {
    const d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(el.clientWidth * d),
      h = Math.round(el.clientHeight * d);
    if (!w || !h) return;
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    const ctx = el.getContext('2d');
    ctx.resetTransform();
    ctx.clearRect(0, 0, w, h);
    const k = Math.min(w / width, h / height);
    ctx.setTransform(k, 0, 0, k, (w - width * k) / 2, (h - height * k) / 2);
    return ctx;
  }
  const cells = cfg.pixels
    .map((b, i) => {
      const x = ((i % 40) - 19.5) * 10.3,
        y = (Math.floor(i / 40) - 19.5) * 10.3;
      return {
        v: b,
        i,
        x,
        y,
        level: [45, 93, 136, 168, 197, 219].filter((t) => b >= t).length,
        delay: 0.12 + (x + 180) * 0.0008 + (y + 205) * 0.0009 + rand(i) * 0.43,
      };
    })
    .filter((p) => p.v < cfg.cut);
  const dust = [];
  for (let y = -21; y <= 21; y++)
    for (let x = -29; x <= 29; x++) {
      const i = 100 + x + y * 64,
        p = rand(i),
        dx = x * 10.3 + 5.15,
        dy = y * 10.3 + 5.15;
      if (p < 0.32 || (Math.abs(dx) < 130 && Math.abs(dy) < 180)) continue;
      dust.push({ dx, dy, i, p, weight: clamp(1 - ((Math.abs(dx) / 304) ** 4 + (Math.abs(dy) / 224) ** 8)) });
    }
  function portrait(now) {
    const g = fit(face, 600, 470);
    if (!g) return;
    const palette = swatches[root.dataset.theme],
      t = paused ? 5 : (now - started) / 1000;
    const loop = t % 12;
    const frameTime = loop < 11.4 ? loop : (12 - loop) * 2.55;
    const drift = paused ? 0 : now * 0.001;
    const dark = root.dataset.theme === 'dark';
    g.translate(300, 235);
    for (const d of dust) {
      const warp = Math.sin(d.dx * 0.023 + drift * 1.2 + Math.cos(d.dy * 0.02)),
        v = rand(7 * d.i);
      const pulse = paused ? 0 : clamp(1 - Math.hypot(point.x - d.dx, point.y - d.dy) / 78);
      const length = (v > 0.94 ? 6.3 : v > 0.78 ? 3.6 : 1.7) + pulse * 3;
      g.globalAlpha =
        clamp((0.15 + (0.5 + 0.5 * warp) * d.p * 0.55) * d.weight * (v > 0.91 ? 1 : 0.55) + pulse * 0.65) *
        (dark ? 1 : 0.83);
      g.fillStyle = v > 0.95 ? palette[3] : v > 0.72 ? palette[1] : dark ? '#a4423c' : '#cc7468';
      g.fillRect(d.dx - length / 2, d.dy - length / 2 + (v > 0.96 ? warp * 5 : 0), length, length);
    }
    g.font = 'bold 11.7px Mono,monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const p of cells) {
      const wave = ease((frameTime - p.delay * 0.64 + 0.1) / 0.83);
      const near = paused ? 0 : clamp(1 - Math.hypot(p.x - point.x, p.y - point.y) / 90);
      const pulse = clamp(1 - Math.abs(p.x * 0.56 + p.y + 325 - (loop - 1.35) * 390) / 52);
      const move = (1 - wave) * (rand(p.i * 3) * 1.8 - 1);
      const x = p.x + (rand(p.i + 22) - 0.5) * (1 - wave) * 200 + near * (p.x - point.x) * 0.17;
      const y = p.y + move * 168 + near * (p.y - point.y) * 0.17;
      const size = (8.45 + rand(p.i) * 0.48) * (0.32 + 0.68 * wave) * (1 + near * 0.07);
      const level = Math.min(6, p.level + Math.round(near * 1.7 + pulse * 1.5));
      g.fillStyle = palette[level];
      g.globalAlpha = (0.09 + 0.91 * wave) * (0.955 + 0.045 * Math.sin(p.i + drift * 2));
      if (mode === 2) {
        g.fillText(['+', 'o', 'x', '%', '#', '&', '@'][level], x, y);
      } else {
        g.beginPath();
        if (mode === 0) g.roundRect(x - size / 2, y - size / 2, size, size, 1.35);
        else g.arc(x, y, size * (0.35 + 0.027 * level), 0, tau);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  function setMode(value) {
    mode = value;
    started = performance.now();
    all('[data-mode]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === mode)));
    portrait(started);
  }
  all('[data-mode]').forEach((b) => (b.onclick = () => setMode(+b.dataset.mode)));
  $('.again').onclick = () => setMode(mode);
  face.onpointermove = (ev) => {
    const r = face.getBoundingClientRect(),
      k = Math.min(r.width / 600, r.height / 470);
    point.x = (ev.clientX - r.left - r.width / 2) / k;
    point.y = (ev.clientY - r.top - r.height / 2) / k;
  };
  face.onpointerleave = () => (point.x = point.y = -1000);
  function theme(key) {
    root.dataset.theme = key;
    $('.theme').setAttribute('aria-label', key === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    portrait(performance.now());
  }
  theme(storage.get('theme') === 'light' ? 'light' : 'dark');
  $('.theme').onclick = () => {
    theme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    storage.set('theme', root.dataset.theme);
  };
  const toggle = $('.mobile'),
    nav = $('nav');
  function menu(on) {
    toggle.setAttribute('aria-expanded', String(on));
    nav.classList.toggle('open', on);
  }
  toggle.onclick = () => menu(!nav.classList.contains('open'));
  document.addEventListener('click', (ev) => {
    if (!toggle.contains(ev.target)) menu(false);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && nav.classList.contains('open')) {
      menu(false);
      toggle.focus();
    }
  });
  const anchors = all('nav a');
  function sections() {
    const threshold = innerHeight * 0.31;
    let active =
      anchors.filter((a) => $(a.hash).getBoundingClientRect().top < threshold).at(-1) || anchors[0];
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 8) active = anchors.at(-1);
    for (const a of anchors) {
      a.classList.toggle('active', a === active);
      if (a === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', sections, { passive: true });
  sections();
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: cfg.tz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'short',
  });
  function tick() {
    const now = new Date();
    $('#clock').dateTime = now.toISOString();
    $('#clock').textContent = clock.format(now).replace(/GMT\+5:30/, 'IST');
  }
  tick();
  setInterval(tick, 15000);
  const read = $('#readme'),
    reader = $('.reader');
  function makeReader() {
    reader.replaceChildren(readerSource.cloneNode(true));
    all('a', reader).forEach((a) => {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    if (paused)
      for (const img of all('img', reader)) {
        const svg = atob(img.src.split(',')[1]).replace(/<\/style>/, '*{animation:none!important}</style>');
        img.src = 'data:image/svg+xml;base64,' + btoa(svg);
      }
  }
  const readerSource = $('#readSource').content;
  for (const b of all('[data-open]')) {
    b.onclick = () => {
      const dlg = document.getElementById(b.dataset.open);
      if (dlg === read) makeReader();
      dlg.showModal();
      dlg.scrollTop = 0;
      cancelAnimationFrame(raf);
    };
  }
  for (const d of all('dialog')) {
    $('.close', d).onclick = () => d.close();
    d.addEventListener('click', (ev) => {
      if (ev.target === d) {
        const b = d.getBoundingClientRect();
        if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom)
          d.close();
      }
    });
    d.onclose = () => {
      if (d === read) reader.replaceChildren();
      syncMotion();
    };
  }
  let timeout;
  for (const b of all('.copy'))
    b.onclick = async () => {
      const mail = $('.email', b.parentElement);
      let status = 'Email address copied';
      try {
        await navigator.clipboard.writeText(mail.textContent);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(mail);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        try {
          if (!document.execCommand('copy')) throw Error();
          getSelection().removeAllRanges();
        } catch {
          status = 'Email selected. Use Copy on your device.';
        }
      }
      const out = b.closest('dialog')?.querySelector('output') || $('#toast');
      clearTimeout(timeout);
      all('#toast,#contact output').forEach((o) => (o.textContent = ''));
      out.textContent = status;
      timeout = setTimeout(() => (out.textContent = ''), 2600);
    };
  const work = $('.works');
  function listMode(v) {
    work.classList.toggle('list', v === 'list');
    all('[data-view]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.view === v)));
    if (v === 'grid') artFrames.forEach((item) => art(item, 0));
  }
  all('[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        listMode(b.dataset.view);
        storage.set('view', b.dataset.view);
      }),
  );
  function calendar() {
    const grid = $('#year'),
      hint = $('#dayTip'),
      dateFmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    const offset = new Date(cfg.days[0].date).getUTCDay(),
      max = Math.max(...cfg.days.map((x) => x.count), 1);
    const cols = Math.ceil((offset + cfg.days.length) / 7);
    grid.style.gridTemplateColumns = '32px repeat(' + cols + ',minmax(0,1fr))';
    let last = -10;
    const label = (str, x, y) => {
      let node = document.createElement('span');
      node.style.gridColumn = x;
      node.style.gridRow = y;
      node.textContent = str;
      grid.append(node);
    };
    ['Mon', 'Wed', 'Fri'].forEach((s, i) => label(s, 1, 3 + i * 2));
    const days = [];
    cfg.days.forEach(({ date, count }, i) => {
      const x = Math.floor((offset + i) / 7) + 2,
        y = ((offset + i) % 7) + 2,
        stamp = new Date(date);
      if (date.endsWith('-01') && x - last >= 3 && x < cols) {
        label(dateFmt.format(stamp).slice(0, 3), x, 1);
        last = x;
      }
      const btn = document.createElement('button');
      days.push(btn);
      btn.style.gridColumn = x;
      btn.style.gridRow = y;
      btn.tabIndex = i === cfg.days.length - 1 ? 0 : -1;
      btn.style.setProperty('--k', x * 0.66 + y * 0.5);
      btn.dataset.n = count === 0 ? 0 : Math.min(4, Math.ceil((count / max) * 4));
      const best = cfg.longest.includes(date);
      btn.classList.toggle('best', best);
      const text =
        dateFmt.format(stamp) +
        ' · ' +
        count +
        ' contribution' +
        (count === 1 ? '' : 's') +
        (best ? ' · Longest streak' : '');
      btn.setAttribute('aria-label', text);
      btn.onpointerenter =
        btn.onfocus =
        btn.onclick =
          () => {
            hint.textContent = text;
          };
      btn.onkeydown = (ev) => {
        const step = {
          ArrowRight: 7,
          ArrowLeft: -7,
          ArrowUp: -1,
          ArrowDown: 1,
          Home: -i,
          End: cfg.days.length - 1 - i,
        }[ev.key];
        if (step === undefined) return;
        ev.preventDefault();
        const el = days[Math.max(0, Math.min(days.length - 1, i + step))];
        days.forEach((p) => (p.tabIndex = -1));
        el.tabIndex = 0;
        el.focus();
      };
      grid.append(btn);
    });
    const scroll = $('#chartScroll');
    scroll.scrollLeft = scroll.scrollWidth;
  }
  calendar();
  all('.squares i').forEach((v, i) => v.style.setProperty('--k', i * 0.3));
  const revealed = new IntersectionObserver(
    (list) =>
      list.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          target.classList.add('entered');
          revealed.unobserve(target);
        }
      }),
    { threshold: 0.07 },
  );
  all('.reveal').forEach((el) => revealed.observe(el));

  // Procedural cover illustrations. Each uses the same screen-space grid as the portrait.
  const artFrames = all('[data-art]').map((el, i) => ({ el, i, visible: false }));
  const watches = new IntersectionObserver(
    (list) =>
      list.forEach(({ target, isIntersecting }) => {
        if (target === face) heroVisible = isIntersecting;
        else artFrames.find((o) => o.el === target).visible = isIntersecting;
      }),
    { rootMargin: '60px' },
  );
  watches.observe(face);
  artFrames.forEach((o) => watches.observe(o.el));
  function art({ el, i }, t) {
    const g = fit(el, 600, 270);
    if (!g) return;
    const col = tint[i % 4];
    const glow = g.createRadialGradient(335, 145, 0, 335, 145, 290);
    glow.addColorStop(0, col + '32');
    glow.addColorStop(0.65, col + '0B');
    glow.addColorStop(1, col + '00');
    g.fillStyle = glow;
    g.fillRect(-100, -90, 800, 450);
    const dot = (x, y, w, c) => {
      g.fillStyle = c;
      g.fillRect(x - w / 2, y - w / 2, w, w);
    };
    const line = (pts, c, w = 1) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      pts.forEach(([x, y], ix) => (ix ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    for (let x = -20; x < 630; x += 17) for (let y = -20; y < 330; y += 17) dot(x, y, 1.35, col + '4a');
    if (el.dataset.art === 'signal') {
      for (let j = 0; j < 39; j++) {
        let pts = [];
        const phase = j / 38;
        for (let k = -8; k <= 110; k++) {
          const x = k * 6,
            pos = x - 255 - phase * 107;
          const env = Math.exp(-(pos * pos) / 26000);
          const y =
            111 +
            phase * 76 +
            Math.sin(x * 0.011 + t * 0.7) * 12 +
            env *
              (72 * Math.sin(pos * 0.041 + t * 0.9 + phase * 1.35) -
                34 * Math.cos(pos * 0.069 + phase * 1.9 + t * 0.45));
          pts.push([x, y]);
        }
        const a = 0.13 + 0.6 * (1 - phase) + 0.08 * Math.sin(t + j);
        line(
          pts,
          'rgba(255,' + Math.round(75 + 50 * (1 - phase)) + ',81,' + a + ')',
          j % 6 === 0 ? 1.55 : 0.87,
        );
        if (j % 3 === 0) {
          const p = pts[Math.floor(50 + 28 * Math.sin(t * 0.57 + j * 1.1))];
          dot(...p, 4.8, '#ffada6');
        }
      }
      line(
        [
          [0, 150],
          [600, 150],
        ],
        col + '31',
      );
    } else if (el.dataset.art === 'route') {
      const iso = (u, v, h = 0) => [302 + (u - v) * 33, 144 + (u + v) * 15 - h];
      for (let i = -15; i < 16; i++) {
        line([iso(i, -18), iso(i, 18)], col + '25');
        line([iso(-18, i), iso(18, i)], col + '25');
      }
      const path = [
        [-8, 1],
        [-4, 1],
        [-4, -2],
        [0, -2],
        [0, 2],
        [3, 2],
        [3, -3],
        [7, -3],
      ];
      const nodes = path.map(([u, v]) => iso(u, v, 5));
      line(nodes, col + '3c', 9);
      line(nodes, '#ac86ff', 1.9);
      for (let k = 0; k < path.length; k++) {
        const [u, v] = path[k],
          size = k === 4 || k === 3 ? 1.08 : 0.66;
        const z = 22 + 13 * Math.sin(t + k * 1.6) + (k === 3 ? 33 : 0);
        const tile = (h) =>
          [
            [u - size, v - size],
            [u + size, v - size],
            [u + size, v + size],
            [u - size, v + size],
            [u - size, v - size],
          ].map(([a, b]) => iso(a, b, h));
        for (let h = 0; h < z; h += 5) line(tile(h), col + '77', 1.2);
        const cap = tile(z);
        line(cap, '#c9adff', 1.6);
        g.fillStyle = k === 3 ? '#9360ec' : '#34255b';
        g.fill();
        dot(...iso(u, v, z), 8, '#f1e4ff');
      }
      const progress = (t * 0.75) % 7,
        a = Math.floor(progress),
        f = progress - a;
      const [x, y] = nodes[a];
      dot(x + (nodes[a + 1][0] - x) * f, y + (nodes[a + 1][1] - y) * f, 7, '#fff');
    } else if (el.dataset.art === 'leaf') {
      const leaf = (x0, y0, angle, len, width) => {
        const point = (a, b) => [
          x0 + Math.cos(angle) * a - Math.sin(angle) * b,
          y0 + Math.sin(angle) * a + Math.cos(angle) * b,
        ];
        for (let j = -24; j <= 24; j++) {
          const pts = [];
          for (let q = 0; q <= 46; q++) {
            const u = q / 46,
              b =
                Math.sin(Math.PI * u) *
                (width * (j / 24) + 10 * Math.sin(t * 0.75 + u * 3)) *
                Math.pow(0.5 + u, 0.3);
            pts.push(point(u * len, b));
          }
          line(pts, j === 0 ? '#cdfec7' : j % 6 === 0 ? '#70ecbd' : '#47d89f6b', j === 0 ? 2 : 0.82);
          if (j % 5 === 0) dot(...pts[Math.floor(23 + 17 * Math.sin(j + t * 0.7))], 4, '#d4ffb0');
        }
      };
      for (let j = 0; j < 6; j++) {
        g.beginPath();
        g.ellipse(291, 236, 73 + j * 28, 10 + j * 5, 0, 0, tau);
        g.strokeStyle = col + '3e';
        g.lineWidth = 1;
        g.stroke();
      }
      line(
        [
          [287, 236],
          [287, 170],
          [310, 111],
        ],
        col,
        3,
      );
      leaf(288, 175, -2.66 + Math.sin(t) * 0.027, 157, 36);
      leaf(291, 164, -0.55 + 0.03 * Math.cos(t), 221, 52);
      leaf(297, 139, -1.8, 118, 24);
    } else {
      const iso = (u, v, h) => [300 + (u - v) * 15.8, 207 + (u + v) * 6.4 - h];
      for (let x = -9; x <= 9; x++)
        for (let y = -5; y <= 5; y++) {
          const z = Math.max(
            1,
            Math.round(
              18 * Math.exp(-((x - 2 * Math.sin(t * 0.6)) ** 2 / 25 + (y * y) / 7)) +
                0.8 * Math.sin(x + y + t),
            ),
          );
          for (let j = 0; j < z; j++) {
            const [px, py] = iso(x, y, j * 8);
            const diamond = [
              [px, py - 5.7],
              [px + 13.6, py],
              [px, py + 5.7],
              [px - 13.6, py],
              [px, py - 5.7],
            ];
            line(diamond, j === z - 1 ? '#ffce85' : '#ea8935', 0.9);
            g.fillStyle = j === z - 1 ? 'rgb(255,' + (135 + z * 4) + ',' + (33 + z * 5) + ')' : '#442517';
            g.fill();
          }
        }
    }
  }
  function paintStill() {
    portrait(performance.now());
    artFrames.forEach((o) => art(o, 0));
  }
  let last = 0,
    raf;
  function live(now) {
    if (paused || document.hidden || document.querySelector('dialog[open]')) return;
    raf = requestAnimationFrame(live);
    if (now - last < 41) return;
    last = now;
    if (heroVisible) portrait(now);
    for (const o of artFrames) if (o.visible) art(o, now / 1000);
  }
  function syncMotion() {
    cancelAnimationFrame(raf);
    root.classList.toggle('paused', paused);
    $('.motion').title = paused ? 'Play animations' : 'Pause animations';
    $('.motion').setAttribute('aria-label', $('.motion').title);
    $('.again').disabled = paused;
    paintStill();
    if (!paused) raf = requestAnimationFrame(live);
  }
  $('.motion').onclick = () => {
    paused = !paused;
    storage.set('motion', paused ? 'off' : 'on');
    if (!paused) started = performance.now();
    syncMotion();
  };
  reduced.addEventListener('change', () => {
    paused = reduced.matches || storage.get('motion') === 'off';
    syncMotion();
  });
  document.addEventListener('visibilitychange', syncMotion);
  new ResizeObserver(() => {
    paintStill();
    sections();
  }).observe($('.shell.hero'));
  window.addEventListener('resize', () => {
    if (innerWidth > 830) menu(false);
    paintStill();
  });
  listMode(storage.get('view') === 'list' ? 'list' : 'grid');
  syncMotion();
})();
