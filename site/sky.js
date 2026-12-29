/* Day and night. From 7 in the evening to 7 in the morning, by the visitor's own clock, the site is dark.
   If the hour comes while someone is here, night falls (or morning breaks) in front of them.
   To see it at any time, add ?sky=dusk, ?sky=dawn, ?sky=night or ?sky=day to the address. ?sky=auto goes back to the clock. */
(() => {
  const NIGHT_FROM = 19;
  const DAY_FROM = 7;
  const TURN = 8600; // How long nightfall takes. Matches sky.css.
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let turning = 0;

  /* ---------- Trying it out ---------- */

  let store = null;
  try { store = window.sessionStorage; } catch { /* Storage is blocked: the clock decides. */ }
  const asked = new URLSearchParams(window.location.search).get("sky");
  if (asked === "auto") store?.removeItem("sky");
  else if (["day", "dawn"].includes(asked)) store?.setItem("sky", "day");
  else if (["night", "dusk"].includes(asked)) store?.setItem("sky", "night");
  const fixed = store?.getItem("sky") || { day: "day", dawn: "day", night: "night", dusk: "night" }[asked];

  /* ---------- Which one is it? ---------- */

  function isNight() {
    if (fixed) return fixed === "night";
    const hour = new Date().getHours();
    return hour >= NIGHT_FROM || hour < DAY_FROM;
  }

  function paint(night) {
    root.classList.toggle("is-night", night);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", night ? "#050506" : "#f7f7f7");
    window.dispatchEvent(new Event("skychange"));
  }

  /* ---------- Nightfall and daybreak ---------- */

  function stars(layer) { // A handful of dots, drawn as the shadows of one tiny dot.
    const dots = Array.from({ length: 26 }, () => {
      const height = Math.random() ** 1.5 * 72; // More of them high up.
      return `${(Math.random() * 100).toFixed(1)}vw ${height.toFixed(1)}vh ${Math.random() < 0.2 ? "0.8px" : "0"} rgba(255, 255, 255, ${(0.45 + Math.random() * 0.55).toFixed(2)})`;
    });
    layer.style.boxShadow = dots.join(", ");
  }

  function turn(night) {
    window.clearTimeout(turning);
    document.querySelector(".sky")?.remove();
    if (calm.matches) {
      paint(night);
      return;
    }
    const sky = document.createElement("div");
    sky.className = `sky ${night ? "is-dusk" : "is-dawn"}`;
    sky.setAttribute("aria-hidden", "true");
    sky.innerHTML = '<i class="sky-deep"></i><i class="sky-sun"></i><i class="sky-stars"></i><i class="sky-stars"></i><i class="sky-stars"></i>';
    sky.querySelectorAll(".sky-stars").forEach(stars);
    document.body.append(sky);
    root.classList.add("is-turning");
    void getComputedStyle(root).color; // Start from the colours showing now.
    paint(night);
    turning = window.setTimeout(() => {
      root.classList.remove("is-turning");
      sky.remove();
    }, TURN);
  }

  /* ---------- Watching the clock ---------- */

  let alarm = 0;
  function check() {
    if (document.hidden) return; // Someone who comes back to this tab later still sees it happen.
    const night = isNight();
    if (night !== root.classList.contains("is-night")) turn(night);
    if (fixed) return;
    const next = new Date();
    if (next.getHours() >= NIGHT_FROM) next.setDate(next.getDate() + 1);
    next.setHours(next.getHours() >= DAY_FROM && next.getHours() < NIGHT_FROM && !night ? NIGHT_FROM : DAY_FROM, 0, 0, 0);
    window.clearTimeout(alarm);
    alarm = window.setTimeout(check, Math.max(1000, next - Date.now() + 200));
  }

  const showing = asked === "dusk" || asked === "dawn";
  paint(showing ? asked === "dawn" : isNight()); // Before anything is drawn, so there is never a white flash at night.
  document.addEventListener("DOMContentLoaded", () => {
    paint(root.classList.contains("is-night"));
    if (showing) window.setTimeout(check, 5000); // Lets the designs land first.
    else check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", (event) => { if (event.persisted) check(); });
  });
})();
