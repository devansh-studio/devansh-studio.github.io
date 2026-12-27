{
const $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
// With reduced motion the track and the belt still follow the scroll; the zoom, bounces and printing wait for a yes.
let still = reduced;
try { if (localStorage.motion == 'on') still = false; } catch {}
const ease = t => t * t * (3 - 2 * t);
const NS = 'http://www.w3.org/2000/svg';

// Hero: every slip is a repeat job. Scrolling feeds them to the machine. [left %, top %, tilt, label]
const jobs = [[25, -8, -14, 'Copy to sheet'], [47, -3, 9, 'Send invoice'], [88, 4, 12, 'Match totals'], [53, 66, -8, 'Fix the CSV'],
  [4, 76, 10, 'Remind client'], [90, 60, -12, 'Post update'], [24, 80, -6, 'Daily report'], [73, 78, 14, 'Back up'],
  // Wide screens only:
  [60, 10, -9, 'Merge files'], [59, 40, 8, 'Export data'], [8, -6, 7, 'Sort emails'], [84, 82, -7, 'Update chart']];
$('slips').innerHTML = jobs.map(([x, y, , t]) =>
  `<div class="slip" style="left:${x}%;top:${y}%"><svg viewBox="0 0 80 100"><use href="#slip"/></svg><span>${t}</span></div>`).join('');
const slips = [...$('slips').children];

// Ride: one slip on a track with four stops.
const rail = $('rail'), length = rail.getTotalLength(), at = [.13, .36, .63, .93];
$('done').setAttribute('d', rail.getAttribute('d'));
$('done').style.strokeDasharray = length;
const icons = ['M-10 -7h20v14h-20zM-10 -7l10 8 10-8', 'M6 6l7 7M7 -2a8 8 0 1 1-16 0a8 8 0 1 1 16 0', 'M-9 1l6 7 12-15', 'M-7 11v-22l16 6-16 6'];
$('stops').innerHTML = at.map((t, i) => {
  const p = rail.getPointAtLength(t * length);
  return `<g transform="translate(${p.x} ${p.y})"><circle class="st" r="23" fill="#7a4dff" stroke="#241033" stroke-width="5"/><path d="${icons[i]}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><text y="43">${['Arrives', 'Checked', 'Your OK', 'Delivered'][i]}</text></g>`;
}).join('');
const stops = [...$('stops').children], says = [...$('say').children], marks = [...$('marks').children];

// Dashboard bars.
const heights = [70, 105, 88, 140, 120, 175, 205];
$('bars').innerHTML = heights.map((h, i) =>
  `<rect x="${48 + i * 45}" y="${250 - h}" width="32" height="${h}" rx="6" fill="${i == 6 ? '#ff5a3c' : '#7a4dff'}" style="transform-origin:0 250px"/>`).join('');
const cards = [...document.querySelectorAll('.card')], pops = [...document.querySelectorAll('.pop')], cogs = [...document.querySelectorAll('.cog')], dups = [...document.querySelectorAll('.dup')];
pops.forEach(g => { g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center'; });

// Air: curved streams that run into the mouth while the machine is pulling, and back out when you scroll up.
const air = $('air');
let airFor = '', flows = [], way = 1, lastY = scrollY, turnOf = [], step = .04;
function heading() {
  if (Math.abs(scrollY - lastY) < 2) return;
  const now = scrollY > lastY ? 1 : -1;
  lastY = scrollY;
  if (now != way) { way = now; flows.forEach(f => f.playbackRate = way); }
}
function streams(W, H) {
  if (airFor == W + 'x' + H) return;
  airFor = W + 'x' + H;
  // The slip nearest the mouth goes in first.
  const gap = slips.map((el, i) => el.offsetWidth ? Math.hypot(jobs[i][0] / 100 * W + el.offsetWidth / 2 - W / 2, jobs[i][1] / 100 * H + el.offsetHeight / 2 - H + 60) : 1e6);
  turnOf = gap.map(g => gap.filter(o => o < g).length);
  step = .28 / (gap.filter(g => g < 1e6).length - 1);
  const w = Math.min(560, W * .78), top = H - w * .2, wide = Math.min(W * .56, 640), n = W < 700 ? 8 : 12;
  air.innerHTML = [...Array(n)].map((_, i) => {
    const side = i % 2 ? 1 : -1, k = (Math.floor(i / 2) + .5) / (n / 2);   // 0 in the middle, 1 at the edge
    const x = W / 2 + side * wide * (.25 + .75 * k), y = top - Math.min(H * .28, 215) * (1.05 - .8 * k);
    const end = W / 2 + side * w * (.04 + .26 * k), high = top - 40 - 90 * (1 - k);
    return `<path pathLength="1" stroke-width="${(5.5 - 2.5 * k).toFixed(1)}" style="--d:${.26 + (i % 3) * .07}" d="M${x} ${y}C${x - side * wide * .3} ${y - 14} ${end + side * 26} ${high} ${end} ${H}"/>`;
  }).join('');
  flows = [...air.children].map((path, i) => {
    const time = 800 + (i * 5 % 7) * 80, f = path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: time, iterations: Infinity });
    f.currentTime = time * (9999 + (i * 3 % 8) / 8);   // far from zero, so it can also run backwards
    f.playbackRate = way;
    return f;
  });
}
let stick = 60;
const pinned = () => {
  const h = $('hero').offsetHeight;
  root.style.setProperty('--hero', h + 'px');
  stick = parseFloat(getComputedStyle($('hero')).top) || 0;
};
// First the machine eats the slips, then it opens its mouth and you go in.
const inside = $('ride').querySelector('.wrap');
function hero(vh) {
  const box = $('hero').getBoundingClientRect(), W = box.width, H = box.height;
  const d = $('dive').getBoundingClientRect(), run = clamp((stick - d.top) / (d.height - H));
  const zoom = clamp((run - .54) / .36), open = ease(clamp((run - .06) / .12));
  const gone = clamp((run - .9) / .03), next = clamp((run - .93) / .06);
  $('hero').style.opacity = 1 - gone;
  $('hero').style.visibility = gone == 1 ? 'hidden' : '';
  // The track only appears once the machine has gone, and waits in place while it does.
  inside.style.opacity = next;
  inside.style.visibility = next ? '' : 'hidden';
  inside.style.transform = run < 1 ? `translateY(${60 - $('ride').getBoundingClientRect().top}px)` : '';
  const chew = run < .6 ? Math.abs(Math.sin(run * 42)) * .5 : 0;
  $('mouth').style.transform = `scaleY(${1 + open * (1.1 + chew) + ease(clamp(zoom * 2)) * 1.4})`;
  $('slot').style.transform = `scale(${1 + zoom ** 3 * Math.max(50, vh / 14)})`;
  const pull = ease(clamp((run - .05) / .08)) * (1 - ease(clamp((run - .54) / .06)));
  air.toggleAttribute('hidden', !pull);
  streams(W, H);
  heading();
  if (pull) air.style.opacity = pull * .85;
  slips.forEach((s, i) => {
    const t = ease(clamp((run - .1 - turnOf[i] * step) / .2)), [x, y, r] = jobs[i];
    const w = s.offsetWidth, dx = W / 2 - w / 2 - x / 100 * W, dy = H - 110 - y / 100 * H;
    s.style.transform = `translate(${dx * t}px,${dy * t - Math.sin(t * Math.PI) * 90}px) rotate(${r + t * 340}deg) scale(${1 - t * .72})`;
    s.style.opacity = t > .97 ? 0 : 1;
  });
}
function ride(vh) {
  const box = $('ride').getBoundingClientRect(), t = clamp(-(box.top - 60) / (box.height - vh + 60));
  // Rest a while at each stop.
  const n = at.length, seg = clamp(t * 1.02) * n, k = Math.min(n - 1, Math.floor(seg)), from = k ? at[k - 1] : 0;
  const pos = from + (at[k] - from) * ease(clamp((seg - k) / .55));
  const p = rail.getPointAtLength(pos * length), q = rail.getPointAtLength(Math.min(length, pos * length + 2));
  const moving = clamp((seg - k) / .55) < 1, tilt = moving && !still ? clamp(q.x - p.x, -1, 1) * 9 : 0;
  $('rider').setAttribute('transform', `translate(${p.x} ${p.y - 20 - (moving && !still ? Math.abs(Math.sin(pos * 60)) * 7 : 0)}) rotate(${tilt})`);
  $('done').style.strokeDashoffset = length * (1 - pos);
  const reached = i => pos >= at[i] - .015;
  stops.forEach((g, i) => g.classList.toggle('on', reached(i)));
  says.forEach((d, i) => d.classList.toggle('on', i == k));
  marks.forEach((m, i) => m.style.opacity = +reached(i));
}
function show(vh) {
  const p = cards.map(c => { const b = c.querySelector('.art').getBoundingClientRect(); return clamp((vh * .95 - b.top) / (vh * .6)); });
  const of = g => p[cards.indexOf(g.closest('.card'))];
  pops.forEach((g, i) => g.style.transform = `scale(${ease(clamp(of(g) * 3 - i * .8))})`);
  dups.forEach((g, i) => { const t = ease(clamp(of(g) * 2.4 - 1 - i * .25)); g.style.transform = `translateX(${t * 420}px)`; g.style.opacity = 1 - t; });
  [...$('bars').children].forEach((b, i) => b.style.transform = `scaleY(${ease(clamp(of($('bars')) * 2 - i * .14))})`);
  cogs.forEach((c, i) => c.style.transform = `rotate(${scrollY * (i ? -.3 : .3)}deg)`);
  const h = ease(of($('hop')));
  $('hop').setAttribute('transform', `translate(${80 + 240 * h} ${130 - Math.sin(h * Math.PI) * 70}) rotate(${h * 360 - 0} 0 -58)`);
}
function belt(vh) {
  const b = $('belt'), box = $('made').getBoundingClientRect(), t = clamp((40 - box.top) / (box.height - vh));
  b.style.transform = `translateX(${-Math.max(0, b.scrollWidth - innerWidth + 24) * t}px)`;
  if (!still) $('wave').style.transform = `rotate(${Math.sin(scrollY / 60) * 9}deg)`;
}
// Sections are sheets of paper: each one slides over the last with a torn edge.
const sheets = [...document.querySelectorAll('main>section')], insides = sheets.map(x => x.querySelector('.pin') || x.querySelector('.wrap'));
const edges = sheets.map((x, i) => { if (!i) return; const e = document.createElement('div'); e.className = 'edge'; x.prepend(e); return e; });
function turn(vh) {
  const boxes = sheets.map(x => x.getBoundingClientRect());
  boxes.forEach((b, i) => {
    if (i < sheets.length - 1) {
      const c = clamp((vh - b.bottom) / vh);
      insides[i].style.transform = c > 0 && c < 1 ? `translateY(${c * vh * .3}px)` : '';
    }
    if (i && b.top > -60 && b.top < vh + 60) {
      const c = clamp((vh - b.top) / vh);
      edges[i].style.transform = `translateX(${(c - .5) * (i % 2 ? 220 : -220)}px) scaleY(${.35 + Math.sin(c * Math.PI) * .9})`;
    }
  });
}
let queued = false;
function draw() { queued = false; const vh = innerHeight; if (!still) { hero(vh); show(vh); turn(vh); } ride(vh); belt(vh); }
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
// Headlines print word by word.
let printed = false;
function print() {
  if (printed) return;
  printed = true;
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    e.target.classList.contains('big') ? roll(e.target) : e.target.classList.add('in');
  }), { threshold: .3 });
  document.querySelectorAll('h1,h2').forEach(h => {
    const words = h.textContent.split(' ');
    h.textContent = '';
    words.forEach((t, n) => {
      const w = document.createElement('span'), i = document.createElement('i');
      w.className = 'w'; i.style.setProperty('--n', n); i.textContent = t; w.append(i); h.append(w, ' ');
    });
    h.classList.add('print'); seen.observe(h);
  });
  document.querySelectorAll('.card .big').forEach(b => seen.observe(b));
}
// Prices roll like a counter and settle from left to right.
function roll(b) {
  const text = b.textContent, start = performance.now();
  b.style.fontVariantNumeric = 'tabular-nums';
  (function step(now) {
    const fixed = clamp((now - start) / 800) * text.length;
    b.textContent = [...text].map((c, i) => i < fixed || !/\d/.test(c) ? c : Math.floor(Math.random() * 10)).join('');
    if (fixed < text.length) requestAnimationFrame(step);
  })(start);
}

