const HORN = 14.64;
const ROWS = 9;

const glyphs = {
  A: ".###.#...##...#######...##...##...#",
  B: "####.#...##...#####.#...##...#####.",
  C: ".###.#...##....#....#....#...#.###.",
  D: "####.#...##...##...##...##...#####.",
  E: "######....#....####.#....#....#####",
  F: "######....#....####.#....#....#....",
  G: ".###.#...##....#.####...##...#.####",
  H: "#...##...##...#######...##...##...#",
  I: "###.#..#..#..#..#.###",
  J: "..###...#....#....#....#.#..#..##..",
  K: "#...##..#.#.#..##...#.#..#..#.#...#",
  L: "#....#....#....#....#....#....#####",
  M: "#...###.###.#.##.#.##...##...##...#",
  N: "#...###..##.#.##..###...##...##...#",
  O: ".###.#...##...##...##...##...#.###.",
  P: "####.#...##...#####.#....#....#....",
  Q: ".###.#...##...##...##.#.##..#..##.#",
  R: "####.#...##...#####.#.#..#..#.#...#",
  S: ".#####....#.....###.....#....#####.",
  T: "#####..#....#....#....#....#....#..",
  U: "#...##...##...##...##...##...#.###.",
  V: "#...##...##...##...##...#.#.#...#..",
  W: "#...##...##...##.#.##.#.###.###...#",
  X: "#...##...#.#.#...#...#.#.#...##...#",
  Y: "#...##...#.#.#...#....#....#....#..",
  Z: "#####....#...#...#...#...#....#####",
  0: ".###.#...##..###.#.###..##...#.###.",
  1: ".#.##..#..#..#..#.###",
  2: ".###.#...#....#...#...#...#...#####",
  3: "#####...#...#.....#.....##...#.###.",
  4: "...#...##..#.#.#..#.#####...#....#.",
  5: "######....####.....#....##...#.###.",
  6: "..##..#...#....####.#...##...#.###.",
  7: "#####....#...#...#...#....#....#...",
  8: ".###.#...##...#.###.#...##...#.###.",
  9: ".###.#...##...#.####....#...#..##..",
  $: "..#...#####.#...###...#.#####...#..",
  "/": "....#....#...#...#...#...#....#....",
  ":": "..####..####..",
  "(": "..#.#.#..#..#...#...#",
  ")": "#...#...#..#..#.#.#..",
  "*": "..#....#...###.#####.###...#....#..",
  "~": "..#....##...#.#..#...##..###...#...",
  " ": ".....................",
};

const colours = {
  amber: "#ffb52e",
  red: "#ff4257",
  green: "#52f08c",
  white: "#fff1d0",
};

const message = [
  ["amber", "NOTHING BEATS A "],
  ["red", "HACKY HOLIDAY "],
  ["green", "* "],
  ["amber", "AND RIGHT NOW YOU CAN GET "],
  ["green", "$5/HR PER PCB "],
  ["red", "* "],
  ["white", "~ NOW PLAYING: NOTHING BEATS A JET2 HOLIDAY (KARAOKE) "],
  ["green", "* "],
];

const hornLine = [["green", "$5/HR PER PCB"]];

function columns(parts) {
  const out = [];
  for (const [colour, text] of parts) {
    for (const char of text) {
      const rows = glyphs[char] || glyphs[" "];
      const width = rows.length / 7;
      for (let x = 0; x < width; x++) {
        let bits = 0;
        for (let y = 0; y < 7; y++) if (rows[y * width + x] === "#") bits |= 1 << y;
        out.push([bits, colour]);
      }
      out.push([0, colour]);
    }
  }
  return out;
}

function dot(pitch, pixels, colour) {
  const canvas = document.createElement("canvas");
  const size = canvas.width = canvas.height = Math.round(pitch * 2 * pixels);
  const ctx = canvas.getContext("2d");
  const mid = size / 2, core = pitch * 0.37 * pixels;
  if (colour) {
    const glow = ctx.createRadialGradient(mid, mid, core * 0.6, mid, mid, mid);
    glow.addColorStop(0, colour + "66");
    glow.addColorStop(1, colour + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }
  ctx.fillStyle = colour || "#1b1f3f";
  ctx.beginPath();
  ctx.arc(mid, mid, core, 0, Math.PI * 2);
  ctx.fill();
  if (colour) {
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.beginPath();
    ctx.arc(mid - core * 0.25, mid - core * 0.25, core * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

export function createSign({ music, calm }) {
  const canvas = document.createElement("canvas");
  canvas.className = "rot-sign";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Nothing beats a Hacky Holiday, and right now you can get $5 an hour per PCB. Now playing: Nothing Beats a Jet2 Holiday, karaoke.");
  const ctx = canvas.getContext("2d");
  const scroll = columns(message);
  const horn = columns(hornLine);
  const calmLine = columns(message.slice(0, 2));
  let pitch = 6, pixels = 1, across = 0, sprites = {}, frame = 0, shown = "";

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    pixels = Math.min(2, devicePixelRatio || 1);
    pitch = height / ROWS;
    across = Math.ceil(width / pitch);
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
    sprites = { off: dot(pitch, pixels) };
    for (const name in colours) sprites[name] = dot(pitch, pixels, colours[name]);
    shown = "";
    cancelAnimationFrame(frame);
    paint();
  }

  function paint() {
    const t = music.currentTime || 0;
    const still = calm ? calmLine : t >= HORN && t < HORN + 2.3 && !music.paused ? horn : null;
    const offset = still ? 0 : Math.floor(performance.now() / 34) % scroll.length;
    const key = still ? `still${still.length}` : `scroll${offset}`;
    if (key !== shown) {
      shown = key;
      const pad = still ? Math.max(0, Math.floor((across - still.length) / 2)) : 0;
      const step = pitch * pixels, half = step / 2;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let pass = 0; pass < 2; pass++) {
        for (let x = 0; x < across; x++) {
          const column = still ? still[x - pad] : scroll[(x + offset) % scroll.length];
          for (let y = 0; y < 7; y++) {
            const lit = column && column[0] & (1 << y);
            if (Boolean(lit) !== Boolean(pass)) continue;
            ctx.drawImage(lit ? sprites[column[1]] : sprites.off, x * step - half, (y + 1) * step - half);
          }
        }
      }
    }
    if (!calm) frame = requestAnimationFrame(paint);
  }

  return {
    canvas,
    start() {
      addEventListener("resize", resize);
      resize();
    },
    destroy() {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
    },
  };
}
