// ===== ミニバトル：3体の魔物をたおす =====
// 数字を変えると、強さを調整できます
const ENEMIES = [
  { name: "ヤミタケ", image: "img/take.svg", hp: 28, attack: [5, 8] },
  { name: "ツボネズミ", image: "img/tsubo.svg", hp: 40, attack: [7, 10] },
  { name: "カブトゴケ", image: "img/kabuto.svg", hp: 60, attack: [8, 13] },
];
const MAX_HP = 60;
const MAX_MP = 20;

const $ = (id) => document.getElementById(id);
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

let hero, enemy, stage, state;

function start() {
  hero = { hp: MAX_HP, mp: MAX_MP, herbs: 3 };
  stage = 0;
  appear();
}

function appear() {
  enemy = { ...ENEMIES[stage] };
  enemy.max = enemy.hp;
  state = "fight";
  $("message").textContent = enemy.name + "があらわれた！";
  show();
}

function show() {
  $("enemy-name").textContent = enemy.name + "（" + (stage + 1) + " / " + ENEMIES.length + "体目）";
  $("enemy-image").src = enemy.image;
  $("enemy-image").alt = enemy.name;
  $("enemy-hp").max = enemy.max;
  $("enemy-hp").value = enemy.hp;
  $("hp").textContent = hero.hp;
  $("mp").textContent = hero.mp;
  $("hero-hp").value = hero.hp;
  $("herbs").textContent = hero.herbs;
  const fighting = state === "fight";
  $("commands").hidden = !fighting;
  $("next").hidden = fighting;
  $("next").textContent = state === "win" ? "次の魔物へ進む" : "もう一度遊ぶ";
  $("magic").disabled = hero.mp < 5;
  $("herb").disabled = hero.herbs === 0;
}

function command(type) {
  const lines = [];
  let damage = 0;
  let guard = false;

  // 勇者の番
  if (type === "attack") {
    damage = random(8, 12);
    lines.push("アルクのこうげき！ " + damage + "のダメージ！");
  } else if (type === "magic") {
    hero.mp -= 5;
    damage = random(18, 24);
    lines.push("灯の魔法をとなえた！ " + damage + "のダメージ！");
  } else if (type === "guard") {
    guard = true;
    hero.mp = Math.min(MAX_MP, hero.mp + 3);
    lines.push("アルクは身を守り、MPを少し回復した。");
  } else {
    hero.herbs--;
    hero.hp = Math.min(MAX_HP, hero.hp + 30);
    lines.push("薬草を使った。HPが回復した！");
  }

  if (damage) {
    enemy.hp = Math.max(0, enemy.hp - damage);
    const image = $("enemy-image");
    image.classList.remove("hit");
    void image.offsetWidth;
    image.classList.add("hit");
  }

  if (enemy.hp === 0) {
    lines.push(enemy.name + "をたおした！");
    if (stage === ENEMIES.length - 1) {
      state = "clear";
      lines.push("すべての魔物をしりぞけた。村に灯が戻った！");
    } else {
      state = "win";
      hero.hp = Math.min(MAX_HP, hero.hp + 15);
      lines.push("ひと休みして、HPが15回復した。");
    }
  } else {
    // 魔物の番
    let hurt = random(...enemy.attack);
    if (guard) hurt = Math.ceil(hurt / 2);
    hero.hp = Math.max(0, hero.hp - hurt);
    lines.push(enemy.name + "のこうげき！ アルクは" + hurt + "のダメージを受けた。");
    if (hero.hp === 0) {
      state = "lose";
      lines.push("アルクは力つきてしまった……");
    }
  }
  $("message").textContent = lines.join("\n");
  show();
}

for (const type of ["attack", "magic", "guard", "herb"]) {
  $(type).addEventListener("click", () => command(type));
}
$("next").addEventListener("click", () => {
  if (state === "win") {
    stage++;
    appear();
  } else {
    start();
  }
  $("attack").focus({ preventScroll: true });
});
start();
