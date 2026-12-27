"use strict";
/* TableFlow GSAP layer — chalk letters drop in, tickets sway on the brass
   rail, cards rise like a menu being handed over. Fail-soft: no GSAP or
   reduced motion = page exactly as authored, nothing ever hidden. */
(function () {
  if (typeof window.gsap === "undefined") return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var gsap = window.gsap;

  /* Chalk logo letters, written one by one */
  gsap.from(".logo span", {
    y: -34, opacity: 0, rotation: function () { return gsap.utils.random(-9, 9); },
    duration: 0.65, ease: "back.out(2.2)", stagger: 0.055, clearProps: "all"
  });
  gsap.from(".tagline, .chalk-row, .board-stats div", {
    y: 18, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.09, delay: 0.25, clearProps: "all"
  });

  /* Brass rail clips glint in sequence */
  gsap.from(".rail i", {
    scaleY: 0, transformOrigin: "top center", duration: 0.4,
    ease: "back.out(3)", stagger: 0.05, delay: 0.35, clearProps: "all"
  });

  /* Cards rise on first paint */
  gsap.from(".view.is-active .reveal", {
    y: 26, opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.1, delay: 0.15, clearProps: "all"
  });

  /* View switch: incoming cards settle like tickets on the rail */
  document.querySelectorAll(".view-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      requestAnimationFrame(function () {
        gsap.fromTo(".view.is-active .reveal, .view.is-active .k-ticket",
          { y: 20, opacity: 0, rotation: -0.6 },
          { y: 0, opacity: 1, rotation: 0, duration: 0.5, ease: "power3.out",
            stagger: 0.05, overwrite: "auto", clearProps: "transform,opacity" });
      });
    });
  });

  /* Kitchen tickets sway gently from their brass clips (transform only) */
  var sway = function () {
    document.querySelectorAll(".k-ticket").forEach(function (ticket, i) {
      gsap.to(ticket, {
        rotation: i % 2 ? 0.7 : -0.7, transformOrigin: "50% -12px",
        duration: 2.2 + (i % 4) * 0.35, ease: "sine.inOut", yoyo: true, repeat: -1, overwrite: "auto"
      });
    });
  };
  /* re-sway whenever the rail re-renders */
  var board = document.getElementById("railBoard");
  if (board && "MutationObserver" in window) {
    var pending = false;
    new MutationObserver(function () {
      if (pending) return; pending = true;
      requestAnimationFrame(function () { pending = false; sway(); });
    }).observe(board, { childList: true });
  }

  /* Order placed: the cart ticket gets a tomato stamp bounce */
  window.__tableflowStamp = function () {
    gsap.fromTo(".cart-ticket",
      { scale: 1 }, { scale: 1.025, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out", clearProps: "transform" });
    gsap.fromTo(".my-orders .my-order:first-child",
      { x: -26, opacity: 0, rotation: -1.5 },
      { x: 0, opacity: 1, rotation: 0, duration: 0.55, ease: "back.out(1.8)", clearProps: "all" });
  };
})();
