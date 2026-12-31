/* One chart per section. */
const dot = (x, y, d, c, a = 1) => ({...mark(x - d / 2, y - d / 2, d, d, c, a), o: 1});
const css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
function path(points, colour, a, width = 2, dash = []) {
  ctx.globalAlpha = a; ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach((p, i) => { if (!p) return; if (i && points[i - 1]) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
  ctx.stroke(); ctx.setLineDash([]);
}
const mid = m => [m.x + m.w / 2, m.y + m.h / 2];
const through = (layout, ids) => ids.map(i => mid(layout(i, clock)));
const range = (n, from = 0) => [...Array(n).keys()].map(i => i + from);

const SERIES = [C.shop, C.gym, C.fuel];
const blend = (a, b, t) => a.map((v, j) => mix(v, b[j], t));
const heroBox = () => mobile ? {...R, h: R.h - 24} : {x: W * .05, w: W * .9, y: H * .49, h: H * .41};
/* Opening, a live feed of invented data: new points come in on the right and push the lines to the left. */
const FEED = 33, FEED_END = .94;
const feedValue = (s, n) => .24 + s * .24 + .13 * Math.sin(n * .23 + s * 2) + .07 * Math.sin(n * .61 + s) + .1 * (rand(n * 3 + s) - .5);
function feedPoint(s, k, t) {
  const b = heroBox(), beat = t * 1.6, n = Math.floor(beat), f = beat - n, go = ease(clamp(f * 1.6));
  const newest = k === FEED - 1, u = (k + 1 - go) / (FEED - 1) * FEED_END;
  const v = newest ? mix(feedValue(s, n + k - 1), feedValue(s, n + k), go) : feedValue(s, n + k);
  return [b.x + Math.min(u, FEED_END) * b.w, b.y + b.h * (1 - v), f];
}
function feed(i, t) {
  const s = i % 3, k = Math.floor(i / 3), last = k >= FEED - 1, [x, y] = feedPoint(s, Math.min(k, FEED - 1), t);
  return dot(x, y, last ? (mobile ? 9 : 15) : (mobile ? 4 : 7), SERIES[s], k < FEED ? 1 : 0);
}
/* The months under the feed: four points each, moving with the lines. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], PER_MONTH = 4;
function feedMonths(a) {
  const b = heroBox(), y = b.y + b.h + (mobile ? 6 : 12), beat = clock * 1.6, n = Math.floor(beat), go = ease(clamp((beat - n) * 1.6));
  path([[b.x, y], [b.x + FEED_END * b.w, y]], css(C.grey, .8), a, 1);
  range(FEED).filter(k => (n + k) % PER_MONTH === 0).forEach(k => {
    const u = (k + 1 - go) / (FEED - 1), x = b.x + Math.min(u, 1) * FEED_END * b.w, shown = a * clamp(Math.min(u, 1.03 - u) * 24);
    path([[x, y], [x, y + 6]], css(C.pale), shown, 1.5);
    label(MONTHS[(n + k) / PER_MONTH % 12], x, y + (mobile ? 20 : 25), mobile ? 13 : 16, '#aeb6c2', shown, 'center');
  });
}
function feedLines(a) {
  feedMonths(a);
  SERIES.forEach((c, s) => {
    const pts = range(FEED).map(k => feedPoint(s, k, clock)), [x, y, f] = pts.at(-1);
    path(pts, css(c), a, mobile ? 2 : 3);
    ctx.globalAlpha = a * (1 - f); ctx.strokeStyle = css(c); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, (mobile ? 5 : 8) + f * (mobile ? 14 : 26), 0, TAU); ctx.stroke();
  });
}
/* Questions: a scatter plot with three clusters. */
const CLUSTERS = [[.24, .68, C.fuel], [.52, .3, C.shop], [.8, .62, C.gym]];
function clusters(i) {
  const [cx, cy, c] = CLUSTERS[i % 3], r = Math.sqrt(-2 * Math.log(1 - rand(i + 20) * .94)) * .066, q = rand(i + 71) * TAU;
  return dot(R.x + R.w * (cx + r * Math.cos(q)), R.y + R.h * (cy + r * 1.15 * Math.sin(q)), mobile ? 6 : 10, c, .9);
}
function clusterLines(a) {
  path([[R.x, R.y], [R.x, R.y + R.h], [R.x + R.w, R.y + R.h]], css(C.grey), a, 1.5);
  CLUSTERS.forEach(([cx, cy, c]) => {
    ctx.globalAlpha = a; ctx.strokeStyle = css(c, .8); ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.ellipse(R.x + R.w * cx, R.y + R.h * cy, R.w * .165, R.h * .2, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  });
}
/* Fuel, first view: the real daily median of diesel. */
const seriesPoint = d => {
  const v = FUEL.series[d];
  return v === null ? null : [R.x + d / (FUEL.series.length - 1) * R.w, R.y + R.h * (.12 + .72 * (2300 - v) / 310)];
};
const observed = FUEL.series.map((v, d) => v === null ? -1 : d).filter(d => d >= 0);
function price(i) {
  const d = observed[Math.round(i / (N - 1) * (observed.length - 1))], [x, y] = seriesPoint(d);
  return dot(x, y, mobile ? 4 : 7, C.fuel);
}
function priceLines(a) {
  [2300, 2200, 2100, 2000].forEach(v => {
    const y = R.y + R.h * (.12 + .72 * (2300 - v) / 310);
    path([[R.x, y], [R.x + R.w, y]], css(C.grey, .5), a, 1);
    label(`€${(v / 1000).toFixed(2)}`, R.x + R.w, y + (mobile ? 15 : 19), mobile ? 13 : 15, '#aeb6c2', a, 'right');
  });
  path(FUEL.series.map((_, d) => seriesPoint(d)), css(C.fuel), a, mobile ? 2 : 3);
}
function priceText(a) {
  const x = d => R.x + d / (FUEL.series.length - 1) * R.w, y = R.y + R.h;
  label('1 Oct 2026', R.x, y, mobile ? 13 : 15, '#aeb6c2', a);
  label('29 Dec', R.x + R.w, y, mobile ? 13 : 15, '#aeb6c2', a, 'right');
  label(mobile ? 'no data' : 'not collected', x(80.5), R.y + R.h * .72, mobile ? 13 : 15, '#aeb6c2', a, 'center');
}
/* Fuel, second view: every station on the map; the 100 cheapest are the marks. */
const mapGeo = () => { const h = R.h, k = h / 5.3; return {k, w: 3.35 * .77 * k}; };
const place = ([lon, lat]) => { const {k} = mapGeo(); return [R.x + (lon + 9.52) * .77 * k, R.y + (42.18 - lat) * k]; };
function stations(i) { const [x, y] = place(FUEL.cheap[i]); return dot(x, y, mobile ? 4 : 7, C.fuel); }
function stationDots(a) {
  ctx.globalAlpha = a * .75; ctx.fillStyle = '#6b7482'; const d = mobile ? 1.3 : 2.2;
  FUEL.rest.forEach(s => { const [x, y] = place(s); ctx.fillRect(x, y, d, d); });
}
function stationText(a) {
  const x = R.x + mapGeo().w + (mobile ? 26 : 56), w = R.x + R.w - x, rh = R.h / 3;
  [['by weekday', 2], ['by district', 4], ['by station', 12]].forEach(([name, v], b) => {
    const y = R.y + rh * b + rh * .55, c = b === 2 ? '#eda100' : '#d6dce4', n = big();
    label(`${Math.round(v * a)}c`, x, y, n, c, a, 'left', true);
    label(name, x + n * (v > 9 ? 1.7 : 1.25), y, small(), '#d6dce4', a);
    path([[x, y + 16], [x + w * v / 12 * a, y + 16]], c, a, 3);
    ctx.beginPath(); ctx.fillStyle = c; ctx.arc(x + w * v / 12 * a, y + 16, 6, 0, TAU); ctx.fill();
  });
}
/* Shop: a flow chart. 39 of 100 go on, 61 stop. */
const flowGeo = () => ({x0: R.x, x1: R.x + R.w * .7, total: R.h * .62, top: R.y + R.h * .19});
function flowY(v, u, goes) {
  const {total, top} = flowGeo(), t = ease(clamp((u - .15) / .75));
  const from = top + v * total, to = goes ? R.y + v * total : R.y + R.h - (1 - v) * total;
  return mix(from, to, t);
}
function flow(i, t) {
  const {x0, x1} = flowGeo(), k = rank[i], goes = k < 39, u = (rand(i + 5) + t * .06) % 1;
  const v = (k + .5) / 100, fade = clamp(Math.min(u, 1 - u) * 14);
  const end = goes ? C.shop : C.orange, m = ease(clamp(u * 2.4));
  return dot(mix(x0, x1, u), flowY(v, u, goes), mobile ? 5 : 9, C.pale.map((p, j) => mix(p, end[j], m)), fade);
}
function flowBands(a) {
  const {x0, x1} = flowGeo();
  [[0, .39, true, C.shop], [.39, 1, false, C.orange]].forEach(([v0, v1, goes, c]) => {
    const us = range(41).map(j => j / 40), g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, css(C.grey, .22)); g.addColorStop(1, css(c, .34));
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath();
    us.forEach(u => ctx.lineTo(mix(x0, x1, u), flowY(v0, u, goes)));
    us.reverse().forEach(u => ctx.lineTo(mix(x0, x1, u), flowY(v1, u, goes))); ctx.fill();
  });
}
function flowText(a) {
  const {x1, total} = flowGeo(), x = x1 + (mobile ? 12 : 24);
  [[39, 'reach checkout', R.y + total * .195, '#4a9bf5'], [61, 'stop at the cart', R.y + R.h - total * .305, '#f47230']].forEach(([v, t, y, c]) => {
    label(String(Math.round(v * a)), x, y + big() * .2, big(), c, a, 'left', true);
    label(t, x, y + big() * .2 + small() * 1.5, mobile ? 13 : small(), '#d6dce4', a);
  });
}
/* Gym: a ring of 100 exits. */
const ringGeo = () => { const r = Math.min(R.h, R.w * .8) / 2; return {r, cx: R.x + R.w * .6, cy: R.y + R.h / 2}; };
function ring(i) {
  const {r, cx, cy} = ringGeo(), q = (i + .5) / N * TAU - Math.PI / 2, len = r * .3, rr = r - len / 2, th = TAU * rr / N * .6;
  return mark(cx + rr * Math.cos(q) - len / 2, cy + rr * Math.sin(q) - th / 2, len, th, i < 80 ? C.gym : C.pink, 1, q);
}
function ringText(a) {
  const {cx, cy} = ringGeo();
  label(`${Math.round(80 * a)}%`, cx, cy + big() * .2, big() * 1.15, '#9a86fa', a, 'center', true);
  label('by choice', cx, cy + big() * .2 + small() * 1.6, small(), '#d6dce4', a, 'center');
  label(`${Math.round(20 * a)}%`, R.x, R.y + big() * .75, big() * .8, '#e86b9e', a, 'left', true);
  label(mobile ? 'failed' : 'failed payment', R.x, R.y + big() * .75 + small() * 1.5, small(), '#d6dce4', a);
  if (mobile) label('payment', R.x, R.y + big() * .75 + small() * 2.8, small(), '#d6dce4', a);
}
/* Dashboard on stage: the marks wait below it as a small trend line. */
const trend = colour => i => dot(R.x + i / N * R.w, H - (mobile ? 9 : 26) - (mobile ? 3 : 12) * Math.sin(i * .16) - (mobile ? 1 : 5) * Math.sin(i * .47), mobile ? 2.5 : 4, colour, .9);
/* Career: a timeline. The job being told turns into a curve. */
const JOBS = [
  ['Sports Science, University of Coimbra', 2008, 2011.9, 18, C.pale],
  ['PHIVE Health & Fitness Centers', 2012, 2021.7, 46, C.gym],
  ['CrossFit Arena', 2018, 2019.9, 9, C.shop],
  ['Cross Tejo', 2021.75, 2025.12, 16, C.fuel],
  ['Smart Consulting', 2025.13, 2027, 7, C.orange],
  ['Computer Engineering, in progress', 2026, 2027, 4, C.pale]];
const yearX = y => R.x + (y - 2008) / 19 * R.w;
const jobRow = i => { let row = 0, k = i; while (k >= JOBS[row][3]) { k -= JOBS[row][3]; row += 1; } return [row, k]; };
const rowH = () => (R.h - 26) / JOBS.length;
const career = focus => i => {
  const [row, k] = jobRow(i), [, from, to, n, c] = JOBS[row], lit = focus < 0 || focus === row;
  const u = (k + .5) / n, wave = focus === row ? rowH() * (.02 + .13 * (.5 + .5 * Math.sin(u * TAU * 1.5 - 1)) + .07 * u) : 0;
  return dot(mix(yearX(from), yearX(to), u), R.y + rowH() * (row + 1) - rowH() * .12 - wave, (mobile ? 4 : 7) + (focus === row ? 1 : 0), lit ? c : C.grey, lit ? 1 : .55);
};
const careerLines = focus => a => {
  JOBS.forEach(([, from, to], row) => { const y = R.y + rowH() * (row + 1) - rowH() * .12; path([[yearX(from), y], [yearX(to), y]], css(C.grey, .7), a, 1); });
  if (focus < 0) return;
  const start = JOBS.slice(0, focus).reduce((s, j) => s + j[3], 0);
  path(through(career(focus), range(JOBS[focus][3], start)), css(JOBS[focus][4]), a, 2.5);
};
const careerText = focus => a => {
  JOBS.forEach(([name, from, to], row) => {
    const lit = focus < 0 || focus === row, right = from > 2017;
    label(name, right ? yearX(to) : yearX(from), R.y + rowH() * (row + 1) - rowH() * .52, mobile ? 13 : 16, '#f1f3f6', a * (lit ? 1 : .5), right ? 'right' : 'left');
  });
  [2008, 2012, 2016, 2020, 2024].forEach(y => label(String(y), yearX(y), R.y + R.h, mobile ? 13 : 15, '#aeb6c2', a));
};
const job = f => [career(f), careerText(f), careerLines(f)];
/* Skills: a matrix of tools and the places where they were used. Four marks share each dot, so up to 25 dots fit. */
const PLACES = [['PHIVE', C.gym], ['Cross Tejo', C.fuel], ['Payments', C.orange], ['Projects', C.shop]];
const TOOLS = [['SQL', [0, 1, 2, 3]], ['Python', [0, 1, 3]], ['Data models', [2, 3]], ['dbt', [0, 3]], ['BigQuery', [0, 3]],
  ['Databricks', [2]], ['Power BI', [0, 1, 2, 3]], ['Tableau', [0, 3]], ['Looker', [0]], ['Looker Studio', [1]], ['MicroStrategy', [2]]];
const USED = TOOLS.flatMap(([, places], row) => places.map(col => [col, row]));
const cellAt = (col, row) => {
  const first = mobile ? 92 : 150, cw = (R.w - first) / PLACES.length, ch = R.h / (TOOLS.length + 1);
  return [R.x + first + cw * (col + .5), R.y + ch * (row + 1.5)];
};
function skills(i) {
  const cell = USED[Math.floor(i / 4)], [col, row] = cell || USED[0], [x, y] = cellAt(col, row);
  return dot(x, y, mobile ? 14 : 26, PLACES[col][1], cell ? 1 : 0);
}
function skillsLines(a) {
  TOOLS.forEach((_, row) => PLACES.forEach((__, col) => {
    const [x, y] = cellAt(col, row);
    ctx.globalAlpha = a; ctx.fillStyle = '#3d434e'; ctx.beginPath(); ctx.arc(x, y, mobile ? 2 : 3, 0, TAU); ctx.fill();
  }));
}
function skillsText(a) {
  const size = mobile ? 13 : 17;
  PLACES.forEach(([name], col) => label(name, cellAt(col, 0)[0], cellAt(0, -1)[1] + size * .35, mobile ? 12 : size, '#aeb6c2', a, 'center'));
  TOOLS.forEach(([name], row) => label(name, R.x, cellAt(0, row)[1] + size * .35, size, '#f1f3f6', a));
}
/* Services: an anomaly, a heatmap, a pipeline. */
const LAYERS = [12, 10, 8, 4], LAYER_AT = [0, 12, 22, 30];
function services(i) {
  const b = i < 33 ? 0 : i < 66 ? 1 : 2, k = i - b * 33, rh = R.h / 3, top = R.y + rh * b, h = rh * .72;
  if (b === 0) {
    const v = k < 20 ? .78 + .09 * Math.sin(k * .9) : k === 20 ? .1 : .5 + .07 * Math.sin(k * .9), hit = k === 20;
    return dot(R.x + (k + .5) / 33 * R.w, top + h * (1 - v), hit ? (mobile ? 10 : 16) : (mobile ? 4 : 7), hit ? C.orange : C.shop);
  }
  if (b === 1) {
    const cw = R.w / 11, ch = h / 3, col = k % 11, row = Math.floor(k / 11), heat = clamp(.18 + .75 * Math.exp(-(((col - 7) / 3) ** 2)) * (.5 + .5 * rand(k)) + .15 * rand(k + 7));
    return mark(R.x + col * cw, top + row * ch, cw - 4, ch - 4, C.fuel.map((v, j) => mix([48, 46, 44][j], v, heat)));
  }
  const l = k < 12 ? 0 : k < 22 ? 1 : k < 30 ? 2 : 3, n = LAYERS[l], q = k - LAYER_AT[l], two = Math.ceil(n / 2);
  const col = Math.floor(q / two), m = col ? n - two : two;
  return dot(R.x + R.w * (.03 + l * .3 + col * .07), top + h * ((q % two) + .5) / m, mobile ? 6 : 11, C.gym);
}
function servicesLines(a) {
  path(through(services, range(33)), css(C.shop), a, 2);
  LAYERS.slice(0, 3).forEach((n, l) => range(n).forEach(q => {
    const next = LAYER_AT[l + 1] + Math.floor(q / n * LAYERS[l + 1]);
    path([mid(services(66 + LAYER_AT[l] + q)), mid(services(66 + next))], css(C.gym, .4), a, 1.2);
  }));
}
/* Contact: a question mark. */
const Q = ['.XXXXX.', 'XXXXXXX', 'XX...XX', '.....XX', '....XXX', '...XXX.', '..XXX..', '..XX...', '.......', '..XX...', '..XX...'];
const cells = Q.flatMap((row, y) => [...row].flatMap((ch, x) => ch === 'X' ? [[x, y]] : []));
function question(i) {
  const s = Math.min(R.h / 11, R.w / 7), x0 = R.x + (R.w - 7 * s) / 2, [x, y] = cells[Math.floor(i / 3) % cells.length], q = (i % 3) / 3 * TAU + rand(i);
  return dot(x0 + (x + .5) * s + Math.cos(q) * s * .28, R.y + (y + .5) * s + Math.sin(q) * s * .28, s * (.28 + .22 * rand(i + 2)), [C.fuel, C.shop, C.gym][i % 3], i < cells.length * 3 ? 1 : 0);
}

/* Behind a panel: loose data, ready for the next chart. */
function scatter(i) { return dot(R.x + rand(i + 31) * R.w, R.y + rand(i + 67) * R.h, mobile ? 3 : 5, C.grey, .8); }
/* How it was built: messy points go in at the top and come out in order. */
const PIPES = {
  fuel: [C.fuel, [['Government price feed', 'about 3,000 stations a day'], ['Python collector', 'every morning, on GitHub Actions'], ['BigQuery', 'raw prices kept as they came'], ['SQL models', 'tested before each update'], ['Live dashboard', 'public web page']]],
  shop: [C.shop, [['Google Analytics events', '92 days of a real shop'], ['Quality checks', '21 queries, 15 problems'], ['dbt models', 'visits, orders, products'], ['Value of each fix', 'low, central and high costs'], ['Power BI dashboard', 'three pages']]],
  gym: [C.gym, [['Python generator', 'members, visits, payments'], ['BigQuery', 'nine source tables'], ['dbt models', '39 models, 554 tests'], ['Tableau dashboard', 'five pages'], ['Executive report', 'two pages, four decisions']]]};
const pipeGeo = () => ({x: R.x + (mobile ? 24 : 60), top: R.y + (mobile ? 12 : 24), gap: (R.h - (mobile ? 38 : 70)) / 4});
const pipe = key => (i, t) => {
  const {x, top, gap} = pipeGeo(), u = (rand(i + 5) + t * .045) % 1, messy = (1 - ease(clamp(u * 1.5))) * (mobile ? 22 : 54);
  return dot(x + (rand(i + 40) - .5) * 2 * messy + (i % 3 - 1) * (mobile ? 4 : 7), top + u * gap * 4, mobile ? 3.5 : 6, blend(C.grey, PIPES[key][0], ease(clamp(u * 1.5))), clamp(Math.min(u, 1 - u) * 25));
};
const pipeLines = key => a => {
  const {x, top, gap} = pipeGeo();
  path([[x, top], [x, top + gap * 4]], css(C.grey, .5), a, mobile ? 14 : 26);
};
const pipeText = key => a => {
  const {x, top, gap} = pipeGeo(), [c, nodes] = PIPES[key], r = mobile ? 8 : 13;
  nodes.forEach(([name, detail], n) => {
    const y = top + gap * n, on = ease(clamp(a * 2.2 - n * .28));
    ctx.globalAlpha = on; ctx.fillStyle = '#17191e'; ctx.strokeStyle = css(c); ctx.lineWidth = mobile ? 2.5 : 4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
    label(name, x + (mobile ? 40 : 84), y + (mobile ? 0 : 2), mobile ? 15 : 22, '#f1f3f6', on);
    label(detail, x + (mobile ? 40 : 84), y + (mobile ? 17 : 27), mobile ? 13 : 16, '#aeb6c2', on);
  });
};
const built = key => [pipe(key), pipeText(key), pipeLines(key), true];

/* Each scene: marks, text above them, lines below them, whether it keeps moving. */
const SCENES = {
  top: [feed, null, feedLines, true], questions: [clusters, null, clusterLines],
  'fuel-days': [price, priceText, priceLines], fuel: [stations, stationText, stationDots], 
  shop: [flow, flowText, flowBands, true], gym: [ring, ringText],
  job1: job(1), job2: job(2), job3: job(3), job4: job(4), skills: [skills, skillsText, skillsLines], offer: [services, null, servicesLines], contact: [question],
  ...Object.fromEntries(Object.entries(PIPES).flatMap(([key, [colour]]) => [[`${key}-build`, built(key)], [`${key}-proof`, [trend(colour)]], [`${key}-video`, [trend(colour)]]]))};
