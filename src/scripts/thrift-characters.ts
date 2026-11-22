import { gsap } from "gsap";

function initThriftCharacters() {
  const characters = document.querySelector<HTMLElement>(
    "[data-thrift-characters]",
  );
  if (!characters || characters.dataset.initialized === "true") return;
  characters.dataset.initialized = "true";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const delay = document.documentElement.hasAttribute("data-astro-transition")
    ? 1.5
    : 0;

  gsap.to(characters, {
    y: 0,
    opacity: 1,
    duration: 0.7,
    delay,
    ease: "power2.out",
  });

  document.addEventListener(
    "astro:before-swap",
    () => gsap.killTweensOf(characters),
    { once: true },
  );
}

document.addEventListener("astro:page-load", initThriftCharacters);
