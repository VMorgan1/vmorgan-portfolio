/* Me: point at a company (or tap it) and a card pops up with its logo and what I did there.
   Text comes from the CV; Pharmachain's from its case study. */
(() => {
  const JOBS = {
    luzora: { name: "Luzora", what: "Gamified task and routine platform", role: "Founder, product designer and builder", when: "2025 - present", logo: "luzora.svg", link: ["Visit luzora.app", "https://luzora.app"], did: ["Designed and built it end to end, from concept to working software, using AI-assisted development.", "Designed the onboarding, dashboard, tasks, schedules, and a system of points, ranks and badges.", "Created the brand and design system, and carried both into the coded product."] },
    swiftwings: { name: "Swiftwings", what: "Private jet booking SaaS", role: "UI/UX designer", when: "2023 - 2024", logo: "swiftwings.svg", study: "swiftwings-case-study", did: ["Created high-fidelity prototypes that let people book private jets with ease.", "Designed reusable UI components that made design and handoff faster.", "Worked closely with developers and stakeholders to keep the design consistent."] },
    hackerx: { name: "HackerX", what: "Web3 coding", role: "UI/UX designer", when: "2023", logo: "hackerx.svg", did: ["Developed the brand identity, UI components and marketing materials.", "Ran research and user testing with builders, hackers and learners to improve the platform."] },
    deeproots: { name: "Deeproots", what: "Web3 project", role: "UI/UX designer", when: "2025", logo: "deeproots.svg", did: ["Designed websites and apps for several products launching on the blockchain.", "Led design and branding.", "Turned management briefs and product documents into designs ready for development."] },
    "second-wallet": { name: "Second Wallet", what: "Loan management system", role: "Product designer", when: "2023 - 2024", logo: "second-wallet.svg", study: "second-wallet-advanced-loan-management-system", did: ["Designed the complete loan management system, from research to high-fidelity screens.", "Structured the dashboard and information so loans are processed more efficiently.", "Worked with developers and stakeholders on handoff, scalability and compliance."] },
    pharmachain: { name: "Pharmachain", what: "Medicine access and delivery", role: "Product designer", logo: "pharmachain.webp", mark: true, study: "pharmachain-medicine-access-and-delivery", did: ["Designed the website and web apps for finding, ordering and delivering medicine.", "Designed the admin panel, where the team responds to orders and tracks activity.", "Researched with hospitals, HMOs and pharmacies, and worked closely with the founder and engineers."] },
    mufasa: { name: "Mufasa", what: "Web3 community project", role: "Brand and campaign design", when: "2024", logo: "mufasa.webp", mark: true, did: ["Designed launch countdowns, contest posters and social graphics for the community."] },
    "almost-broke": { name: "Almost Broke", what: "Design agency", role: "Product designer", when: "Jan - Jun 2026", logo: "almost-broke.svg", did: ["Designed an end-to-end system for a data integrity product.", "Turned business problems and client feedback into design solutions.", "Worked with developers so the finished product matched the design."] },
  };
  const OPEN_AFTER = 350; // Resting on a company this long opens its card.
  const CLOSE_AFTER = 220; // Time to move the mouse from the company to the card.
  const GAP = 14;
  const EDGE = 16;
  const list = document.querySelector(".companies");
  const card = document.createElement("div");
  card.className = "job";
  card.id = "job";
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute("role", "dialog");
  list.after(card);
  let current = null;
  let timer = 0;

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function fill(job) {
    const logo = make("img", job.mark ? "job-logo is-mark" : "job-logo");
    logo.src = `./site/logos/${job.logo}`;
    logo.alt = `${job.name} logo`;
    const top = make("div", "job-top");
    top.append(logo);
    if (job.when) top.append(make("span", "job-when", job.when));
    const did = make("ul", "job-did");
    did.append(...job.did.map((line) => make("li", "", line)));
    card.replaceChildren(top, make("h3", "", job.name), make("p", "job-what", job.what), make("p", "job-role", job.role), did);
    if (job.study || job.link) {
      const link = make("a", "job-link", job.study ? "View case study" : job.link[0]);
      link.href = job.study ? `./designs.html?case-study=${job.study}` : job.link[1]; // design-view.js opens the case study on top of the page.
      if (job.link) {
        link.target = "_blank";
        link.rel = "noopener";
      }
      card.append(link);
    }
    card.setAttribute("aria-label", `My work at ${job.name}`);
  }

  // Above the company when there is room, otherwise below, and always inside the screen.
  function put(tag) {
    const box = tag.getBoundingClientRect();
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const middle = box.left + box.width / 2;
    const left = Math.min(Math.max(middle - width / 2, EDGE), document.documentElement.clientWidth - width - EDGE);
    const above = box.top - GAP - height >= EDGE || box.top > window.innerHeight - box.bottom;
    const top = Math.max(EDGE, above ? box.top - GAP - height : Math.min(box.bottom + GAP, window.innerHeight - height - EDGE));
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
    card.style.transformOrigin = `${middle - left}px ${above ? "100%" : "0%"}`;
  }

  function open(tag) {
    window.clearTimeout(timer);
    if (current === tag) return;
    current?.setAttribute("aria-expanded", "false");
    current = tag;
    tag.setAttribute("aria-expanded", "true");
    fill(JOBS[tag.dataset.job]);
    card.hidden = false;
    put(tag);
    card.style.animation = "none"; // Plays the pop again for each company.
    void card.offsetWidth;
    card.style.animation = "";
  }
  function close() {
    window.clearTimeout(timer);
    if (!current) return;
    const tag = current;
    current = null;
    tag.setAttribute("aria-expanded", "false");
    if (card.contains(document.activeElement)) tag.focus({ preventScroll: true });
    card.hidden = true;
  }
  function later(action, wait) {
    window.clearTimeout(timer);
    timer = window.setTimeout(action, wait);
  }

  const isMouse = (event) => event.pointerType === "mouse";
  list.querySelectorAll("button").forEach((tag) => {
    tag.setAttribute("aria-haspopup", "dialog");
    tag.setAttribute("aria-expanded", "false");
    tag.addEventListener("pointerenter", (event) => {
      if (isMouse(event) && !event.buttons) later(() => open(tag), current && current !== tag ? 120 : OPEN_AFTER);
    });
    tag.addEventListener("pointerleave", (event) => {
      if (isMouse(event)) later(close, CLOSE_AFTER);
    });
    tag.addEventListener("click", (event) => {
      const byMouse = window.matchMedia("(hover: hover)").matches && event.detail;
      if (current === tag && !byMouse) {
        close(); // A second tap closes it. With a mouse it stays while you point at it.
        return;
      }
      open(tag);
      if (!event.detail) card.focus({ preventScroll: true }); // Opened with the keyboard.
    });
  });
  card.addEventListener("pointerenter", () => window.clearTimeout(timer));
  card.addEventListener("pointerleave", (event) => {
    if (isMouse(event)) later(close, CLOSE_AFTER);
  });
  card.addEventListener("click", (event) => {
    if (event.target.closest("a")) window.setTimeout(close);
  });
  document.addEventListener("pointerdown", (event) => {
    if (current && !card.contains(event.target) && !current.contains(event.target)) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  window.addEventListener("scroll", close, { passive: true });
  window.addEventListener("resize", close);
})();
