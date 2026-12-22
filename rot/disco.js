const BEAT = 0.4878;
const FIRST_BEAT = 0.456;
const HORN = 14.64;
const ROWS = 24;
const TILT = -0.16;

const lamps = [
  { dir: unit([-0.66, 0.5, 0.56]), rgb: [255, 60, 156], on: b => b % 2 === 0 },
  { dir: unit([0.68, 0.46, 0.57]), rgb: [40, 208, 255], on: b => b % 2 === 1 },
  { dir: unit([-0.24, -0.42, 0.88]), rgb: [255, 186, 62], on: b => b % 4 === 2 },
  { dir: unit([0.12, 0.86, 0.5]), rgb: [255, 244, 214], on: () => false },
];

function unit(v) {
  const len = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / len, v[1] / len, v[2] / len];
}

function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function buildTiles() {
  const random = seeded(11);
  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    const lat0 = -Math.PI / 2 + (r * Math.PI) / ROWS;
    const lat1 = lat0 + Math.PI / ROWS;
    const count = Math.max(6, Math.round(2 * ROWS * Math.cos((lat0 + lat1) / 2)));
    const shift = random() * Math.PI * 2;
    for (let c = 0; c < count; c++) {
      tiles.push({
        lat0,
        lat1,
        lon0: shift + (c * Math.PI * 2) / count,
        lon1: shift + ((c + 1) * Math.PI * 2) / count,
        east: (random() - 0.5) * 0.09,
        north: (random() - 0.5) * 0.09,
        tone: 0.62 + random() * 0.6,
      });
    }
  }
  return tiles;
}

function spotSprite(rgb) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d");
  const paint = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  const [r, g, b] = rgb;
  paint.addColorStop(0, `rgba(${r},${g},${b},1)`);
  paint.addColorStop(0.62, `rgba(${r},${g},${b},.92)`);
  paint.addColorStop(0.84, `rgba(${r},${g},${b},.22)`);
  paint.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = paint;
  ctx.fillRect(0, 0, 48, 48);
  return canvas;
}

