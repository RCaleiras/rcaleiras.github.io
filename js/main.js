/* Follows the scroll: morphs the marks between charts and shows where the reader is. */
const isPanel = s => Boolean(s) && s.classList.contains('panel');
const scenes = steps.map(s => SCENES[s.id] || [scatter]);
/* A panel covers the stage, so what it hides stays as it is until it is fully covered. */
const near = (i, inner, width) => pos > i && isPanel(steps[i + 1]) ? Number(pos < i + 1) : ease(clamp((inner - Math.abs(pos - i)) / width));
/* Every project, and every section with data-chapter, starts a chapter. Numbers follow the order in the page. */
const projects = steps.filter(s => 'project' in s.dataset);
const chapters = steps.flatMap((s, i) => {
  const colour = getComputedStyle(s).getPropertyValue('--c').trim(), n = projects.indexOf(s) + 1;
  if (n) return [{start: i, name: `${n}/${projects.length} ${s.querySelector('h2').textContent}`, short: `Project ${n}/${projects.length}`, colour}];
  return s.dataset.chapter ? [{start: i, name: s.dataset.chapter, short: s.dataset.chapter, colour}] : [];
});
projects.forEach((s, i) => { s.querySelector('.kicker').textContent = `Project ${i + 1} of ${projects.length}`; });
const where = document.getElementById('where'), progress = document.getElementById('progress'), nav = document.querySelector('nav');
function showChapter() {
  const now = Math.round(pos), chapter = chapters.filter(c => c.start <= now).at(-1);
  const name = chapter ? (mobile ? chapter.short : chapter.name) : '';
  if (where.textContent !== name) { where.textContent = name; nav.classList.toggle('inside', Boolean(name)); nav.style.setProperty('--w', chapter?.colour || 'var(--ink)'); }
  if (!chapter) { progress.style.transform = 'scaleX(0)'; return; }
  const last = (chapters.find(c => c.start > now)?.start ?? steps.length) - 1;
  progress.style.transform = `scaleX(${last > chapter.start ? clamp((pos - chapter.start) / (last - chapter.start)) : 1})`;
}

