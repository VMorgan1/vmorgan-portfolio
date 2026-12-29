/* Opens a case study or exploration as a reading page, on top of the page you are on. That page waits
   underneath untouched, so closing returns to the same spot. The address gets ?view=its-slug. */
window.DesignView = (() => {
  const { here, site, make, minutes, write, grow, plainClick, zoom } = window.Reader;
  const root = document.documentElement;
  const search = document.getElementById("search");
  const underneath = document.querySelectorAll("main, .page-shell");
  const pageTitle = document.title;
  const sizes = new Map(window.PROJECTS.map((project) => [project.slug, project]));
  const order = (list) => window.PROJECTS.map((project) => list.find((item) => item.slug === project.slug)).filter(Boolean);
  const caseStudies = order(window.CASE_STUDIES);
  const explorations = order(window.EXPLORATIONS);
  const state = { open: false, returning: false };
  let current = null;
  let page = null; // What Reader.write gave back.
  let opener = null; // The link or card that was clicked.
  let fromSearch = false;
  let scrollBefore = 0;

  /* ---------- The page itself ---------- */

  const layer = make("div", "case");
  layer.hidden = true;
  layer.setAttribute("role", "dialog");
  layer.setAttribute("aria-label", "Design");
  const back = make("button", "btn btn-light", "Close");
  back.type = "button";
  const backRow = make("div", "reader-back");
  backRow.append(back);
  const article = make("article", "reader");
  const head = make("header", "reader-head");
  const body = make("div", "reader-body");
  const end = make("div", "reader-end");
  const outline = make("nav", "outline");
  outline.setAttribute("aria-label", "Parts of this case study");
  article.append(backRow, head, body, end);
  layer.append(article, outline);
  document.body.append(layer);

  const isCaseStudy = (item) => caseStudies.includes(item);
  const siblings = (item) => (isCaseStudy(item) ? caseStudies : explorations);
  const find = (slug) => slug && [...caseStudies, ...explorations].find((item) => item.slug === slug);

  function button(className, text, action) {
    const element = make("button", `btn ${className}`, text);
    element.type = "button";
    element.addEventListener("click", action);
    return element;
  }

  async function share(item, control) {
    const url = `${site}designs.html?${isCaseStudy(item) ? "case-study" : "design"}=${item.slug}`;
    try {
      if (navigator.share) await navigator.share({ title: item.title, url });
      else {
        await navigator.clipboard.writeText(url);
        control.textContent = "Link copied";
        window.setTimeout(() => { control.textContent = "Share"; }, 1800);
      }
    } catch { /* The person closed the share menu, or copying is blocked. */ }
  }

  function fill(item) {
    const study = isCaseStudy(item);
    const blocks = item.body || [];
    const size = sizes.get(item.slug);
    const facts = make("div", "facts");
    facts.append(make("span", study ? "tag" : "tag tag-exploration", study ? "Case study" : "Exploration"));
    if (item.date) facts.append(make("span", "", item.date));
    const time = minutes(blocks);
    if (!time.startsWith("1 ")) facts.append(make("span", "", time)); // Mostly pictures: a reading time says nothing.
    page = write({ head, body, outline }, {
      title: item.title,
      summary: study ? item.summary : blocks.length ? "" : item.description.trim(),
      facts,
      cover: { src: item.coverImage || item.image, alt: item.coverAlt || item.title, w: size.w, h: size.h, small: `${here}thumbs/${item.slug}.webp` },
      blocks,
    });
    // Tall designs get a narrower frame, so most of the picture fits on the screen.
    body.querySelector(".is-cover").style.maxWidth = `${Math.round(Math.min(1000, Math.max(440, (880 * size.w) / size.h)))}px`;
    outline.hidden = !page.parts.length;

    const list = siblings(item);
    const next = list[(list.indexOf(item) + 1) % list.length];
    const shareButton = button("btn-light", "Share", () => share(item, shareButton));
    end.replaceChildren(button("btn-dark", study ? "Next case study" : "Next exploration", () => turnTo(next)), shareButton);
    if (item.postUrl || item.xUrl) {
      const post = make("a", "btn btn-light", item.postLabel || "View in X");
      post.href = item.postUrl || item.xUrl;
      post.target = "_blank";
      post.rel = "noopener";
      end.append(post);
    }
    end.append(button("btn-light", "Close", close));
  }

  /* ---------- Opening and closing ---------- */

  function addressOf(item) {
    const url = new URL(window.location.href);
    ["view", "case-study", "design"].forEach((name) => url.searchParams.delete(name));
    if (item) url.searchParams.set("view", item.slug);
    return url.href;
  }

  // The picture on the page underneath that this design opened from, if it is on screen.
  const FRAMES = ".project-frame, .project-visual, .masonry-visual, img";
  function pictureOf(item) {
    const spots = [opener, ...document.querySelectorAll(`a.project[href$="=${item.slug}"], [data-view="${item.slug}"]`)];
    return spots.filter((spot) => spot?.isConnected && (spot.dataset.view || spot.href || "").endsWith(item.slug)).map((spot) => spot.querySelector(FRAMES)).find((frame) => {
      const box = frame?.getBoundingClientRect();
      return box?.width && box.bottom > 0 && box.right > 0 && box.top < window.innerHeight && box.left < window.innerWidth;
    }) || null;
  }

  function reveal(item) {
    if (!state.open) {
      scrollBefore = window.scrollY;
      fromSearch = search.open;
    }
    if (search.open) search.close();
    state.open = true;
    current = item;
    fill(item);
    layer.hidden = false;
    layer.setAttribute("aria-label", item.title);
    root.classList.add("has-case");
    underneath.forEach((part) => { part.inert = true; });
    layer.scrollTo({ top: 0, behavior: "instant" });
    document.title = `${item.title} | VMorgan`;
    page.title.focus({ preventScroll: true });
    page.track();
    window.dispatchEvent(new Event("designview"));
  }

  function conceal() {
    state.returning = true; // Focus goes back to the design; the canvas must not slide to it.
    state.open = false;
    current = null;
    if (zoom.open) zoom.close();
    layer.hidden = true;
    body.replaceChildren(); // Stops a playing video.
    root.classList.remove("has-case");
    underneath.forEach((part) => { part.inert = false; });
    window.scrollTo({ top: scrollBefore, behavior: "instant" });
    document.title = pageTitle;
    if (fromSearch) search.showModal();
    opener?.focus({ preventScroll: true, focusVisible: false });
    window.setTimeout(() => { state.returning = false; }, 300);
    window.dispatchEvent(new Event("designview"));
  }

  const cover = () => body.querySelector(".is-cover");
  function show(item) {
    if (item) grow(state.open ? null : pictureOf(item), () => reveal(item), () => (opener ? cover() : null));
    else {
      const last = current;
      const box = cover().getBoundingClientRect();
      grow(box.bottom > 0 ? cover() : null, conceal, () => pictureOf(last));
    }
  }

  function open(item, from) {
    if (!state.open) {
      opener = from;
      window.history.pushState({ designView: true }, "", addressOf(item)); // The browser's Back button closes it too.
    } else window.history.replaceState(window.history.state, "", addressOf(item));
    show(item);
  }
  function turnTo(item) {
    window.history.replaceState(window.history.state, "", addressOf(item));
    reveal(item);
  }
  function close() {
    if (!state.open) return;
    if (window.history.state?.designView) window.history.back(); // popstate below does the closing.
    else {
      window.history.replaceState(null, "", addressOf(null));
      show(null);
    }
  }
  const wanted = () => {
    const query = new URLSearchParams(window.location.search);
    return find(query.get("view") || query.get("case-study") || query.get("design"));
  };

  back.addEventListener("click", close);
  layer.addEventListener("scroll", () => page?.track(), { passive: true });
  window.addEventListener("popstate", () => {
    const item = wanted();
    if (item && item !== current) show(item);
    else if (!item && state.open) show(null);
  });

  // Links to a design, on the canvas, in search or anywhere else.
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href]");
    if (!link || event.defaultPrevented || !plainClick(event)) return;
    const url = new URL(link.href);
    const item = url.pathname.endsWith("/designs.html") && find(url.searchParams.get("case-study") || url.searchParams.get("design"));
    if (!item) return;
    event.preventDefault();
    open(item, link);
  });
  // A section in the side nav: leave the design, then let the link scroll there.
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.('.dock a[href^="#"]');
    if (!link || !state.open || !plainClick(event)) return;
    window.history.replaceState(null, "", addressOf(null));
    fromSearch = false;
    opener = null;
    conceal();
  }, true);
  document.addEventListener("keydown", (event) => {
    if (!state.open || zoom.open || search.open || event.target.closest?.("input, textarea, video")) return;
    if (event.key === "Escape") close();
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const list = siblings(current);
    turnTo(list[(list.indexOf(current) + step + list.length) % list.length]);
  });

  /* ---------- The designs page: its cards open here instead of in the old pop-ups ---------- */

  if (document.getElementById("explorationGrid")) {
    const inOrder = (list, from) => list.map((item) => from.find((other) => other.slug === item.slug));
    // The same order as designs.js in the live site.
    const age = (item) => Date.parse(item.dateAdded || item.date || "") || Number(item.sortOrder) || 0;
    const newest = inOrder([...window.EXPLORATIONS].sort((a, b) => age(b) - age(a)), explorations);
    const itemOf = (card) => (card.dataset.exploration === undefined ? window.CASE_STUDIES[card.dataset.caseStudy] : newest[card.dataset.exploration]);
    const label = () => document.querySelectorAll("[data-case-study], [data-exploration]").forEach((card) => { card.dataset.view = itemOf(card).slug; });
    const start = (event) => {
      const card = event.target.closest?.("[data-case-study], [data-exploration]");
      if (!card || (event.type === "keydown" && event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      open(find(card.dataset.view), card);
    };
    document.addEventListener("click", start, true);
    document.addEventListener("keydown", start, true);
    document.addEventListener("DOMContentLoaded", label);
  }

  // A shared link. It is renamed to ?view= so the old pop-ups on the designs page leave it alone.
  if (wanted()) {
    window.history.replaceState(window.history.state, "", addressOf(wanted()));
    reveal(wanted());
  }
  return state;
})();
