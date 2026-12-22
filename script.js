const snow = document.querySelector(".snow");

if (snow && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (let i = 0; i < 30; i++) {
    const flake = document.createElement("i");
    const size = 3 + Math.random() * 6;
    flake.style.width = flake.style.height = size + "px";
    flake.style.left = Math.random() * 100 + "%";
    flake.style.setProperty("--drift", Math.random() * 80 - 40 + "px");
    flake.style.animationDuration = 9 + Math.random() * 12 + "s";
    flake.style.animationDelay = -Math.random() * 20 + "s";
    snow.appendChild(flake);
  }
}

const rope = document.querySelector(".rope");

function drawRope() {
  const wrap = rope.parentElement;
  const width = wrap.scrollWidth;
  const pins = [...wrap.querySelectorAll(".ornaments li")].map(li => {
    const pin = parseFloat(li.style.getPropertyValue("--pin")) || 50;
    return li.offsetLeft + li.offsetWidth / 2 + (pin - 50) / 100 * li.querySelector("img").offsetWidth;
  });
  const y = 6;
  const points = [-20, ...pins, width + 20];
  let d = `M${points[0]} ${y - 4}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const sag = Math.min(34, (b - a) * .14);
    const ya = i === 1 ? y - 4 : y;
    const yb = i === points.length - 1 ? y - 4 : y;
    d += `C${a + (b - a) * .3} ${ya + sag * 1.3} ${a + (b - a) * .7} ${yb + sag * 1.3} ${b} ${yb}`;
  }
  rope.setAttribute("width", width);
  rope.setAttribute("viewBox", `0 0 ${width} 60`);
  rope.querySelector(".rope-base").setAttribute("d", d);
  rope.querySelector(".rope-twist").setAttribute("d", d);
  rope.querySelector(".knots").innerHTML = pins.map(x => `<circle cx="${x}" cy="${y}" r="5"/>`).join("");
}

if (rope) {
  drawRope();
  addEventListener("resize", drawRope);
  addEventListener("load", drawRope);
}

const hang = document.querySelector(".hanging");

if (hang) {
  const bob = hang.querySelector(".bob");
  const line = hang.querySelector(".thread line");
  const hero = document.querySelector(".hero");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const holeY = .038;

  let anchor, rest, length;
  let pos, prev, angle = 0, spin = 0;
  let held = null;
  let lastMove = performance.now();

  function measure() {
    const f = hang.getBoundingClientRect();
    const h = hero.getBoundingClientRect();
    const restX = f.width / 2;
    const restY = bob.offsetTop + bob.offsetHeight * holeY;
    anchor = { x: restX, y: h.top - f.top };
    rest = { x: restX, y: restY };
    length = restY - anchor.y;
    if (!pos) {
      pos = { x: rest.x + (calm ? 0 : 18), y: rest.y };
      prev = { ...pos };
    }
  }

  const tick = 1000 / 60;
  let last = performance.now(), owed = 0;

  let drawn = null;

  function simulate(now) {
    drawn = { x: pos.x, y: pos.y, angle };
    if (held) {
      prev = { ...pos };
      pos.x += (held.x - pos.x) * .28;
      pos.y += (held.y - pos.y) * .28;
    } else {
      const vx = (pos.x - prev.x) * .996;
      const vy = (pos.y - prev.y) * .996;
      prev = { ...pos };
      pos.x += vx;
      pos.y += vy + .1;
      if (!calm && now - lastMove > 2500) pos.x += Math.sin(now / 2600) * .012;
    }

    const dx = pos.x - anchor.x;
    const dy = pos.y - anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist > length) {
      const pull = (dist - length) * .45 / dist;
      pos.x -= dx * pull;
      pos.y -= dy * pull;
    }

    const target = -Math.atan2(pos.x - anchor.x, pos.y - anchor.y);
    if (dist >= length - .5) {
      let diff = target - angle;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      spin += diff * .035;
    }
    spin *= .93;
    angle += spin;
  }

  function step() {
    const now = performance.now();
    owed = Math.min(owed + now - last, 100);
    last = now;
    while (owed >= tick) {
      simulate(now);
      owed -= tick;
    }

    const from = drawn || { x: pos.x, y: pos.y, angle };
    const mix = owed / tick;
    const x = from.x + (pos.x - from.x) * mix;
    const y = from.y + (pos.y - from.y) * mix;
    const turn = from.angle + (angle - from.angle) * mix;

    line.setAttribute("x1", anchor.x);
    line.setAttribute("y1", anchor.y);
    line.setAttribute("x2", x);
    line.setAttribute("y2", y);
    bob.style.transform = `translate(${x - rest.x}px, ${y - rest.y}px) rotate(${turn}rad)`;
    requestAnimationFrame(step);
  }

  let grab = { x: 0, y: 0 };

  bob.addEventListener("pointerdown", e => {
    const f = hang.getBoundingClientRect();
    grab = { x: e.clientX - f.left - pos.x, y: e.clientY - f.top - pos.y };
    held = { x: pos.x, y: pos.y };
    bob.classList.add("held");
    try { bob.setPointerCapture(e.pointerId); } catch {}
  });

  bob.addEventListener("pointermove", e => {
    if (!held) return;
    const f = hang.getBoundingClientRect();
    held = { x: e.clientX - f.left - grab.x, y: e.clientY - f.top - grab.y };
    lastMove = performance.now();
  });

  const drop = () => {
    held = null;
    bob.classList.remove("held");
    lastMove = performance.now();
  };
  bob.addEventListener("pointerup", drop);
  bob.addEventListener("pointercancel", drop);

  const start = () => {
    measure();
    requestAnimationFrame(step);
  };
  const boardImage = bob.querySelector("img");
  if (boardImage.complete) start(); else boardImage.addEventListener("load", start);
  addEventListener("resize", () => {
    pos = null;
    drawn = null;
    measure();
  });
}

const board = document.querySelector(".board");
if (board) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const inner = board.querySelector(".board-inner");

  board.addEventListener("click", () => {
    const flipped = board.getAttribute("aria-pressed") === "true";
    board.setAttribute("aria-pressed", String(!flipped));
  });

  if (fine && !calm) {
    board.addEventListener("pointermove", (e) => {
      const r = inner.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      board.classList.add("is-tilting");
      board.style.setProperty("--ry", `${(x - 0.5) * 22}deg`);
      board.style.setProperty("--rx", `${(0.5 - y) * 16}deg`);
      board.style.setProperty("--mx", `${x * 100}%`);
      board.style.setProperty("--my", `${y * 100}%`);
    });
    board.addEventListener("pointerleave", () => {
      board.classList.remove("is-tilting");
      board.style.setProperty("--rx", "0deg");
      board.style.setProperty("--ry", "0deg");
    });
  }
}

const countdown = document.querySelector(".countdown");
if (countdown) {
  const deadline = new Date(countdown.dataset.deadline).getTime();
  const ring = [[0,1],[0,2],[0,3],[1,4],[2,4],[3,4],[4,3],[4,2],[4,1],[3,0],[2,0],[1,0]];
  const corners = ["0,0", "0,4", "4,0", "4,4"];
  const dotBox = countdown.querySelector(".cd-dots");
  const cells = {};
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const i = document.createElement("i");
      if (corners.includes(`${r},${c}`)) i.className = "gap";
      cells[`${r},${c}`] = i;
      dotBox.append(i);
    }
  }
  const ringCells = ring.map(([r, c]) => cells[`${r},${c}`]);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const daysEl = countdown.querySelector(".cd-days");
  const clockEl = countdown.querySelector(".cd-clock");
  const sr = countdown.querySelector(".cd-sr");
  const pad = (n) => String(n).padStart(2, "0");
  let lastSr = "";

  const tick = () => {
    const left = Math.max(0, deadline - Date.now());
    const s = Math.floor(left / 1000);
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
    daysEl.textContent = d;
    clockEl.textContent = `${pad(h)}:${pad(m)}:${pad(s % 60)}`;

    const head = still || !left ? 0 : (12 - (s % 12)) % 12;
    ringCells.forEach((cell, i) => {
      const behind = (head - i + 12) % 12;
      cell.className = left ? (behind === 0 ? "t1" : behind === 1 ? "t2" : behind === 2 ? "t3" : "") : "";
    });

    const msg = left ? `${d} days, ${h} hours and ${m} minutes left to submit.` : "Submissions are closed.";
    if (msg !== lastSr) { sr.textContent = msg; lastSr = msg; }
    if (!left) {
      countdown.querySelector(".cd-label").textContent = "Submissions are closed";
      clearInterval(timer);
    }
  };
  const timer = setInterval(tick, 1000);
  tick();
}

const how = document.querySelector(".how");
if (how && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  how.classList.add("pre");
  new IntersectionObserver((entries, watcher) => {
    if (!entries[0].isIntersecting) return;
    how.classList.replace("pre", "in");
    watcher.disconnect();
  }, { threshold: 0.3 }).observe(how);
}

addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (e.key === "Escape") return setRot(false);
  const link = document.querySelector(`[data-key="${e.key.toLowerCase()}"]`);
  if (link) link.click();
});

const rotToggle = document.querySelector(".rot-toggle");
const rotLine = "NOTHING BEATS A HACKY HOLIDAY  ✦  and right now you can get $5/hr per PCB  ✦  ";
const rotCut = 3.5;
let rotParts = null, rotLineAudio = null, rotMusic = null, rotHorn = null, rotTimers = [], rotBall = null;

function setRot(on) {
  if (!rotToggle || document.body.classList.contains("rot") === on) return;
  document.body.classList.toggle("rot", on);
  rotToggle.setAttribute("aria-pressed", on);
  if (!on) {
    if (location.pathname === "/rot") history.replaceState(null, "", "/");
    rotParts.forEach(part => part.remove());
    rotLineAudio.pause();
    rotMusic.pause();
    rotHorn.pause();
    rotTimers.forEach(clearInterval);
    rotTimers = [];
    if (rotBall) rotBall.destroy();
    rotBall = null;
    if (window.confetti) confetti.reset();
    return;
  }
  const lights = document.createElement("div");
  lights.className = "rot-lights";
  const sparkle = document.createElement("div");
  sparkle.className = "rot-sparkle";
  const banner = document.createElement("div");
  banner.className = "rot-banner";
  const track = document.createElement("div");
  track.className = "rot-track";
  track.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 4; i++) {
    const copy = document.createElement("span");
    copy.textContent = rotLine;
    track.appendChild(copy);
  }
  const stop = document.createElement("button");
  stop.className = "tag tag-primary rot-stop";
  stop.type = "button";
  stop.textContent = "make it stop";
  stop.addEventListener("click", () => setRot(false));
  banner.append(track, stop);
  const player = document.createElement("p");
  player.className = "rot-player";
  const song = document.createElement("strong");
  song.textContent = "Nothing Beats a Jet2 Holiday (karaoke)";
  const status = document.createElement("span");
  status.textContent = "loading audio";
  player.append(status, song);
  rotParts = [lights, sparkle, banner, player];
  document.body.append(...rotParts);

  const line = rotLineAudio = new Audio("/audio/hacky-line.mp3");
  const music = rotMusic = new Audio("/audio/jet2-karaoke.m4a");
  const horn = rotHorn = new Audio("/audio/airhorn.wav");
  music.loop = true;
  let said = false;
  const say = () => {
    said = true;
    music.volume = .4;
    line.currentTime = 0;
    line.play().catch(() => { music.volume = 1; });
  };
  const slogans = ["$5/hr per PCB", "✦ +5000 aura ✦", "zero brain cells, two layers", "final boarding call for KiCad"];
  const plane = document.createElement("div");
  plane.className = "rot-flight";
  plane.setAttribute("aria-hidden", "true");
  const flag = document.createElement("span");
  plane.append(flag, "✈️");
  plane.addEventListener("animationend", () => plane.remove());
  rotParts.push(plane);
  let flight = 0;
  line.addEventListener("ended", () => {
    if (!banner.isConnected) return;
    music.volume = 1;
    horn.currentTime = 0;
    horn.play().catch(() => {});
    if (calm) return;

    flag.textContent = slogans[flight++ % slogans.length];
    document.body.append(plane);
  });
  music.addEventListener("timeupdate", () => {
    if (!player.isConnected) return;
    if (music.currentTime < rotCut) said = false;
    else if (!said) say();
  });
  music.addEventListener("error", () => {
    if (!player.isConnected) return;
    player.remove();
    say();
    rotTimers.push(setInterval(say, 17000));
  });
  const play = document.createElement("button");
  play.type = "button";
  play.className = "tag tag-primary";
  play.textContent = "Play sound (B)";
  const start = async () => {
    try {
      await music.play();
      status.textContent = "now playing";
    } catch (error) {
      if (error.name === "NotAllowedError") status.replaceChildren(play);
    }
  };
  play.addEventListener("click", start);
  start();

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ball = document.createElement("div");
  ball.className = "rot-ball";
  rotParts.push(ball);
  document.body.appendChild(ball);
  import("/vendor/neodisco/index.js").then(disco => {
    if (!ball.isConnected) return;
    rotBall = disco.createNeoDisco(ball, { theme: "prism", size: "auto", cord: true, background: false, sparkle: .8, glow: 1.1, rotationSpeed: .3, paused: calm });
  });

  const pop = (x, angle) => window.confetti && confetti({ particleCount: 70, spread: 70, startVelocity: 48, angle, origin: { x, y: .92 }, disableForReducedMotion: true });
  const party = () => {
    pop(.08, 60);
    pop(.92, 120);
  };
  if (window.confetti) party();
  else {
    const loader = document.createElement("script");
    loader.src = "/vendor/canvas-confetti/confetti.browser.js";
    loader.onload = () => document.body.classList.contains("rot") && party();
    document.head.appendChild(loader);
  }
  rotTimers.push(setInterval(party, 4500));
}

if (rotToggle) {
  rotToggle.addEventListener("click", () => {
    const play = document.querySelector(".rot-player button");
    if (play) play.click();
    else setRot(!document.body.classList.contains("rot"));
  });
  if (location.search === "?rot" || /^\/rot\/?$/.test(location.pathname)) {
    history.replaceState(null, "", "/rot");
    setRot(true);
  }
}
