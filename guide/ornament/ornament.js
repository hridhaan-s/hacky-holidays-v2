/* Lighting PCB Ornament guide — highlights the current section and part
   in the left navigation while you scroll. No dependencies. */
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.toc .toc-item'));
  var sections = Array.prototype.slice.call(document.querySelectorAll('.overview, .guide-card'));
  var partLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-parts a'));
  var partHeads = partLinks.map(function (a) {
    return document.getElementById(a.getAttribute('href').slice(1));
  });

  var bar = document.querySelector('.sidebar');
  var lastCurrent = -1;

  function topOf(el) {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  // On narrow screens the navigation is one horizontal row, so keep the
  // current section visible in it.
  function centerCurrent() {
    if (!bar || window.innerWidth > 1100 || !items[lastCurrent]) return;
    var link = items[lastCurrent].querySelector('a');
    if (!link) return;
    var barRect = bar.getBoundingClientRect();
    var linkRect = link.getBoundingClientRect();
    var left = bar.scrollLeft + (linkRect.left - barRect.left)
             - (bar.clientWidth - linkRect.width) / 2;
    if (Math.abs(left - bar.scrollLeft) > 4) {
      bar.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }
  }

  function update() {
    var offset = window.innerWidth <= 1100 ? 110 : 120;
    var y = window.scrollY + offset;

    // current section
    var current = 0;
    sections.forEach(function (sec, i) {
      if (topOf(sec) <= y) current = i;
    });
    items.forEach(function (item, i) {
      item.classList.toggle('current', i === current);
    });
    if (current !== lastCurrent) {
      lastCurrent = current;
      centerCurrent();
    }

    // current part within the current section
    var sec = sections[current];
    var currentPart = -1;
    partLinks.forEach(function (link, i) {
      var head = partHeads[i];
      if (head && sec && sec.contains(head) && topOf(head) <= y) currentPart = i;
    });
    partLinks.forEach(function (link, i) {
      link.classList.toggle('current', i === currentPart);
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      update();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    centerCurrent();
    onScroll();
  });
  update();

  // Deep links like page#guide-4 or page#part-4-2: the browser jumps to the
  // anchor before the web fonts finish loading, and the text above the anchor
  // changes height when they swap in. Jump again once everything is ready, so
  // the link lands on the right heading.
  function fixHashTarget() {
    if (!location.hash) return;
    var id = decodeURIComponent(location.hash.slice(1));
    var target = document.getElementById(id);
    if (!target) return;
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';   // jump, don't animate
    target.scrollIntoView({ block: 'start' });
    root.style.scrollBehavior = prev;
    update();
  }
  if (document.readyState === 'complete') fixHashTarget();
  else window.addEventListener('load', fixHashTarget);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fixHashTarget);
})();
