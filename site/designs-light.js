/* View all jobs: the cards use the light pictures in thumbs/. The full-size ones load only when a design is opened. */
(() => {
  const here = new URL(".", document.currentScript.src).href;
  const bySlug = new Map(window.PROJECTS.map((project) => [project.slug, project]));
  const slugs = new Map([
    ...window.CASE_STUDIES.map((item) => [item.coverImage, item.slug]),
    ...window.EXPLORATIONS.map((item) => [item.image, item.slug]),
  ]);
  function lighten(image) {
    const slug = slugs.get(image.getAttribute("src"));
    const project = bySlug.get(slug);
    if (!project) return; // No light version: keep the original.
    image.width = project.w; // The real shape, so nothing jumps when the picture arrives.
    image.height = project.h;
    image.sizes = "(max-width: 760px) calc(100vw - 32px), 360px";
    image.srcset = `${here}thumbs/small/${slug}.webp 640w, ${here}thumbs/${slug}.webp 1000w`;
    image.src = `${here}thumbs/${slug}.webp`;
  }
  // Runs right after designs.js adds the cards, before the browser starts loading their pictures.
  const watcher = new MutationObserver((changes) => {
    changes.forEach((change) => change.addedNodes.forEach((card) => card.querySelectorAll?.("img").forEach(lighten)));
    window.resizeExplorationMasonry?.();
  });
  // Fonts can arrive after the cards are measured, and a title may then need another line.
  document.fonts?.addEventListener("loadingdone", () => window.resizeExplorationMasonry?.());
  ["caseStudiesGrid", "explorationGrid"].forEach((id) => watcher.observe(document.getElementById(id), { childList: true }));
})();
