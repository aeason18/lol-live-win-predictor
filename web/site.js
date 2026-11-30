// Shared page behaviour: sticky header, mobile menu, reveal-on-scroll, background video.
(function () {
  const header = document.querySelector(".site-header");
  if (header && !header.classList.contains("solid")) {
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", (e) => {
      if (e.target.closest("a")) {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // The hero loop is cut so its last frame blends into its first, so the plain `loop` is seamless.
  // Respect reduced motion: keep the still poster instead.
  const hero = document.querySelector(".hero-video");
  if (hero) {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (still.matches) { hero.pause(); hero.removeAttribute("autoplay"); }
      else { hero.play().catch(() => {}); }
    };
    apply();
    still.addEventListener?.("change", apply);
    // `loop` normally restarts it; this is a backup for browsers that stop at the end anyway.
    hero.addEventListener("ended", () => {
      if (still.matches) return;
      hero.currentTime = 0;
      hero.play().catch(() => {});
    });
  }

  // The demo player also starts over when it reaches the end.
  const demoLoop = document.getElementById("demo-video");
  if (demoLoop) {
    demoLoop.loop = true;
    demoLoop.addEventListener("ended", () => { demoLoop.currentTime = 0; demoLoop.play().catch(() => {}); });
  }

  // The demo player starts (muted) when it scrolls into view and pauses when it leaves.
  const demo = document.getElementById("demo-video");
  if (demo && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let userPaused = false;
    demo.addEventListener("pause", () => { if (demo.dataset.auto !== "1") userPaused = true; demo.dataset.auto = ""; });
    demo.addEventListener("play", () => { userPaused = false; });
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !userPaused) demo.play().catch(() => {});
      else if (!entry.isIntersecting && !demo.paused) { demo.dataset.auto = "1"; demo.pause(); }
    }, { threshold: 0.5 }).observe(demo);
  }
})();
