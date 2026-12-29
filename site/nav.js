/* Side nav, shared by every page: the white circle slides to the current or clicked item. */
window.SideNav = (() => {
  const LEAVE = 300; // Let the circle arrive before opening another page.
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const nav = document.querySelector(".dock:not(.dock-search)");
  const pill = nav.querySelector(".dock-pill");
  const items = [...nav.querySelectorAll(".dock-item")];
  let current = items.find((item) => item.classList.contains("is-active")); // Where the visitor is.
  let chosen = null; // The clicked item keeps the circle until the page finishes scrolling there.
  let shown = null;
  let settleTimer = 0;

  // Works from the item's own position, so it moves up and down on desktop, left and right on phones.
  function move(item, slide = true) {
    pill.classList.toggle("is-moving", slide && Boolean(shown));
    pill.classList.add("is-ready");
    pill.style.width = `${item.offsetWidth}px`;
    pill.style.height = `${item.offsetHeight}px`;
    pill.style.transform = `translate(${item.offsetLeft}px, ${item.offsetTop}px)`;
    shown = item;
    items.forEach((other) => other.classList.toggle("is-active", other === item));
  }

  function mark(item) {
    current = item;
    items.forEach((other) => {
      if (other === item) other.setAttribute("aria-current", item.dataset.section ? "true" : "page");
      else other.removeAttribute("aria-current");
    });
    if (!chosen && item !== shown) move(item);
  }

  function release() {
    chosen = null;
    if (current !== shown) move(current);
  }
  function settleSoon(wait) {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(release, wait);
  }

  items.forEach((item) => {
    item.addEventListener("click", (event) => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      chosen = item;
      const wasThere = item === shown;
      move(item);
      if (item.dataset.section) {
        settleSoon(400);
        return;
      }
      window.clearTimeout(settleTimer);
      if (calm.matches || wasThere) return;
      event.preventDefault();
      window.setTimeout(() => {
        window.location.href = item.href;
      }, LEAVE);
    });
  });
  window.addEventListener("scroll", () => {
    if (chosen?.dataset.section) settleSoon(160);
  }, { passive: true });
  window.addEventListener("resize", () => move(shown, false));
  // Coming back with the browser's Back button: return the circle to where the visitor is.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) release();
  });

  nav.classList.add("has-pill");
  mark(current);
  return { items, mark };
})();
