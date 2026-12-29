/* Services: scrolling closes one service while the next one opens. Pressing a name goes to it.
   index.html#ai goes to that service directly. */
(() => {
  const section = document.getElementById("services");
  const stage = section.querySelector(".offer-stage");
  const column = section.querySelector(".offer-column");
  const list = section.querySelector(".services");
  const services = [...section.querySelectorAll(".service")];
  const names = services.map((service) => service.querySelector("summary"));
  const panels = services.map((service) => service.querySelector(".panel"));
  const wide = window.matchMedia("(min-width: 1101px)");
  const small = window.matchMedia("(max-width: 760px)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const last = services.length - 1;
  let pinned = false;
  let steps = []; // Where each service starts, rests and ends, in pixels scrolled through the section.
  let lead = 0; // Wide screens that are too short: how far the heading moves away first.
  let sizes = { width: 0, height: 0 };
  let active = -1;

  /* ---------- Measuring ---------- */

  function release() {
    pinned = false;
    active = -1;
    section.classList.remove("is-pinned");
    section.style.height = column.style.transform = "";
    services.forEach((service, index) => {
      service.classList.remove("is-on", "is-past");
      service.style.removeProperty("--open");
      service.style.removeProperty("--seen");
      panels[index].style.height = "";
      panels[index].inert = false;
      names[index].removeAttribute("aria-expanded");
      service.open = !index;
      service.setAttribute("name", "service");
    });
  }

  function pin() {
    pinned = true;
    section.classList.add("is-pinned");
    column.style.transform = "";
    services.forEach((service) => { service.removeAttribute("name"); });
    services.forEach((service) => { service.open = true; });
  }

  // Side by side: every service gets an equal stretch of scrolling.
  function measureWide() {
    const top = stage.getBoundingClientRect().top;
    const listTop = list.getBoundingClientRect().top - top;
    const bottom = listTop + Math.max(list.offsetHeight, ...panels.map((panel) => panel.offsetTop + panel.offsetHeight));
    lead = Math.max(0, bottom + 90 - stage.clientHeight);
    if (lead > listTop + panels[0].offsetTop - 12) return 0; // Far too short to hold still: names open when pressed.
    const stretch = Math.max(300, stage.clientHeight * 0.5);
    steps = services.map((_, index) => {
      const start = lead + index * stretch;
      return { start, rest: index ? start + stretch / 2 : 0 };
    });
    return lead + services.length * stretch;
  }

  // In place: each one scrolls through if it is long, then closes while the next name rises to the top.
  function measureStacked() {
    const TOP = small.matches ? 72 : 92;
    const BOTTOM = small.matches ? 96 : 40; // Room for the menu on phones.
    const floor = stage.clientHeight - BOTTOM;
    panels.forEach((panel) => { panel.style.height = "auto"; });
    const heights = panels.map((panel) => panel.offsetHeight);
    const nameHeights = names.map((name) => name.offsetHeight);
    const after = column.getBoundingClientRect().bottom - services[last].getBoundingClientRect().bottom;
    let nameTop = list.getBoundingClientRect().top - stage.getBoundingClientRect().top;
    let at = 0;
    steps = services.map((_, index) => {
      const from = index ? nameTop - TOP : 0;
      const end = nameTop + nameHeights[index] + heights[index] + (index === last ? after : 0);
      const to = Math.max(from, end - floor);
      const step = { height: heights[index], from, to, start: at, rest: at, turn: at + (to - from) + 90, end: 0 };
      step.end = index === last ? step.turn : step.turn + (floor - TOP) * 0.85;
      at = step.end;
      nameTop += nameHeights[index];
      return step;
    });
    return at;
  }

  function measure() {
    if (!stage.clientHeight) return; // Hidden while an insight is open.
    const place = pinned && isHere() ? Math.max(0, active) : -1;
    if (calm.matches) {
      if (pinned || section.classList.contains("is-pinned")) release();
      return;
    }
    if (!pinned) pin();
    services.forEach((service, index) => {
      service.style.removeProperty("--open");
      panels[index].style.height = "";
    });
    column.style.transform = "";
    const travel = wide.matches ? measureWide() : measureStacked();
    if (!travel) {
      release();
      return;
    }
    section.style.height = `${Math.round(stage.offsetHeight + travel)}px`;
    active = -1;
    const turned = sizes.width && sizes.width !== stage.clientWidth;
    sizes = { width: stage.clientWidth, height: stage.clientHeight };
    if (turned && place >= 0) goTo(place, "instant"); // Turning the phone keeps you on the same service.
    follow();
  }

  /* ---------- Following the scroll ---------- */

  const isHere = () => {
    const box = section.getBoundingClientRect();
    return box.top < window.innerHeight / 2 && box.bottom > window.innerHeight / 2;
  };

  function mark(index) {
    if (index === active) return;
    active = index;
    services.forEach((service, other) => {
      service.classList.toggle("is-on", other === index);
      service.classList.toggle("is-past", other < index);
      panels[other].inert = other !== index;
      names[other].setAttribute("aria-expanded", String(other === index));
    });
  }

  function follow() {
    if (!pinned) return;
    const box = section.getBoundingClientRect();
    if (active >= 0 && (box.top > window.innerHeight * 1.5 || box.bottom < -window.innerHeight * 0.5)) return;
    const y = Math.max(0, -box.top);
    if (wide.matches) {
      column.style.transform = lead ? `translateY(${-Math.min(y, lead)}px)` : "";
      mark(Math.max(0, steps.findLastIndex((step) => y >= step.start)));
      return;
    }
    const index = Math.max(0, steps.findLastIndex((step) => y >= step.start));
    const step = steps[index];
    const next = steps[index + 1];
    const turn = next ? Math.min(1, Math.max(0, (y - step.turn) / (step.end - step.turn))) : 0;
    const offset = turn ? step.to + (next.from - step.to) * turn : Math.min(step.to, step.from + y - step.start);
    column.style.transform = `translateY(${-offset}px)`;
    services.forEach((service, other) => {
      const open = other === index ? 1 - turn : other === index + 1 ? turn : 0;
      panels[other].style.height = `${steps[other].height * open}px`;
      service.style.setProperty("--open", open.toFixed(3));
      service.style.setProperty("--seen", other < index ? 0 : other === index && index < last ? (1 - turn).toFixed(3) : 1);
    });
    mark(turn > 0.5 ? index + 1 : index);
  }

  function goTo(index, behavior) {
    const top = section.getBoundingClientRect().top + window.scrollY + steps[index].rest + (index && !wide.matches ? 2 : 0);
    window.scrollTo({ top, behavior });
  }

  /* ---------- Names and addresses ---------- */

  function openFromAddress() {
    const wanted = services.findIndex((service) => `#${service.dataset.service}` === window.location.hash);
    if (wanted < 0) return;
    if (pinned) {
      goTo(wanted, "instant");
      return;
    }
    services[wanted].open = true;
    (wide.matches ? section : services[wanted]).scrollIntoView({ behavior: "instant" });
  }

  services.forEach((service, index) => {
    names[index].addEventListener("click", (event) => {
      if (pinned) {
        event.preventDefault();
        goTo(index, "smooth");
      } else if (wide.matches && service.open) event.preventDefault(); // The right side is never left empty.
    });
    service.addEventListener("toggle", () => {
      if (pinned || !service.open) return;
      services.forEach((other) => { if (other !== service) other.open = false; });
      // On phones, closing a long one above can push this off screen, so bring its name back.
      if (!wide.matches && service.getBoundingClientRect().top < 0) service.scrollIntoView({ block: "start", behavior: "instant" });
    });
  });

  // Closed services hide their pictures from the browser's own lazy loading, so fetch them all as you get near.
  const near = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    near.disconnect();
    section.querySelectorAll(".shot img").forEach((image) => { image.loading = "eager"; });
  }, { rootMargin: "100% 0px" });
  near.observe(section);

  let waiting = 0;
  new ResizeObserver(() => {
    if (stage.clientWidth === sizes.width && stage.clientHeight === sizes.height) return;
    window.cancelAnimationFrame(waiting);
    waiting = window.requestAnimationFrame(measure);
  }).observe(stage);
  document.fonts?.addEventListener("loadingdone", measure);
  calm.addEventListener("change", measure);
  window.addEventListener("scroll", follow, { passive: true });
  window.addEventListener("hashchange", openFromAddress);
  measure();
  openFromAddress();
})();
