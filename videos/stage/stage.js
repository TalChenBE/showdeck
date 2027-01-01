/* The stage's controls. The studio (lib/studio.ts) calls these through Playwright. */
const $ = (id) => document.getElementById(id);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const animate = (ms, draw) =>
  new Promise((done) => {
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      draw(t);
      if (t < 1) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const inlineCode = (s) => escape(s).replace(/`([^`]+)`/g, '<code>$1</code>');

const cursor = { x: 960, y: 1000 };

/** Draws highlighted tokens ([text, color] pairs), without the characters in [hideFrom, hideTo). */
function draw(tokens, hideFrom, hideTo, caret) {
  const lines = [''];
  let at = 0;
  const caretHtml = '<span class="caret"></span>';
  const push = (text, color) => {
    text.split('\n').forEach((part, i) => {
      if (i > 0) lines.push('');
      if (part) lines[lines.length - 1] += `<span style="color:${color}">${escape(part)}</span>`;
    });
  };
  let caretLine = -1;
  const placeCaret = () => {
    lines[lines.length - 1] += caretHtml;
    caretLine = lines.length - 1;
  };
  for (const [text, color] of tokens) {
    const end = at + text.length;
    if (caret && hideFrom >= at && hideFrom < end) {
      push(text.slice(0, hideFrom - at), color);
      placeCaret();
      push(text.slice(Math.min(text.length, Math.max(hideFrom, hideTo) - at)), color);
    } else if (end <= hideFrom || at >= hideTo) push(text, color);
    else push(text.slice(Math.max(0, hideTo - at)), color);
    at = end;
  }
  if (caret && caretLine < 0) placeCaret();
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  const code = $('code');
  code.innerHTML = lines.map((l, i) => `<span class="line" data-n="${i + 1}">${l}</span>`).join('');
  if (caretLine >= 0) {
    const line = code.children[Math.min(caretLine, code.children.length - 1)];
    const bottom = line.offsetTop + line.offsetHeight + 90;
    if (bottom > code.scrollTop + code.clientHeight) code.scrollTop = bottom - code.clientHeight;
    if (line.offsetTop < code.scrollTop + 40) code.scrollTop = Math.max(0, line.offsetTop - 120);
  }
}

window.stage = {
  episode(title, chapters) {
    $('episode').textContent = title;
    $('chapters').innerHTML = chapters.map((c) => `<li>${escape(c)}</li>`).join('');
  },
  chapter(index) {
    [...$('chapters').children].forEach((li, i) => {
      li.className = i === index ? 'now' : i < index ? 'done' : '';
    });
  },
  caption(text) {
    $('caption').innerHTML = inlineCode(text);
  },
  mode(mode, left) {
    // Windows slide to their new place, except from and to a card: then they only fade.
    document.body.classList.toggle('jump', document.body.dataset.mode === 'card');
    if (mode !== 'card') document.body.dataset.place = mode;
    document.body.dataset.mode = mode;
    if (left) document.body.dataset.left = left;
    if (mode === 'split' || mode === 'browser') {
      // The page lays out at `width` CSS pixels and is scaled to fill the window.
      const [pane, width] = mode === 'browser' ? [1800, 1300] : [930, 810];
      const scale = pane / width;
      Object.assign($('site').style, {
        width: `${width}px`,
        height: `${Math.ceil(826 / scale)}px`,
        transform: `scale(${scale})`,
      });
    }
  },
  card(html) {
    $('card').innerHTML = html;
  },
  step(n) {
    $('card')
      .querySelectorAll('.step')
      .forEach((el, i) => el.classList.toggle('on', i < n));
  },
  open(url) {
    $('site').src = url;
  },
  address(url) {
    $('address').textContent = url;
  },
  tree(rows) {
    $('tree').innerHTML = rows
      .map(
        (r) =>
          `<div class="${r.state}" style="padding-left:${16 + r.depth * 16}px">${r.dir ? '▾ ' : ''}${escape(r.name)}</div>`,
      )
      .join('');
  },
  file(title, tokens) {
    $('left-title').textContent = title;
    $('code').className = '';
    $('code').scrollTop = 0;
    draw(tokens, Infinity, Infinity, false);
  },
  async type(tokens, from, to, ms) {
    $('code').className = '';
    await animate(ms, (t) => draw(tokens, Math.round(from + (to - from) * t), to, true));
  },
  focus(from, to) {
    const code = $('code');
    code.className = from ? 'focus' : '';
    if (!from) return;
    [...code.children].forEach((l, i) => l.classList.toggle('hot', i + 1 >= from && i + 1 <= to));
    const line = code.children[from - 1];
    if (
      line.offsetTop + 200 > code.scrollTop + code.clientHeight ||
      line.offsetTop < code.scrollTop
    )
      code.scrollTo({ top: Math.max(0, line.offsetTop - 200), behavior: 'smooth' });
  },
  saved() {
    $('saved').className = 'on';
    setTimeout(() => ($('saved').className = ''), 1300);
  },
  terminalTitle(title) {
    $('left-title').textContent = title;
  },
  async command(text, ms) {
    const term = $('terminal');
    term.insertAdjacentHTML('beforeend', '<span class="prompt">$ </span><span class="cmd"></span>');
    const cmd = term.lastElementChild;
    await animate(ms, (t) => (cmd.textContent = text.slice(0, Math.round(text.length * t))));
    term.append('\n');
  },
  output(text) {
    const term = $('terminal');
    term.append(text);
    term.scrollTop = term.scrollHeight;
  },
  clear() {
    $('terminal').textContent = '';
  },
  async move(x, y, ms) {
    const from = { ...cursor };
    $('cursor').style.opacity = 1;
    await animate(ms, (t) => {
      const k = ease(t);
      cursor.x = from.x + (x - from.x) * k;
      cursor.y = from.y + (y - from.y) * k;
      $('cursor').style.transform = `translate(${cursor.x - 6}px, ${cursor.y - 3}px)`;
    });
  },
  ripple() {
    const r = document.createElement('div');
    r.className = 'ripple';
    r.style.left = `${cursor.x}px`;
    r.style.top = `${cursor.y}px`;
    document.body.append(r);
    setTimeout(() => r.remove(), 600);
  },
  hideCursor() {
    $('cursor').style.opacity = 0;
  },
  ring(box) {
    const ring = $('ring');
    ring.style.opacity = box ? 1 : 0;
    if (!box) return;
    // Stays inside the browser window, also for an element that continues below its edge.
    const pane = $('viewport').getBoundingClientRect();
    const left = Math.max(pane.left + 4, box.x - 10);
    const top = Math.max(pane.top + 4, box.y - 10);
    Object.assign(ring.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${Math.min(pane.right - 4, box.x + box.width + 10) - left}px`,
      height: `${Math.min(pane.bottom - 8, box.y + box.height + 10) - top}px`,
    });
  },
};
