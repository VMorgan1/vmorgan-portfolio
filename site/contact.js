/* Contact: turns the letter into a message and opens the chosen app with it. Nothing is sent or saved by this page. */
(() => {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FLIGHT = 1160; // Length of the fold and flight in contact.css.
  const text = encodeURIComponent;
  // "fills" apps accept a ready message in their link. For the others the message is copied, ready to paste.
  const channels = {
    whatsapp: { name: "WhatsApp", handle: "+234 903 911 3926", fills: true, link: (message) => `https://wa.me/2349039113926${message ? `?text=${text(message)}` : ""}` },
    email: { name: "email", handle: "vmorganafc@gmail.com", fills: true, link: (message) => `mailto:vmorganafc@gmail.com${message ? `?subject=${text("Project enquiry")}&body=${text(message)}` : ""}` },
    telegram: { name: "Telegram", handle: "@VMorgan", fills: true, link: (message) => `https://t.me/VMorgan${message ? `?text=${text(message)}` : ""}` },
    instagram: { name: "Instagram", handle: "@vmorgan_ui", link: () => "https://www.instagram.com/vmorgan_ui/" },
    x: { name: "X", handle: "@VMorgan_", link: () => "https://x.com/VMorgan_" },
    linkedin: { name: "LinkedIn", handle: "Victor Ejakhaegbe", link: () => "https://www.linkedin.com/in/ejakhaegbevictor" },
  };

  const wrap = document.getElementById("letter-wrap");
  const letter = document.getElementById("letter");
  const nameField = document.getElementById("letter-name");
  const needs = [...document.querySelectorAll(".need")];
  const detailsField = document.getElementById("letter-details");
  const send = document.getElementById("send");
  const note = document.getElementById("letter-note");
  const dot = document.getElementById("channel-dot");
  const buttons = [...document.querySelectorAll(".channel")];
  let chosen = "whatsapp";
  let sending = false;

  function message() {
    const name = nameField.value.trim();
    const details = detailsField.value.trim();
    const picked = needs.filter((need) => need.getAttribute("aria-pressed") === "true").map((need) => need.textContent);
    if (!name && !details && !picked.length) return ""; // Nothing written: just open the app.
    const help = picked.length > 1 ? `${picked.slice(0, -1).join(", ")} and ${picked.at(-1)}` : picked[0] || "a project";
    return `Hi Victor,${name ? ` I'm ${name}.` : ""} I'd like your help with ${help}.${details ? `\n\n${details}` : ""}`;
  }

  function button(label, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", () => action(element));
    return element;
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  }

  function describe() {
    const channel = channels[chosen];
    const written = Boolean(message());
    const label = chosen === "email" ? "Email" : channel.name;
    send.textContent = !written ? (chosen === "email" ? "Open email" : `Open ${channel.name}`) : channel.fills ? `Send ${chosen === "email" ? "by" : "on"} ${channel.name}` : `Copy and open ${channel.name}`;
    const handle = button(channel.handle, async (element) => {
      if (!(await copy(channel.handle))) return;
      element.textContent = "Copied";
      window.setTimeout(() => { element.textContent = channel.handle; }, 1500);
    });
    handle.setAttribute("aria-label", `Copy ${label}: ${channel.handle}`);
    const how = !written ? "" : channel.fills ? "Opens with your message ready to send. " : `${channel.name} can’t be filled in from here, so your message is copied for you to paste. `;
    note.replaceChildren(how, `${label}: `, handle);
  }

  function choose(id, focus) {
    chosen = id;
    buttons.forEach((item, index) => {
      const active = item.dataset.channel === id;
      item.setAttribute("aria-checked", String(active));
      item.tabIndex = active ? 0 : -1;
      if (active) dot.style.setProperty("--at", index);
      if (active && focus) item.focus();
    });
    describe();
  }
  buttons.forEach((item, index) => {
    item.addEventListener("click", () => choose(item.dataset.channel));
    item.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      choose(buttons[(index + step + buttons.length) % buttons.length].dataset.channel, true);
    });
  });
  const asked = new URLSearchParams(window.location.search).get("need"); // From an old contact.html?need= link.
  needs.forEach((need) => {
    if (need.dataset.need === asked) need.setAttribute("aria-pressed", "true");
    need.addEventListener("click", () => {
      need.setAttribute("aria-pressed", String(need.getAttribute("aria-pressed") !== "true"));
      describe();
    });
  });
  // "Ask me about this" on a service picks that service here.
  document.addEventListener("click", (event) => {
    const ask = event.target.closest?.("[data-ask]")?.dataset.ask;
    if (!ask) return;
    needs.forEach((need) => { if (need.dataset.need === ask) need.setAttribute("aria-pressed", "true"); });
    describe();
  });
  letter.addEventListener("input", describe);

  /* ---------- Fold and fly ---------- */

  function still() {
    const copyOf = letter.cloneNode(true);
    copyOf.removeAttribute("id");
    copyOf.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    const from = letter.querySelectorAll("input, select, textarea");
    copyOf.querySelectorAll("input, select, textarea").forEach((field, index) => { field.value = from[index].value; });
    copyOf.style.height = `${letter.offsetHeight}px`;
    return copyOf;
  }
  function fold() {
    const height = letter.offsetHeight;
    const part = height / 3;
    const paper = document.createElement("div");
    paper.className = "fold";
    paper.inert = true;
    paper.setAttribute("aria-hidden", "true");
    paper.style.height = `${height}px`;
    for (let index = 0; index < 3; index += 1) {
      const panel = document.createElement("div");
      panel.className = "fold-panel";
      panel.style.top = `${index * part}px`;
      panel.style.height = `${part + 0.5}px`;
      const face = document.createElement("div");
      face.className = "fold-face";
      const content = still();
      content.style.marginTop = `${-index * part}px`;
      face.append(content);
      panel.append(face);
      if (index !== 1) {
        const back = document.createElement("div");
        back.className = "fold-face fold-back";
        if (!index) back.textContent = "To Victor"; // Shown on the outside once it is folded.
        panel.append(back);
      }
      paper.append(panel);
    }
    wrap.append(paper);
    return paper;
  }

  async function deliver(words, copied) {
    const channel = channels[chosen];
    const link = channel.link(words);
    let opened = true;
    if (chosen === "email") window.location.href = link;
    else {
      const tab = window.open(link, "_blank");
      opened = Boolean(tab);
      if (tab) tab.opener = null;
    }
    const again = document.createElement("a");
    again.href = link;
    if (chosen !== "email") {
      again.target = "_blank";
      again.rel = "noopener";
    }
    again.textContent = opened ? "Open it again" : `Open ${channel.name}`;
    const parts = [];
    if (!opened) parts.push("Your browser stopped the new tab. ");
    else if (channel.fills) parts.push(`Press send in ${chosen === "email" ? "your email app" : channel.name} to finish. `);
    if (!channel.fills) {
      if (await copied) parts.push(`Your message is copied, so paste it in ${channel.name}. `);
      else parts.push("Your message couldn’t be copied, so select it above and copy it. ");
    }
    note.replaceChildren(...parts, again);
  }

  letter.addEventListener("submit", (event) => {
    event.preventDefault();
    if (sending) return;
    const words = message();
    const channel = channels[chosen];
    if (!words) {
      if (chosen === "email") window.location.href = channel.link("");
      else window.open(channel.link(""), "_blank", "noopener");
      return;
    }
    const copied = channel.fills ? null : copy(words); // Copy now, while the click still allows it.
    if (calm.matches) {
      deliver(words, copied);
      return;
    }
    sending = true;
    const paper = fold();
    wrap.classList.add("is-sending");
    window.setTimeout(() => {
      paper.remove();
      wrap.classList.remove("is-sending"); // The letter lands again, with the words kept.
      sending = false;
      deliver(words, copied);
    }, FLIGHT);
  });

  /* ---------- The work around the letter leans with the mouse, nearer pieces more ---------- */

  const scraps = [...document.querySelectorAll(".scrap")];
  let x = 0;
  let y = 0;
  let aimX = 0;
  let aimY = 0;
  let frame = 0;
  let inView = false; // Costs nothing while another section is on screen.
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }).observe(document.getElementById("contact"));
  function drift() {
    x += (aimX - x) * 0.07;
    y += (aimY - y) * 0.07;
    scraps.forEach((scrap) => {
      const depth = Number(scrap.dataset.depth);
      scrap.style.setProperty("--dx", `${(-x * depth).toFixed(1)}px`);
      scrap.style.setProperty("--dy", `${(-y * depth).toFixed(1)}px`);
    });
    frame = Math.abs(aimX - x) + Math.abs(aimY - y) > 0.002 ? requestAnimationFrame(drift) : 0;
  }
  window.addEventListener("pointermove", (event) => {
    if (!inView || calm.matches || event.pointerType !== "mouse") return;
    aimX = event.clientX / window.innerWidth - 0.5;
    aimY = event.clientY / window.innerHeight - 0.5;
    if (!frame) frame = requestAnimationFrame(drift);
  }, { passive: true });

  choose(chosen);
})();
