import { METRIKA_ID, reachGoal } from "../utils/metrika";

let previousUrl = document.referrer;

// Astro runs this bundled module once. The listener survives client navigation,
// including back/forward and programmatic quiz transitions.
document.addEventListener("astro:page-load", () => {
  const currentUrl = location.href;
  try {
    window.ym?.(METRIKA_ID, "hit", currentUrl, {
      referer: previousUrl,
      title: document.title,
    });
  } catch {
    // A counter error must not break navigation.
  }
  reachGoal("page_view");
  previousUrl = currentUrl;
});

function trackClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) return;
  const element = event.target.closest<HTMLAnchorElement | HTMLButtonElement>(
    "a[href], button",
  );
  if (!element || element.matches(":disabled, [aria-disabled='true']")) return;

  const label = (
    element.getAttribute("aria-label") ||
    element.textContent ||
    element.id
  )
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 150);

  if (element instanceof HTMLAnchorElement) {
    const url = new URL(element.href);
    if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) return;
    const kind =
      url.protocol === "mailto:" || url.protocol === "tel:"
        ? "contact"
        : url.origin !== location.origin
          ? "external"
          : element.hasAttribute("download") ||
              /\.(pdf|zip|docx?|xlsx?|pptx?)$/i.test(url.pathname)
            ? "file"
            : url.pathname === location.pathname && url.hash
              ? "anchor"
              : "internal";

    reachGoal("link_click", {
      link_kind: kind,
      // Do not copy query strings, phone numbers or email addresses into params.
      target_path:
        kind === "contact"
          ? url.protocol
          : `${url.origin}${url.pathname}${url.hash}`,
      link_text: label,
    });
  } else {
    reachGoal("button_click", { button_id: element.id, button_text: label });
  }
}

// Capture before quiz handlers and track middle-clicks without delaying navigation.
document.addEventListener("click", trackClick, true);
document.addEventListener(
  "auxclick",
  (event) => {
    if (event.button === 1) trackClick(event);
  },
  true,
);
