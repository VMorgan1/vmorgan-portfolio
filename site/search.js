/* Search over every case study and exploration, opened from the top right button. */
(() => {
  const here = new URL(".", document.currentScript.src); // This folder, whichever page is open.
  const button = document.getElementById("search-open");
  const panel = document.getElementById("search");
  const input = document.getElementById("search-input");
  const list = document.getElementById("search-results");
  const status = document.getElementById("search-status");
  const plain = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const entries = window.PROJECTS.map((project) => {
    const isCaseStudy = project.kind === "case-study";
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `${here}../designs.html?${project.kind}=${project.slug}`;
    const image = document.createElement("img");
    image.alt = "";
    image.loading = "lazy";
    image.src = `${here}thumbs/${project.slug}.webp`;
    const title = document.createElement("span");
    title.className = "search-title";
    title.textContent = project.title;
    const tag = document.createElement("span");
    tag.className = isCaseStudy ? "tag" : "tag tag-exploration";
    tag.textContent = isCaseStudy ? "Case study" : "Exploration";
    link.append(image, title, tag);
    item.append(link);
    return { item, isCaseStudy, title: plain(project.title), text: plain(`${project.title} ${tag.textContent}`) };
  });

  function show() {
    const query = plain(input.value.trim());
    const words = query.split(/\s+/).filter(Boolean);
    const found = words.length
      ? entries.filter((entry) => words.every((word) => entry.text.includes(word))).sort((a, b) => b.title.startsWith(query) - a.title.startsWith(query))
      : entries.filter((entry) => entry.isCaseStudy);
    list.replaceChildren(...found.map((entry) => entry.item));
    list.scrollTop = 0;
    if (!words.length) status.textContent = "Case studies";
    else if (!found.length) status.textContent = `No designs match “${input.value.trim()}”. Try “wallet” or “dashboard”.`;
    else status.textContent = found.length === 1 ? "1 design" : `${found.length} designs`;
  }

  function open() {
    if (panel.open) return;
    input.value = "";
    show();
    panel.showModal();
    input.focus();
  }

  button.addEventListener("click", open);
  input.addEventListener("input", show);
  document.getElementById("search-close").addEventListener("click", () => panel.close());
  panel.addEventListener("click", (event) => {
    if (event.target === panel) panel.close(); // A click outside the panel.
  });
  panel.addEventListener("keydown", (event) => {
    const links = [...list.querySelectorAll("a")];
    if (event.key === "Enter" && event.target === input) {
      event.preventDefault();
      if (input.value.trim()) links[0]?.click();
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next = links.indexOf(document.activeElement) + (event.key === "ArrowDown" ? 1 : -1);
    if (next < 0) input.focus();
    else links[Math.min(next, links.length - 1)]?.focus();
  });
  document.addEventListener("keydown", (event) => {
    const typing = event.target.closest?.("input, textarea, [contenteditable]");
    const shortcut = (event.key === "k" && (event.ctrlKey || event.metaKey)) || (event.key === "/" && !typing);
    if (!shortcut) return;
    event.preventDefault();
    open();
  });
})();