// The shelf.
const time = () => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(new Date());
const tells = [() => 'I run my own small servers at home. That is where I learned what breaks at night.',
  () => `It's ${time()} for me right now, in India.`,
  () => 'Python is my first choice. n8n when you want to see and change the steps yourself.',
  () => "I'm always taking a course. Right now it's about AI."];
const things = [...$('shelf').children];
const tell = n => { $('told').textContent = tells[n](); things.forEach((b, i) => b.setAttribute('aria-pressed', i == n)); };
things.forEach((b, i) => b.onclick = () => tell(i));
tell(0);
{
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(new Date()).split(':').map(Number);
  $('hh').setAttribute('transform', `rotate(${(h % 12) * 30 + m / 2} 60 68)`);
  $('mm').setAttribute('transform', `rotate(${m * 6} 60 68)`);
}

// Projects: ride past on the belt, or read the notes.
const made = $('made'), ways = [...made.querySelectorAll('.switch button')];
ways.forEach((b, i) => b.onclick = () => {
  ways.forEach((w, j) => w.setAttribute('aria-pressed', i == j));
  made.classList.toggle('notes', i == 1);
  scrollTo({ top: made.getBoundingClientRect().top + scrollY - 59, behavior: 'instant' });
  draw();
});

function motion() {
  root.classList.toggle('js', !still);
  root.classList.toggle('calm', still);
  if (still) {
    for (const id of ['hero', 'mouth', 'slot', 'wave']) $(id).removeAttribute('style');
    inside.removeAttribute('style');
    slips.forEach((s, i) => { s.style.transform = `rotate(${jobs[i][2]}deg)`; s.style.opacity = 1; });
    dups.forEach(g => g.removeAttribute('style'));
    [...pops, ...$('bars').children, ...cogs, ...insides, ...edges.slice(1)].forEach(g => g.style.transform = '');
    $('hop').setAttribute('transform', 'translate(200 130)');
  } else print();
  pinned(); draw();
}
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', () => { pinned(); ask(); });
document.fonts.ready.then(() => { pinned(); ask(); });
motion();
if (reduced) {
  const b = $('motion'), name = () => b.textContent = still ? 'Turn on full motion' : 'Reduce motion';
  b.hidden = false; name();
  b.onclick = () => {
    still = !still;
    try { localStorage.motion = still ? 'off' : 'on'; } catch {}
    motion(); name();
  };
}

