// ===== 灯あつめ：ヨシを動かして、7つの灯のかけらを集める =====
// 数字を変えると、難しさを調整できます
const SPEED = 2.8;          // ヨシの速さ
const MAX_LIGHT = 230;      // 明かりの最大の広さ
const MIN_LIGHT = 90;       // 明かりの最小の広さ
const LIGHT_LOSS = 0.08;    // 明かりが弱まる速さ
const WORLD = { w: 1400, h: 1050 };
const SHARDS = [[250, 180], [700, 120], [1220, 200], [1260, 620], [980, 930], [480, 900], [130, 700]];
const MONSTERS = [["take", 420, 260], ["take", 1050, 330], ["take", 330, 780], ["take", 1050, 780], ["kage", 900, 200], ["kage", 720, 850]];

const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
const load = (name) => Object.assign(new Image(), { src: "img/" + name + ".svg" });
const images = { walk: load("walk"), take: load("take"), kage: load("kage") };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const keys = {};
let hero, shards, monsters, trees, light, state = "ready", frame = 0;

function reset() {
  hero = { x: 700, y: 520, hp: 3, safe: 0, swing: 0, face: 1 };
  shards = SHARDS.map(([x, y]) => ({ x, y }));
  monsters = MONSTERS.map(([kind, x, y]) => ({ kind, x, y, homeX: x, homeY: y, sleep: 0 }));
  light = MAX_LIGHT;
  // 木をばらばらに並べる（灯とスタート地点は空けておく）
  trees = [];
  for (let i = 0; i < 700 && trees.length < 55; i++) {
    const t = { x: 40 + Math.random() * (WORLD.w - 80), y: 40 + Math.random() * (WORLD.h - 80) };
    if (far(t, hero) > 110 && shards.every((s) => far(t, s) > 80) && trees.every((o) => far(t, o) > 115)) trees.push(t);
  }
  trees.sort((a, b) => a.y - b.y);
}

const free = (x, y) => x > 20 && y > 20 && x < WORLD.w - 20 && y < WORLD.h - 20 && trees.every((t) => far(t, { x, y }) > 38);

function update() {
  frame++;
  // ヨシの移動（木にぶつかったら、すべれる方向だけ進む）
  let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const length = Math.hypot(dx, dy) || 1;
  dx = dx / length * SPEED;
  dy = dy / length * SPEED;
  if (dx) hero.face = Math.sign(dx);
  if (free(hero.x + dx, hero.y)) hero.x += dx;
  if (free(hero.x, hero.y + dy)) hero.y += dy;
  hero.moving = dx || dy;
  if (hero.swing) hero.swing--;
  if (hero.safe) hero.safe--;
  light = Math.max(MIN_LIGHT, light - LIGHT_LOSS);

  // 灯のかけらを拾う
  const rest = shards.filter((s) => far(s, hero) > 36);
  if (rest.length < shards.length) {
    light = Math.min(MAX_LIGHT, light + 90);
    shards = rest;
    if (!shards.length) return finish("clear");
  }

  // 魔物の動き
  for (const m of monsters) {
    if (m.sleep) {
      if (--m.sleep === 0) { m.x = m.homeX; m.y = m.homeY; }
      continue;
    }
    const d = far(m, hero);
    if (hero.swing > 8 && d < 78) { m.sleep = 480; continue; }
    const chase = d < 230;
    const tx = chase ? hero.x : m.homeX + Math.cos(frame / 70) * 50;
    const ty = chase ? hero.y : m.homeY + Math.sin(frame / 70) * 50;
    const td = Math.hypot(tx - m.x, ty - m.y) || 1;
    const speed = m.kind === "kage" ? 1.8 : 1.2;
    m.x += (tx - m.x) / td * Math.min(speed, td);
    m.y += (ty - m.y) / td * Math.min(speed, td);
    if (d < 34 && !hero.safe) {
      hero.hp--;
      hero.safe = 100;
      if (hero.hp === 0) return finish("lose");
    }
  }
}

function finish(result) {
  state = result;
  for (const k in keys) keys[k] = false;
  $("story").textContent = result === "clear"
    ? "7つの灯がそろい、森に朝が来た！"
    : "ヨシは力つきてしまった……。もう一度、灯を集めよう。";
  $("start").textContent = "もう一度遊ぶ";
  $("start").hidden = false;
}

function picture(name, x, y, w, h, flip) {
  if (!images[name].complete || !images[name].naturalWidth) return;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(images[name], -w / 2, -h, w, h);
  ctx.restore();
}

