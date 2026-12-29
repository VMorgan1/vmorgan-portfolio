/* Services: one service is open at a time. index.html#ai opens that service directly. */
(() => {
  const wide = window.matchMedia("(min-width: 1101px)");
  const services = [...document.querySelectorAll(".service")];
  function openFromAddress() {
    const wanted = services.find((service) => `#${service.dataset.service}` === window.location.hash);
    if (!wanted) return;
    wanted.open = true;
    (wide.matches ? document.getElementById("services") : wanted).scrollIntoView({ behavior: "instant" });
  }
  services.forEach((service) => {
    service.querySelector("summary").addEventListener("click", (event) => {
      if (wide.matches && service.open) event.preventDefault(); // The right side is never left empty.
    });
    service.addEventListener("toggle", () => {
      if (!service.open) return;
      services.forEach((other) => { if (other !== service) other.open = false; });
      // On phones, closing a long one above can push this off screen, so bring its name back.
      if (!wide.matches && service.getBoundingClientRect().top < 0) service.scrollIntoView({ block: "start", behavior: "instant" });
    });
  });
  // Resizing from a phone with everything closed: open the first one again.
  wide.addEventListener("change", () => {
    if (wide.matches && !services.some((service) => service.open)) services[0].open = true;
  });
  window.addEventListener("hashchange", openFromAddress);
  openFromAddress();
})();
