const tocLinks = [...document.querySelectorAll(".guide-toc a[href^='#']")];
const targets = tocLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

function markCurrent() {
  const line = innerHeight * 0.3;
  let current = targets[0];
  for (const t of targets) {
    if (t.getBoundingClientRect().top <= line) current = t;
  }
  for (const a of tocLinks) {
    a.setAttribute("aria-current", String(a.getAttribute("href") === `#${current.id}`));
  }
}

if (targets.length) {
  addEventListener("scroll", markCurrent, { passive: true });
  addEventListener("resize", markCurrent);
  markCurrent();
}
