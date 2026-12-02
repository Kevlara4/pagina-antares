(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Año del pie de página ---------- */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Menú móvil ---------- */
  const header = $(".site-header");
  const menuToggle = $(".menu-toggle");
  const mainNav = $("#main-nav");

  if (menuToggle && mainNav) {
    const toggleLabel = $(".sr-only", menuToggle);

    const setMenu = (open) => {
      mainNav.classList.toggle("open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      if (toggleLabel) toggleLabel.textContent = open ? "Cerrar menú" : "Abrir menú";
    };

    menuToggle.addEventListener("click", () => setMenu(!mainNav.classList.contains("open")));
    $$("a", mainNav).forEach((link) => link.addEventListener("click", () => setMenu(false)));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mainNav.classList.contains("open")) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (mainNav.classList.contains("open") && header && !header.contains(event.target)) setMenu(false);
    });

    window.matchMedia("(min-width: 801px)").addEventListener("change", (event) => {
      if (event.matches) setMenu(false);
    });
  }

  /* ---------- Cabecera con sombra y enlace activo según la sección ---------- */
  const sections = $$("main section[id]");
  const navLinks = new Map($$('.main-nav a[href^="#"]').map((link) => [link.getAttribute("href").slice(1), link]));

  function setActiveLink(id) {
    navLinks.forEach((link, key) => {
      if (key === id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveLink(entry.target.id);
      });
    }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });
    sections.forEach((section) => spy.observe(section));
  }

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
      // Al llegar al final de la página, la última sección queda marcada
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom && sections.length) setActiveLink(sections[sections.length - 1].id);
      scrollTicking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Aparición suave de los bloques al hacer scroll ---------- */
  if (!reducedMotion && "IntersectionObserver" in window) {
    const reveal = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    $$("[data-reveal]").forEach((element) => {
      element.classList.add("reveal");
      reveal.observe(element);
    });
  }

  /* ---------- Formulario de contacto (maqueta: no envía datos) ---------- */
  const contactForm = $("#contact-form");
  const feedback = $("#form-feedback");

  if (contactForm && feedback) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const nameField = $("#name");
      const firstName = nameField ? nameField.value.trim().split(/\s+/)[0] : "";
      feedback.textContent = `¡Gracias${firstName ? ", " + firstName : ""}! El formulario es de muestra y todavía no está conectado a un servicio de envío, así que tu mensaje no se ha enviado.`;
      feedback.classList.add("is-success");
      contactForm.reset();
    });

    contactForm.addEventListener("input", () => feedback.classList.remove("is-success"));
  }

  /* ---------- Carrusel de imágenes de la portada ---------- */
  const carousel = $(".hero-carousel");
  if (!carousel) return;

  const track = $(".carousel-track", carousel);
  const slides = $$(".carousel-slide", carousel);
  const dots = $$(".carousel-dot", carousel);
  const counter = $(".carousel-counter", carousel);
  const previousButton = $(".carousel-prev", carousel);
  const nextButton = $(".carousel-next", carousel);
  const pauseButton = $(".carousel-pause", carousel);
  const AUTOPLAY_MS = 5000;

  let currentSlide = 0;
  let timer = null;
  let userPaused = reducedMotion; // con "menos movimiento" no arranca solo
  let hovering = false;
  let hasFocus = false;

  function showSlide(index) {
    currentSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === currentSlide;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    dots.forEach((dot, i) => {
      const active = i === currentSlide;
      dot.classList.toggle("is-active", active);
      if (active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    if (counter) counter.textContent = `${String(currentSlide + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
  }

  // Un único sitio decide si el carrusel avanza solo o no
  function syncAutoplay() {
    window.clearInterval(timer);
    timer = null;
    const playing = !userPaused && !hovering && !hasFocus && !document.hidden && slides.length > 1;
    if (track) track.setAttribute("aria-live", playing ? "off" : "polite");
    if (playing) timer = window.setInterval(() => showSlide(currentSlide + 1), AUTOPLAY_MS);
  }

  function goTo(index) {
    showSlide(index);
    syncAutoplay();
  }

  function renderPauseButton() {
    if (!pauseButton) return;
    pauseButton.classList.toggle("is-paused", userPaused);
    pauseButton.setAttribute("aria-label", userPaused ? "Reanudar carrusel" : "Pausar carrusel");
  }

  previousButton?.addEventListener("click", () => goTo(currentSlide - 1));
  nextButton?.addEventListener("click", () => goTo(currentSlide + 1));
  dots.forEach((dot, i) => dot.addEventListener("click", () => goTo(i)));
  pauseButton?.addEventListener("click", () => {
    userPaused = !userPaused;
    renderPauseButton();
    syncAutoplay();
  });

  carousel.addEventListener("mouseenter", () => { hovering = true; syncAutoplay(); });
  carousel.addEventListener("mouseleave", () => { hovering = false; syncAutoplay(); });
  carousel.addEventListener("focusin", () => { hasFocus = true; syncAutoplay(); });
  carousel.addEventListener("focusout", (event) => {
    if (!carousel.contains(event.relatedTarget)) { hasFocus = false; syncAutoplay(); }
  });
  document.addEventListener("visibilitychange", syncAutoplay);

  // Flechas del teclado dentro del carrusel
  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); goTo(currentSlide - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); goTo(currentSlide + 1); }
  });

  // Deslizar con el dedo en pantallas táctiles
  let touchStartX = null;
  carousel.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") touchStartX = event.clientX;
  });
  carousel.addEventListener("pointerup", (event) => {
    if (touchStartX === null) return;
    const distance = event.clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(distance) > 45) goTo(currentSlide + (distance < 0 ? 1 : -1));
  });
  carousel.addEventListener("pointercancel", () => { touchStartX = null; });

  renderPauseButton();
  showSlide(0);
  syncAutoplay();
})();