function draw() {
  const W = canvas.width, H = canvas.height;
  const cx = Math.max(0, Math.min(WORLD.w - W, hero.x - W / 2));
  const cy = Math.max(0, Math.min(WORLD.h - H, hero.y - H / 2));
  ctx.setTransform(1, 0, 0, 1, -cx, -cy);
  ctx.fillStyle = state === "clear" ? "#8fc46f" : "#48744f";
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.fillStyle = "rgba(255,255,255,.13)";
  for (let i = 0; i < 160; i++) ctx.fillRect(i * 397 % WORLD.w, i * 211 % WORLD.h, 4, 10);

  // 奥のものから順に描く
  const things = trees.map((t) => ({ y: t.y, draw: () => {
    ctx.fillStyle = "#5b3a2c"; ctx.fillRect(t.x - 7, t.y - 12, 14, 26);
    for (const [r, up, color] of [[36, 32, "#1f4d38"], [25, 48, "#2c6a4b"]]) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(t.x, t.y - up, r, 0, 7); ctx.fill();
    }
  } }));
  if (state !== "clear") for (const m of monsters) if (!m.sleep) things.push({ y: m.y, draw: () => picture(m.kind, m.x, m.y + 20, 66, 57, m.kind === "kage" && hero.x < m.x) });
  things.push({ y: hero.y, draw: () => {
    if (hero.safe % 12 > 6) return;
    picture("walk", hero.x, hero.y + 22 - (hero.moving ? Math.abs(Math.sin(frame / 5)) * 5 : 0), 48, 60, hero.face < 0);
    if (hero.swing) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath();
      const a = (18 - hero.swing) / 18 * 6.3; ctx.arc(hero.x, hero.y - 6, 52, a, a + 2); ctx.stroke();
    }
  } });
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());

  // 夜の暗さ（ランタンのまわりだけ明るい）
  if (state !== "clear") {
    const g = ctx.createRadialGradient(hero.x, hero.y, light * 0.35, hero.x, hero.y, light);
    g.addColorStop(0, "rgba(255,190,90,.10)"); g.addColorStop(1, "rgba(6,11,26,.95)");
    ctx.fillStyle = g; ctx.fillRect(cx, cy, W, H);
  }
  for (const s of shards) {
    const r = 9 + Math.sin(frame / 12) * 2;
    ctx.fillStyle = "rgba(255,184,77,.3)"; ctx.beginPath(); ctx.arc(s.x, s.y, r * 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 7); ctx.fill();
  }
  // いちばん近い灯の方向
  if (shards.length && state === "play") {
    const s = shards.reduce((a, b) => far(a, hero) < far(b, hero) ? a : b);
    const a = Math.atan2(s.y - hero.y, s.x - hero.x);
    ctx.save(); ctx.translate(hero.x + Math.cos(a) * 74, hero.y - 6 + Math.sin(a) * 74); ctx.rotate(a);
    ctx.fillStyle = "#ffb84d"; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -8); ctx.lineTo(-7, 8); ctx.fill(); ctx.restore();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  $("count").textContent = 7 - shards.length;
  $("life").textContent = hero.hp;
}

let last = 0, extra = 0;
function loop(now) {
  if (state !== "play") return draw();
  extra += Math.min(now - last, 100);
  last = now;
  while (extra >= 1000 / 60 && state === "play") { extra -= 1000 / 60; update(); }
  draw();
  requestAnimationFrame(loop);
}

const swing = () => { if (state === "play" && !hero.swing) hero.swing = 18; };
const NAMES = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
addEventListener("keydown", (e) => {
  if (state !== "play" || e.ctrlKey || e.metaKey) return;
  if (NAMES[e.key]) { keys[NAMES[e.key]] = true; e.preventDefault(); }
  if (e.key === " ") { swing(); e.preventDefault(); }
});
addEventListener("keyup", (e) => { if (NAMES[e.key]) keys[NAMES[e.key]] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
for (const b of document.querySelectorAll("[data-key]")) {
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); keys[b.dataset.key] = true; });
  for (const type of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(type, () => { keys[b.dataset.key] = false; });
  b.addEventListener("contextmenu", (e) => e.preventDefault());
}
$("sword").addEventListener("pointerdown", (e) => { e.preventDefault(); swing(); });
$("start").addEventListener("click", () => {
  reset();
  state = "play";
  $("start").hidden = true;
  $("start").blur();
  $("story").textContent = "矢印の方向に、いちばん近い灯があります。";
  last = performance.now();
  extra = 0;
  requestAnimationFrame(loop);
});

reset();
draw();
images.walk.onload = draw;