// The bot message answers back.
const card = $('ask'), first = card.innerHTML;
let timer;
card.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const yes = b.textContent == 'Approve';
  card.innerHTML = `<b>${yes ? 'Sent to 12 clients' : 'Kept for later'}</b><span>${yes ? 'That took you one tap.' : "Nothing was sent. I'll ask again tomorrow."}</span>`;
  clearTimeout(timer);
  timer = setTimeout(() => card.innerHTML = first, 4000);
});

// Time calculator.
$('days').innerHTML = '<i></i>'.repeat(52);
function count() {
  const m = +$('mins').value, n = +$('times').value, h = Math.round(m * n * 52 / 60), d = h / 8;
  $('mo').textContent = m + ' min'; $('to').textContent = n;
  $('hrs').textContent = h.toLocaleString('en-IN') + (h == 1 ? ' hour' : ' hours');
  const weeks = h / 40;
  $('wk').textContent = `a year. That's about ${d < 10 ? Math.round(d * 10) / 10 : Math.round(d)} working days, or ${Math.max(1, Math.round(weeks))} of your 52 weeks at 40 hours.`;
  [...$('days').children].forEach((x, i) => x.classList.toggle('on', i < Math.max(1, Math.round(weeks))));
}
$('mins').oninput = $('times').oninput = count;
count();
}