export function createDisco({ music, calm }) {
  const dim = document.createElement("div");
  dim.className = "rot-dim";
  const room = document.createElement("canvas");
  room.className = "rot-spots";
  const ball = document.createElement("canvas");
  ball.className = "rot-ball";
  for (const part of [dim, room, ball]) part.setAttribute("aria-hidden", "true");

  const roomCtx = room.getContext("2d");
  const ballCtx = ball.getContext("2d");
  const tiles = buildTiles();
  const sprites = lamps.map(lamp => spotSprite(lamp.rgb));
  const power = lamps.map(() => 0.6);
  const tiltCos = Math.cos(TILT), tiltSin = Math.sin(TILT);
  let frame = 0, last = 0, angle = 0.4, spin = 0, hornDone = false;
  let scale = 1, size = 0, pixels = 1;

  function point(lat, lon) {
    const x = Math.cos(lat) * Math.sin(lon);
    const y = Math.sin(lat);
    const z = Math.cos(lat) * Math.cos(lon);
    return [x, y * tiltCos - z * tiltSin, y * tiltSin + z * tiltCos];
  }

  function resize() {
    scale = Math.min(0.66, 900 / innerWidth);
    room.width = Math.ceil(innerWidth * scale);
    room.height = Math.ceil(innerHeight * scale);
    size = ball.clientWidth || 200;
    pixels = Math.min(2, devicePixelRatio || 1);
    ball.width = ball.height = Math.round(size * pixels);
    if (calm) draw(0);
  }

  function levels() {
    const t = music.currentTime || 0;
    const beats = (t - FIRST_BEAT) / BEAT;
    const beat = Math.floor(beats);
    const kick = calm || music.paused || beats < 0 ? 0 : Math.exp(-4.5 * (beats - beat));
    const horn = !calm && t >= HORN && t < HORN + 2.2 ? 1 - (t - HORN) / 2.2 : 0;
    if (t < HORN) hornDone = false;
    else if (!hornDone && !calm) {
      hornDone = true;
      spin = 2.6;
    }
    lamps.forEach((lamp, i) => {
      const base = i === 3 ? 0.5 : 0.52;
      power[i] = base + (lamp.on(beat) ? 0.5 * kick : 0) + 0.55 * horn;
    });
  }

  function draw(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    spin *= Math.exp(-1.4 * dt);
    angle += dt * (0.3 + spin);
    levels();

    const radius = size * 0.36;
    const centerX = size / 2, centerY = size * 0.58;
    const originX = (innerWidth / 2) * scale, originY = centerY * scale;
    const reach = Math.max(innerWidth * 0.3, innerHeight * 0.5) * scale;

    roomCtx.clearRect(0, 0, room.width, room.height);
    roomCtx.globalCompositeOperation = "lighter";
    const halo = roomCtx.createRadialGradient(originX, originY, 0, originX, originY, radius * 3.4 * scale);
    const mix = [0, 1, 2].map(k => Math.round(lamps.reduce((sum, lamp, i) => sum + lamp.rgb[k] * power[i], 0) / 2.6));
    halo.addColorStop(0, `rgba(${mix[0]},${mix[1]},${mix[2]},.34)`);
    halo.addColorStop(1, `rgba(${mix[0]},${mix[1]},${mix[2]},0)`);
    roomCtx.fillStyle = halo;
    roomCtx.fillRect(0, 0, room.width, room.height);

    ballCtx.setTransform(pixels, 0, 0, pixels, 0, 0);
    ballCtx.clearRect(0, 0, size, size);
    ballCtx.strokeStyle = "#0b0f2a";
    ballCtx.lineWidth = 2;
    ballCtx.beginPath();
    ballCtx.moveTo(centerX, 0);
    ballCtx.lineTo(centerX, centerY - radius);
    ballCtx.stroke();
    ballCtx.fillStyle = "#0b0f2a";
    ballCtx.fillRect(centerX - 5, centerY - radius - 5, 10, 8);
    ballCtx.beginPath();
    ballCtx.arc(centerX, centerY, radius * 1.012, 0, Math.PI * 2);
    ballCtx.fill();

    const glints = [];
    for (const tile of tiles) {
      const lat = (tile.lat0 + tile.lat1) / 2;
      const lon = (tile.lon0 + tile.lon1) / 2 + angle;
      const base = point(lat, lon);
      const east = point(0, lon + Math.PI / 2);
      const north = point(lat + Math.PI / 2, lon);
      const n = unit([
        base[0] + east[0] * tile.east + north[0] * tile.north,
        base[1] + east[1] * tile.east + north[1] * tile.north,
        base[2] + east[2] * tile.east + north[2] * tile.north,
      ]);

      for (let i = 0; i < lamps.length; i++) {
        const l = lamps[i].dir;
        const facing = n[0] * l[0] + n[1] * l[1] + n[2] * l[2];
        if (facing < 0.08) continue;
        const dz = 2 * facing * n[2] - l[2];
        if (dz > -0.1) continue;
        const far = -1 / dz;
        const x = originX + (2 * facing * n[0] - l[0]) * far * reach;
        const y = originY - (2 * facing * n[1] - l[1]) * far * reach;
        const spot = reach * 0.024 * Math.min(far, 3.2);
        if (x < -spot * 3 || y < -spot * 3 || x > room.width + spot * 3 || y > room.height + spot * 3) continue;
        roomCtx.globalAlpha = Math.min(1, (power[i] * facing * 1.25) / Math.pow(far, 1.5));
        roomCtx.setTransform(1, 0, 0, 1, x, y);
        roomCtx.rotate(Math.atan2(y - originY, x - originX));
        roomCtx.scale(Math.min(2.6, 0.75 + far * 0.4), 1);
        roomCtx.drawImage(sprites[i], -spot, -spot, spot * 2, spot * 2);
      }
      roomCtx.setTransform(1, 0, 0, 1, 0, 0);
      roomCtx.globalAlpha = 1;

      if (base[2] < 0.03) continue;
      const rx = 2 * n[2] * n[0], ry = 2 * n[2] * n[1], rz = 2 * n[2] * n[2] - 1;
      const sky = Math.pow(Math.max(0, ry * 0.5 + 0.5), 1.4);
      let red = 20 + 128 * sky, green = 26 + 142 * sky, blue = 58 + 158 * sky;
      let shine = 0;
      for (let i = 0; i < lamps.length; i++) {
        const l = lamps[i].dir;
        const hit = Math.max(0, rx * l[0] + ry * l[1] + rz * l[2]);
        const glare = Math.pow(hit, 14) * power[i] * 1.7 + Math.pow(hit, 3) * power[i] * 0.34;
        red += lamps[i].rgb[0] * glare;
        green += lamps[i].rgb[1] * glare;
        blue += lamps[i].rgb[2] * glare;
        shine = Math.max(shine, Math.pow(hit, 40) * power[i] * tile.tone);
      }
      const shade = tile.tone * (0.42 + 0.58 * base[2]);
      ballCtx.fillStyle = `rgb(${Math.min(255, red * shade) | 0},${Math.min(255, green * shade) | 0},${Math.min(255, blue * shade) | 0})`;
      ballCtx.beginPath();
      const gapLat = (tile.lat1 - tile.lat0) * 0.07, gapLon = (tile.lon1 - tile.lon0) * 0.07;
      const corners = [
        [tile.lat0 + gapLat, tile.lon0 + gapLon],
        [tile.lat0 + gapLat, tile.lon1 - gapLon],
        [tile.lat1 - gapLat, tile.lon1 - gapLon],
        [tile.lat1 - gapLat, tile.lon0 + gapLon],
      ];
      corners.forEach(([la, lo], k) => {
        const p = point(la, lo + angle);
        const px = centerX + p[0] * radius, py = centerY - p[1] * radius;
        if (k) ballCtx.lineTo(px, py);
        else ballCtx.moveTo(px, py);
      });
      ballCtx.fill();
      if (shine > 0.7) glints.push([centerX + base[0] * radius, centerY - base[1] * radius, shine]);
    }

    ballCtx.globalCompositeOperation = "lighter";
    for (const [x, y, shine] of glints.sort((a, b) => b[2] - a[2]).slice(0, 5)) {
      const reachOut = radius * 0.3 * Math.min(1.5, shine);
      const glow = ballCtx.createRadialGradient(x, y, 0, x, y, reachOut);
      glow.addColorStop(0, "rgba(255,255,255,.95)");
      glow.addColorStop(0.25, "rgba(255,250,235,.4)");
      glow.addColorStop(1, "rgba(255,250,235,0)");
      ballCtx.fillStyle = glow;
      ballCtx.fillRect(x - reachOut, y - reachOut, reachOut * 2, reachOut * 2);
      ballCtx.strokeStyle = "rgba(255,255,255,.75)";
      ballCtx.lineWidth = 1;
      ballCtx.beginPath();
      ballCtx.moveTo(x - reachOut * 1.5, y);
      ballCtx.lineTo(x + reachOut * 1.5, y);
      ballCtx.moveTo(x, y - reachOut * 1.5);
      ballCtx.lineTo(x, y + reachOut * 1.5);
      ballCtx.stroke();
    }
    ballCtx.globalCompositeOperation = "source-over";

    if (!calm) frame = requestAnimationFrame(draw);
  }

  function start() {
    addEventListener("resize", resize);
    resize();
    if (!calm) frame = requestAnimationFrame(draw);
  }

  return {
    parts: [dim, room, ball],
    start,
    destroy() {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
    },
  };
}
