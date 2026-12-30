/* Shared state and drawing helpers. */
const N = 100, TAU = Math.PI * 2;
const C = {fuel:[237,161,0], shop:[74,155,245], gym:[154,134,250], pink:[232,107,158], orange:[244,114,48], grey:[91,99,112], pale:[214,220,228]};
const canvas = document.getElementById('stage'), ctx = canvas.getContext('2d');
const steps = [...document.querySelectorAll('.step')], shots = [...document.querySelectorAll('.shot')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const rand = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const order = [...Array(N).keys()].sort((a, b) => rand(a) - rand(b));
const rank = order.reduce((r, id, i) => Object.assign([...r], {[id]: i}), Array(N).fill(0));

let W, H, mobile, R, centres = [], pos = 0, paused = reduced, clock = 3, last = 0, pointer = -1e4, dirty = true;
const mark = (x, y, w, h, c, a = 1, r = 0) => ({x, y, w, h, c, a, r, o: .15});

function label(text, x, y, size, colour, a, align = 'left', num = false) {
  ctx.globalAlpha = a; ctx.fillStyle = colour; ctx.textAlign = align;
  ctx.font = `600 ${size}px ${num ? 'Bahnschrift,"DIN Alternate","Roboto Condensed","Arial Narrow",sans-serif' : '"Segoe UI",system-ui,sans-serif'}`;
  ctx.fillText(text, x, y);
}
const big = () => mobile ? 34 : 64, small = () => mobile ? 14 : 17;
