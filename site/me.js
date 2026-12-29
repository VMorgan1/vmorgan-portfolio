/* Me: the arrow wanders around the picture by itself. Drag the picture anywhere on the screen. On release, the arrow beside it flies over, grabs it and brings it back. */
(() => {
  const avatar = document.querySelector(".avatar");
  const photo = avatar.querySelector("img");
  const arrow = avatar.querySelector(".arrow");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const GRIP = { x: -20, y: 16 }; // How far the arrow leans onto the picture while holding it.
  const EDGE = 8;
  const POINTS = 135; // Drawn, the arrow points down and to the left: 135 degrees clockwise from facing right.
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const place = (x, y, scale = 1) => `translate(${x}px, ${y}px) scale(${scale})`;
  let held = null;
  let trip = 0; // Goes up when a new drag or trip starts, so an older one knows to stop.

  function whereIs(element) {
    const { m41: x, m42: y } = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { x, y };
  }
  function stop(element) { // Freezes a moving element exactly where it is.
    const at = whereIs(element);
    element.getAnimations().forEach((animation) => animation.cancel());
    element.style.transform = place(at.x, at.y);
    return at;
  }
  function move(element, to, duration, easing, scale = 1) {
    const animation = element.animate({ transform: [getComputedStyle(element).transform, place(to.x, to.y, scale)] }, { duration, easing });
    element.style.transform = place(to.x, to.y, scale);
    return animation.finished;
  }

  // Turning: the arrow faces a direction, always the short way round.
  const head = arrow.querySelector("svg"); // Turned separately, so the browser can move both without redrawing them.
  const degrees = (x, y) => (Math.atan2(y, x) * 180) / Math.PI;
  const facing = () => parseFloat(getComputedStyle(head).rotate) || 0;
  const nearest = (to, from) => from + ((((to - from + 180) % 360) + 360) % 360) - 180;
  function turnTo(rotations, options) {
    const path = [facing()];
    rotations.forEach((to) => path.push(nearest(to, path[path.length - 1])));
    head.getAnimations().forEach((animation) => animation.cancel());
    head.animate({ rotate: path.map((to) => `${to}deg`) }, options);
    head.style.rotate = `${path[path.length - 1]}deg`;
  }
  const face = (x, y, duration = 260) => turnTo([degrees(x, y) - POINTS], { duration, easing: "ease-out" });
  const faceUsual = () => turnTo([0], { duration: 320, easing: "ease-out" });

  // Wandering: the arrow follows the edge of the picture, so it never crosses the face or the name below.
  const RING = 78; // From the middle of the picture to the middle of the arrow.
  let idle = 0;
  let inView = false;
  const spot = (angle) => ({
    x: photo.offsetWidth / 2 + Math.cos(angle) * RING - REST.x,
    y: photo.offsetHeight / 2 + Math.sin(angle) * RING - REST.y,
  });
  const REST = { x: 127, y: 34 }; // The middle of the arrow in its usual place.
  function wander(wait) {
    window.clearTimeout(idle);
    if (!inView || calm.matches) return;
    idle = window.setTimeout(async () => {
      if (held || avatar.classList.contains("is-away")) return;
      const from = whereIs(arrow);
      const start = Math.atan2(from.y + REST.y - photo.offsetHeight / 2, from.x + REST.x - photo.offsetWidth / 2);
      const turn = (Math.random() < 0.7 ? 1 : -1) * (1 + Math.random() * 2.6); // Mostly clockwise, a sixth to over half of the way round.
      const steps = 24;
      const path = [place(from.x, from.y)];
      const looks = [];
      for (let i = 1; i <= steps; i += 1) {
        const at = spot(start + (turn * i) / steps);
        path.push(place(at.x, at.y));
        // Faces where it is going, then turns to the picture as it stops (so below the picture it faces up).
        const way = start + (turn * i) / steps + (i > steps - 3 ? Math.PI : (Math.sign(turn) * Math.PI) / 2);
        if (i > 2 && i !== steps - 2 && i !== steps - 1) looks.push((way * 180) / Math.PI - POINTS);
      }
      const pace = { duration: 700 + Math.abs(turn) * 520, easing: "cubic-bezier(0.45, 0, 0.25, 1)" };
      const walk = arrow.animate({ transform: path }, pace);
      turnTo(looks, pace);
      arrow.style.transform = path[steps];
      try {
        await walk.finished;
        wander(350 + Math.random() * 900);
      } catch { /* The picture was picked up. */ }
    }, wait);
  }
  function rest() {
    window.clearTimeout(idle);
    faceUsual();
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) wander(600);
    else window.clearTimeout(idle);
  }).observe(avatar);
  calm.addEventListener("change", () => wander(600));

  photo.addEventListener("pointerdown", (event) => {
    if (event.button || held) return;
    event.preventDefault();
    trip += 1;
    rest();
    const at = stop(photo);
    stop(arrow);
    const home = avatar.getBoundingClientRect();
    held = { id: event.pointerId, dx: event.clientX - at.x, dy: event.clientY - at.y, home, x: at.x, y: at.y };
    photo.setPointerCapture(event.pointerId);
    avatar.classList.add("is-away", "is-held");
    photo.style.transform = place(at.x, at.y, 1.06);
    if (whereIs(arrow).x || whereIs(arrow).y) move(arrow, { x: 0, y: 0 }, 450, "cubic-bezier(0.22, 1, 0.36, 1)").catch(() => {}); // Taken back halfway: the arrow lets go.
  });

  photo.addEventListener("pointermove", (event) => {
    if (event.pointerId !== held?.id) return;
    const { home } = held;
    held.x = clamp(event.clientX - held.dx, EDGE - home.left, window.innerWidth - EDGE - photo.offsetWidth - home.left);
    held.y = clamp(event.clientY - held.dy, EDGE - home.top, window.innerHeight - EDGE - photo.offsetHeight - home.top);
    photo.style.transform = place(held.x, held.y, 1.06);
  });

  async function fetch(from) {
    const mine = (trip += 1);
    const home = { x: 0, y: 0 };
    const distance = Math.hypot(from.x, from.y);
    if (calm.matches || distance < 4) {
      photo.style.transform = arrow.style.transform = "";
      avatar.classList.remove("is-away");
      wander(900);
      return;
    }
    const grip = { x: from.x + GRIP.x, y: from.y + GRIP.y };
    try {
      move(photo, from, 160, "ease-out");
      const now = stop(arrow);
      face(grip.x - now.x, grip.y - now.y);
      await move(arrow, grip, clamp(distance * 1.1, 380, 850), "cubic-bezier(0.45, 0, 0.2, 1)");
      if (mine !== trip) return;
      face(-from.x, -from.y);
      await move(arrow, grip, 140, "ease-out", 0.82); // The grab.
      if (mine !== trip) return;
      const back = clamp(distance * 1.5, 520, 1200);
      const pull = "cubic-bezier(0.5, 0, 0.2, 1)";
      await Promise.all([move(photo, home, back, pull), move(arrow, GRIP, back, pull, 0.82)]);
      if (mine !== trip) return;
      faceUsual();
      await move(arrow, home, 320, "cubic-bezier(0.3, 1.6, 0.5, 1)"); // Lets go and steps aside.
      if (mine !== trip) return;
      photo.style.transform = arrow.style.transform = "";
      avatar.classList.remove("is-away");
      wander(900);
    } catch { /* Someone picked the picture up again. */ }
  }

  function release(event) {
    if (event.pointerId !== held?.id) return;
    const from = { x: held.x, y: held.y };
    held = null;
    avatar.classList.remove("is-held");
    fetch(from);
  }
  photo.addEventListener("pointerup", release);
  photo.addEventListener("pointercancel", release);
})();
