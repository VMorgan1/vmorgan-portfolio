/* The reading page, shared by insights (insights.js) and by case studies and explorations (design-view.js). */
window.Reader = (() => {
  const here = new URL(".", document.currentScript.src); // This folder, whichever page is open.
  const site = new URL("../", here); // The site itself, where the pages and full-size images live.
  const WORDS_A_MINUTE = 220;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }
  const source = (path) => new URL(encodeURI(path), site).href;

  function picture(image, eager) {
    const element = make("img");
    element.alt = image.alt || "";
    if (!eager) element.loading = "lazy";
    element.decoding = "async";
    if (image.w) { // Known size: the page doesn't jump, and the small version shows until the full one arrives.
      element.width = image.w;
      element.height = image.h;
      element.style.background = `url("${image.small}") center / 100% 100%`;
      element.addEventListener("load", () => { element.style.background = ""; }, { once: true });
    }
    element.src = source(image.src);
    return element;
  }

  function minutes(blocks) {
    const words = blocks.map((block) => block.content || (block.items || []).join(" ")).join(" ").split(/\s+/).length;
    return `${Math.max(1, Math.round(words / WORDS_A_MINUTE))} min read`;
  }

  /* ---------- Enlarged image ---------- */

  const zoom = make("dialog", "zoom");
  zoom.setAttribute("aria-label", "Enlarged image");
  const zoomClose = make("button", "", "Close");
  zoomClose.type = "button";
  zoom.append(make("div", "zoom-scroll"), zoomClose);
  document.body.append(zoom);
  zoom.addEventListener("click", (event) => {
    if (!event.target.closest(".zoom-scroll")) zoom.close(); // The Close button or a click outside.
  });

  function plate(image, eager) {
    const button = make("button", "plate");
    button.type = "button";
    button.setAttribute("aria-label", `Enlarge image: ${image.alt || "article image"}`);
    button.append(picture(image, eager));
    button.addEventListener("click", () => {
      zoom.querySelector(".zoom-scroll").replaceChildren(picture({ src: image.src, alt: image.alt }, true));
      zoom.showModal();
    });
    return button;
  }

  function film(block) {
    const frame = make("div", "plate is-film");
    const video = make("video");
    video.controls = video.playsInline = true;
    video.preload = "none";
    if (block.poster) video.poster = source(block.poster);
    video.src = source(block.src);
    frame.append(video);
    return frame;
  }

  /* ---------- Writing a page ---------- */

  // Fills the head, body and outline. Gives back the title and a function that marks the part being read.
  function write({ head, body, outline }, { title, summary, facts, cover, blocks }) {
    const heading = make("h1", "", title);
    heading.tabIndex = -1;
    head.replaceChildren(facts, heading);
    if (summary) head.append(make("p", "", summary));

    const top = plate(cover, true);
    top.classList.add("is-cover");
    body.replaceChildren(top);
    const parts = [];
    const paragraphs = [];
    blocks.forEach((block, index) => {
      if (block.type === "image") {
        if (index || block.src !== cover.src) body.append(plate(block)); // The cover is already on top.
      } else if (block.type === "video") {
        if (block.src) body.append(film(block));
      } else if (block.type === "heading") {
        const small = block.level > 2;
        const element = make(small ? "h3" : "h2", "", block.content);
        if (!small) parts.push(element);
        body.append(element);
      } else if (block.type === "paragraph") {
        const paragraph = make("p", "", block.content);
        paragraphs.push(paragraph);
        body.append(paragraph);
      } else if (block.type === "list") {
        const items = make("ul");
        items.append(...block.items.map((item) => make("li", "", item)));
        body.append(items);
      }
    });
    paragraphs[0]?.classList.add("is-opening-line");
    const last = paragraphs.at(-1);
    if (last && last === body.lastElementChild && last !== paragraphs[0] && last.textContent.length < 140) last.classList.add("is-last-line");

    outline.replaceChildren(...[head, ...parts].map((stop) => {
      const link = make("a");
      link.href = "#";
      link.append(make("span", "", stop === head ? "Start" : stop.textContent));
      link.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation(); // Not a link to a section of the page.
        stop.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: stop === head ? "center" : "start" });
      });
      return link;
    }));

    function track() {
      const passed = parts.filter((part) => part.getBoundingClientRect().top < window.innerHeight * 0.4).length;
      [...outline.children].forEach((link, index) => {
        if (index === passed) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    }
    return { title: heading, parts, track };
  }

  /* ---------- One picture grows into the other ---------- */

  // change() swaps the pages; before and after() give the picture that is the same on both, if there is one.
  function grow(before, change, after) {
    if (!document.startViewTransition || calm.matches) {
      change();
      return Promise.resolve();
    }
    if (before) before.style.viewTransitionName = "top-page";
    let to = null;
    const move = document.startViewTransition(() => {
      window.clearTimeout(late);
      if (before) before.style.viewTransitionName = "";
      change();
      to = after();
      if (to) to.style.viewTransitionName = "top-page";
    });
    // On a busy computer the animation can be slow to start: open straight away instead of leaving the click unanswered.
    const late = window.setTimeout(() => move.skipTransition(), 350);
    move.ready.catch(() => {});
    return move.finished.finally(() => {
      if (to) to.style.viewTransitionName = "";
    });
  }

  const plainClick = (event) => !(event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
  return { here, site, make, picture, minutes, write, grow, plainClick, zoom };
})();
