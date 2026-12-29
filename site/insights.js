/* Insights: draws a card for every article in js/insights.js, then opens one in place at ?read=its-slug. */
(() => {
  const { make, picture, minutes, write, grow, plainClick } = window.Reader;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasMouse = window.matchMedia("(hover: hover) and (min-width: 761px)");
  const desk = document.getElementById("desk");
  const list = document.getElementById("pieces");
  const reader = document.getElementById("reader");
  const outline = document.getElementById("outline");
  const pageTitle = document.title;
  const articles = window.INSIGHTS || [];
  let track = () => {};
  let deskScroll = 0;

  const address = (article) => `./index.html?read=${article.slug}#insights`;

  function facts(article) {
    const row = make("div", "facts");
    row.append(make("span", "tag tag-exploration", article.category), make("span", "", article.date), make("span", "", minutes(article.body)));
    return row;
  }

  /* ---------- The desk ---------- */

  articles.forEach((article) => {
    const piece = make("a", "piece");
    piece.href = address(article);
    piece.dataset.slug = article.slug;
    const cover = make("span", "piece-cover");
    const image = picture({ src: article.previewImage, alt: "" }, true);
    cover.append(image);
    const copy = make("div", "piece-copy");
    copy.append(facts(article), make("h3", "", article.title), make("p", "", article.summary), make("span", "btn btn-dark", "Read insight"));
    // The article's other images wait behind the card and pop out on hover, focus or, on phones, when scrolled to.
    const pops = make("span", "piece-pops");
    article.body.filter((block) => block.type === "image" && block.src !== article.previewImage).slice(0, 3).forEach((block) => {
      const pop = make("span", "piece-pop");
      pop.append(picture({ src: block.src, alt: "" }, true));
      pops.append(pop);
    });
    const card = make("div", "piece-card");
    card.append(cover, copy);
    piece.append(pops, card);
    list.append(piece);
  });

  if ("IntersectionObserver" in window) { // insights.css only uses this where there is no mouse to hover with.
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle("is-popped", entry.isIntersecting));
    }, { rootMargin: "-22% 0px -40% 0px" });
    list.querySelectorAll(".piece").forEach((piece) => watcher.observe(piece));
  }

  // The cards lean towards the mouse, like the designs on the home page.
  let leanX = 0;
  let leanY = 0;
  let aimX = 0;
  let aimY = 0;
  let frame = 0;
  let inView = false; // Costs nothing while another section is on screen.
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }).observe(list);
  function lean() {
    leanX += (aimX - leanX) * 0.08;
    leanY += (aimY - leanY) * 0.08;
    list.style.setProperty("--tilt-x", `${(-leanY * 6).toFixed(2)}deg`);
    list.style.setProperty("--tilt-y", `${(leanX * 8).toFixed(2)}deg`);
    frame = Math.abs(aimX - leanX) + Math.abs(aimY - leanY) > 0.002 ? requestAnimationFrame(lean) : 0;
  }
  window.addEventListener("pointermove", (event) => {
    if (!inView || desk.hidden || calm.matches || !hasMouse.matches) return;
    aimX = event.clientX / window.innerWidth - 0.5;
    aimY = event.clientY / window.innerHeight - 0.5;
    if (!frame) frame = requestAnimationFrame(lean);
  }, { passive: true });

  /* ---------- Reading ---------- */

  function fill(article) {
    const page = write({ head: document.getElementById("reader-head"), body: document.getElementById("reader-body"), outline }, {
      title: article.title,
      summary: article.summary,
      facts: facts(article),
      cover: { src: article.previewImage, alt: article.previewAlt },
      blocks: article.body,
    });
    track = page.track;
    return page.title;
  }
  window.addEventListener("scroll", () => { if (!reader.hidden) track(); }, { passive: true });

  /* ---------- Moving between the desk and an article ---------- */

  function show(article) {
    const opening = Boolean(article);
    let title = null;
    if (opening) {
      if (!desk.hidden) deskScroll = window.scrollY;
      title = fill(article);
    }
    desk.hidden = opening;
    document.documentElement.classList.toggle("is-reading", opening); // Hides the other sections.
    reader.hidden = outline.hidden = !opening;
    document.title = opening ? `${article.title} | VMorgan` : pageTitle;
    window.scrollTo({ top: opening ? 0 : deskScroll, behavior: "instant" });
    if (opening) track();
    return title;
  }

  const topPage = (slug) => list.querySelector(`[data-slug="${CSS.escape(slug)}"] .piece-cover`);
  const wanted = () => {
    const slug = new URLSearchParams(window.location.search).get("read");
    return articles.find((article) => article.slug === slug);
  };
  let current = null;

  // The same page is named before and after, so the browser grows one into the other.
  function go(article) {
    document.documentElement.classList.remove("is-landing");
    const slug = (article || current)?.slug;
    const change = () => {
      const title = show(article);
      current = article || null;
      if (article) title.focus({ preventScroll: true });
      else if (slug) list.querySelector(`[data-slug="${CSS.escape(slug)}"]`)?.focus({ preventScroll: true });
    };
    if (!slug) {
      change();
      return;
    }
    const pictureOn = (reading) => (reading ? reader.querySelector(".is-cover") : topPage(slug));
    grow(pictureOn(!article), change, () => pictureOn(article));
  }

  list.addEventListener("click", (event) => {
    const piece = event.target.closest(".piece");
    if (!piece || !plainClick(event)) return;
    event.preventDefault();
    window.history.pushState({ fromDesk: true }, "", piece.href);
    go(wanted());
  });
  document.querySelectorAll("[data-back]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      if (window.history.state?.fromDesk) window.history.back();
      else {
        window.history.replaceState(null, "", "./index.html#insights");
        go(null);
      }
    });
  });
  // The nav and "Contact me" lead to other sections, so they leave the article first.
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.('a[href^="#"]');
    const section = current && link && !link.closest("#outline, [data-back]") && document.querySelector(link.hash || null);
    if (!section || !plainClick(event)) return;
    event.preventDefault();
    window.history.pushState(null, "", `./index.html${link.hash}`);
    document.documentElement.classList.remove("is-landing");
    current = null;
    show(null);
    section.scrollIntoView({ behavior: "instant" });
  });
  window.addEventListener("popstate", () => {
    if (wanted() !== (current || undefined)) go(wanted());
  });

  if (wanted()) {
    document.documentElement.classList.remove("is-landing");
    current = wanted();
    show(current);
  }
})();