function measure() {
  mobile = innerWidth <= 800; W = canvas.clientWidth; H = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  R = mobile ? {x: 20, y: 14, w: W - 40, h: H - 30} : {x: W * .48, y: H * .11, w: W * .46, h: H * .76};
  centres = steps.map(s => isPanel(s) ? s.offsetTop + focusLine() + (s.offsetHeight - innerHeight) / 2 : s.offsetTop + s.offsetHeight / 2);
  dirty = true;
}
const focusLine = () => innerHeight * (mobile ? .72 : .5);
function target() {
  const y = scrollY + focusLine();
  const i = centres.findIndex(c => c > y);
  if (i === 0) return 0;
  if (i < 0) return centres.length - 1;
  return i - 1 + (y - centres[i - 1]) / (centres[i] - centres[i - 1]);
}
/* A video starts when its section arrives and stops when it leaves. The reader can still use its controls. */
function playShot(video, shown) {
  if (!shown) { video.pause(); return; }
  if (paused) return;
  if (video.ended) video.currentTime = 0;
  video.play().catch(() => { /* The browser blocked autoplay: the play button is there. */ });
}
/* Full screen, from the start and with sound. Where the browser does not allow it, the link opens the video file instead. */
const FULLSCREEN_WAIT = 2500;
function openFullscreen(link) {
  const video = document.querySelector(`.shot[data-for="${link.dataset.fullscreen}"] video`);
  const openFile = () => { video.pause(); location.href = link.href; };
  video.muted = false; video.currentTime = 0;
  video.play().catch(() => { /* The player shows its own play button. */ });
  if (!video.requestFullscreen) {
    if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); else openFile();
    return;
  }
  const wait = setTimeout(openFile, FULLSCREEN_WAIT);
  video.requestFullscreen().then(() => clearTimeout(wait), () => { clearTimeout(wait); openFile(); });
}
document.querySelectorAll('a[data-fullscreen]').forEach(link => link.addEventListener('click', e => { e.preventDefault(); openFullscreen(link); }));
/* Full screen changes the window size: the page stands still meanwhile, and returns to the same section after. */
const RESIZE_SETTLE = 400;
let heldSection = null;
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) { heldSection = document.fullscreenElement.closest('.shot')?.dataset.for; return; }
  setTimeout(() => {
    if (document.fullscreenElement) return;
    measure();
    if (heldSection) { go(heldSection, false); pos = target(); }
    heldSection = null;
  }, RESIZE_SETTLE);
});
function draw() {
  ctx.clearRect(0, 0, W, H);
  const from = Math.min(Math.floor(pos), scenes.length - 1), to = Math.min(from + 1, scenes.length - 1);
  const cut = isPanel(steps[to]) && to > from;
  const f = cut ? 0 : clamp((pos - from - .22) / .56);
  scenes.forEach(([, , lines], i) => { const a = near(i, .32, .14); if (lines && a > 0) lines(a); });
  for (let i = 0; i < N; i += 1) {
    const t = ease(clamp(f * 1.45 - rand(i + 3) * .45)), a = scenes[from][0](i, clock), b = scenes[to][0](i, clock);
    const x = mix(a.x, b.x, t), y = mix(a.y, b.y, t), w = mix(a.w, b.w, t), h = mix(a.h, b.h, t), r = mix(a.r, b.r, t);
    ctx.globalAlpha = mix(a.a, b.a, t);
    ctx.fillStyle = `rgb(${a.c.map((v, j) => Math.round(mix(v, b.c[j], t))).join(',')})`;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(r); ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, Math.max(0, Math.min(w, h) / 2 * mix(a.o, b.o, t))); ctx.fill(); ctx.restore();
  }
  scenes.forEach(([, text], i) => { const a = near(i, .42, .2); if (text && a > 0) text(a); });
  ctx.globalAlpha = 1;
  steps.forEach((s, i) => s.classList.toggle('on', isPanel(steps[i + 1]) && pos > i ? pos < i + 1 : Math.abs(pos - i) < .5));
  showChapter();
  shots.forEach(s => {
    const a = near(steps.findIndex(x => x.id === s.dataset.for), .5, .22);
    const shown = a > .5, video = s.querySelector('video');
    if (video && shown !== s.classList.contains('live')) playShot(video, shown);
    s.classList.toggle('live', shown); s.style.visibility = a > 0 ? 'visible' : 'hidden';
    s.style.opacity = a; s.style.transform = `translateY(${(1 - a) * 40}px)`;
  });
}
function frame(now) {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (document.fullscreenElement || heldSection) { requestAnimationFrame(frame); return; }
  const goal = reduced ? Math.round(target()) : target(), before = pos;
  pos = reduced || Math.abs(goal - pos) < .0005 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt * 9));
  const alive = !paused && scenes.some((s, i) => s[3] && Math.abs(pos - i) < 1);
  if (alive) clock += dt;
  if (alive || dirty || pos !== before) { draw(); dirty = false; }
  requestAnimationFrame(frame);
}
function go(id, smooth) {
  const i = steps.findIndex(s => s.id === id);
  if (i < 0) return;
  scrollTo({top: centres[i] - focusLine(), behavior: smooth && !reduced ? 'smooth' : 'instant'});
}
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault(); history.replaceState(null, '', link.hash); go(link.hash.slice(1), true);
});
const pause = document.getElementById('pause');
const showPause = () => { pause.textContent = paused ? 'Play' : 'Pause'; pause.setAttribute('aria-pressed', paused); };
pause.addEventListener('click', () => { paused = !paused; showPause(); document.querySelectorAll('.shot.live video').forEach(v => playShot(v, !paused)); });
showPause();
addEventListener('pointermove', e => { pointer = e.clientX; }, {passive: true});
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.querySelector('main'));
measure();
addEventListener('load', () => { measure(); if (location.hash) go(location.hash.slice(1), false); pos = target(); dirty = true; });
requestAnimationFrame(frame);
