import { newYearGifts, newYearQuestions } from "../data/new-year";

type Screen =
  | { type: "intro" }
  | { type: "question" | "tree"; index: number }
  | { type: "gift"; index: number };

interface GameState {
  answers: (number | null)[];
  gift: number | null;
}

const storageKey = "udokan:new-year:2027";
const freshState = (): GameState => ({
  answers: Array(7).fill(null),
  gift: null,
});

function readState(): GameState {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (
      !Array.isArray(stored?.answers) ||
      stored.answers.length !== 7 ||
      !stored.answers.every(
        (answer: unknown) => answer === null || answer === 0 || answer === 1,
      )
    )
      return freshState();
    const firstEmpty = stored.answers.indexOf(null);
    if (firstEmpty !== -1) stored.answers.fill(null, firstEmpty);
    return {
      answers: stored.answers,
      gift:
        Number.isInteger(stored.gift) &&
        stored.gift >= 1 &&
        stored.gift <= 5 &&
        firstEmpty === -1
          ? stored.gift
          : null,
    };
  } catch {
    return freshState();
  }
}

let cleanup: (() => void) | undefined;

function initNewYear() {
  cleanup?.();
  const root = document.querySelector<HTMLElement>("[data-new-year]");
  if (!root) return;

  const controller = new AbortController();
  const { signal } = controller;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const screens = [...root.querySelectorAll<HTMLElement>("[data-ny-screen]")];
  const next = root.querySelector<HTMLButtonElement>("[data-ny-next]")!;
  const tree = root.querySelector<HTMLElement>("[data-ny-tree-scene]")!;
  const ornaments = [
    ...root.querySelectorAll<HTMLImageElement>("[data-ny-ornament]"),
  ];
  const treeTitle = root.querySelector<HTMLElement>("#ny-tree-title")!;
  const status = root.querySelector<HTMLElement>("[data-ny-status]")!;
  const fallback = root.querySelector<HTMLElement>("[data-ny-copy-fallback]")!;
  const fallbackInput = fallback.querySelector<HTMLInputElement>("input")!;
  let state = readState();
  let current: Screen = { type: "intro" };
  let selecting = false;
  let renderVersion = 0;

  const save = () => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // The game still works if browser storage is unavailable.
    }
  };

  const closeShare = (focus = false) => {
    root
      .querySelectorAll<HTMLButtonElement>(
        "[data-ny-share][aria-expanded='true']",
      )
      .forEach((button) => {
        button.setAttribute("aria-expanded", "false");
        if (focus) button.focus();
      });
    root
      .querySelectorAll<HTMLElement>("[data-ny-share-menu]")
      .forEach((menu) => {
        menu.hidden = true;
        menu.classList.remove("is-copied");
      });
    fallback.hidden = true;
  };

  const resolveScreen = (): Screen => {
    const gift = location.hash.match(/^#gift-([1-5])$/);
    if (gift) return { type: "gift", index: Number(gift[1]) - 1 };
    const step = location.hash.match(/^#(question|tree)-([1-7])$/);
    if (!step) return { type: "intro" };
    const firstEmpty = state.answers.indexOf(null);
    const index = Math.min(
      Number(step[2]) - 1,
      firstEmpty === -1 ? 6 : firstEmpty,
    );
    return {
      type:
        step[1] === "tree" && state.answers[index] !== null
          ? "tree"
          : "question",
      index,
    };
  };

  const screenHash = (screen: Screen) =>
    screen.type === "intro" ? "" : `#${screen.type}-${screen.index + 1}`;

  const revealScene = async (active: HTMLElement) => {
    const version = renderVersion;
    const images = [...active.querySelectorAll("img")].filter(
      (image) => image.offsetWidth,
    );
    for (const image of images) image.loading = "eager";
    if (reducedMotion.matches) return;
    const pending = images.filter((image) => !image.complete);
    if (pending.length) {
      const hold = active.animate([{ opacity: 0 }, { opacity: 0 }], 350);
      await Promise.race([
        Promise.allSettled(pending.map((image) => image.decode())),
        hold.finished.catch(() => {}),
      ]);
      hold.cancel();
      if (signal.aborted || version !== renderVersion) return;
    }
    const enter = (part: HTMLElement, delay: number, x = 0, scale = 1) => {
      part.animate(
        [
          { opacity: 0, translate: x + "px 14px", scale: String(scale) },
          { opacity: 1, translate: "0 0", scale: "1" },
        ],
        {
          duration: scale === 1 ? 540 : 780,
          delay,
          easing: "cubic-bezier(.2,.72,.22,1)",
          fill: "backwards",
        },
      );
    };

    active
      .querySelectorAll<HTMLElement>("[data-ny-reveal]")
      .forEach((part, index) => {
        enter(part, part === next ? 420 : index * 85);
      });
    const fir = active.querySelector<HTMLElement>(".ny-decorated-tree");
    if (!fir) return;
    enter(fir, 0, 0, 0.94);
    fir
      .querySelectorAll<HTMLElement>("[data-ny-ornament]:not([hidden])")
      .forEach((ornament, index) => {
        enter(ornament, 130 + index * 55);
      });

    // Both layers of a worker must move together across the branches.
    active
      .querySelectorAll<HTMLElement>(
        "[data-ny-characters] > img, .ny-result__scene > img",
      )
      .forEach((person) => {
        if (!person.offsetWidth) return;
        const right =
          person.offsetLeft > 0.5 * person.parentElement!.offsetWidth;
        enter(person, right ? 270 : 170, right ? 18 : -18);
      });
  };

  const showScreen = (
    screen: Screen,
    history: "push" | "replace" | "none" = "push",
    focus = true,
  ) => {
    renderVersion++;
    selecting = false;
    current = screen;
    closeShare();
    root.dataset.stage = screen.type;
    const screenId =
      screen.type === "intro" || screen.type === "tree"
        ? screen.type
        : `${screen.type}-${screen.index + 1}`;
    const active = screens.find(
      (candidate) => candidate.dataset.nyScreen === screenId,
    )!;
    screens.forEach((candidate) => {
      candidate.getAnimations({ subtree: true }).forEach((animation) => {
        if (animation.effect?.getTiming().iterations !== Infinity)
          animation.cancel();
      });
      candidate.hidden = candidate !== active;
    });
    const lastDecoration =
      screen.type === "gift" ? 6 : screen.type === "tree" ? screen.index : -1;
    ornaments.forEach((image) => {
      const question = Number(image.dataset.nyOrnamentQuestion);
      image.hidden =
        question > lastDecoration ||
        state.answers[question] !== Number(image.dataset.nyOrnamentAnswer);
    });
    root
      .querySelectorAll<HTMLButtonElement>("[data-ny-answer]")
      .forEach((button) => {
        const question = Number(button.dataset.nyQuestion);
        button.disabled = false;
        button.setAttribute(
          "aria-pressed",
          String(state.answers[question] === Number(button.dataset.nyAnswer)),
        );
      });
    if (screen.type === "tree") {
      const answer = state.answers[screen.index]!;
      tree.dataset.question = String(screen.index + 1);
      tree.dataset.answer = String(answer);
      tree.dataset.answers = JSON.stringify(state.answers);
      treeTitle.textContent = `Выбрано: ${newYearQuestions[screen.index].answers[answer].text}`;
      next.textContent =
        screen.index === 6 ? "Получить подарок" : "Наряжать дальше";
    }
    const hash = screenHash(screen);
    if (history !== "none" && location.hash !== hash) {
      window.history[history === "push" ? "pushState" : "replaceState"](
        null,
        "",
        `${location.pathname}${location.search}${hash}`,
      );
    }
    if (root.dataset.nyReady === "ready") void revealScene(active);
    if (focus) {
      active.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const shareUrl = () => {
    const url = new URL(location.href);
    url.search = "";
    return url.href;
  };

  const openShare = (button: HTMLButtonElement) => {
    const wasOpen = button.getAttribute("aria-expanded") === "true";
    closeShare();
    if (wasOpen || current.type !== "gift") return;
    const menu = document.getElementById(
      button.getAttribute("aria-controls")!,
    )!;
    const url = encodeURIComponent(shareUrl());
    const title = encodeURIComponent(newYearGifts[current.index].title);
    const urls = {
      max: `https://max.ru/:share?text=${encodeURIComponent(`${newYearGifts[current.index].title}\n${shareUrl()}`)}`,
      vk: `https://vk.com/share.php?url=${url}&title=${title}`,
      ok: `https://connect.ok.ru/offer?url=${url}&title=${title}`,
    };
    menu
      .querySelectorAll<HTMLAnchorElement>("[data-ny-social]")
      .forEach((link) => {
        link.href = urls[link.dataset.nySocial as keyof typeof urls];
      });
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    menu.querySelector<HTMLAnchorElement>("a")?.focus();
  };

  const copyLink = async () => {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "Ссылка на открытку скопирована";
      root
        .querySelector<HTMLElement>("[data-ny-share-menu]:not([hidden])")
        ?.classList.add("is-copied");
    } catch {
      fallback.hidden = false;
      fallbackInput.value = url;
      fallbackInput.focus();
      fallbackInput.select();
      status.textContent = "Скопируйте ссылку из поля";
    }
  };

  root.addEventListener(
    "click",
    async (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>("button");
      if (!button) return;
      if (button.hasAttribute("data-ny-start")) {
        state = freshState();
        save();
        showScreen({ type: "question", index: 0 });
      } else if (button.hasAttribute("data-ny-answer")) {
        if (selecting || current.type !== "question") return;
        const question = Number(button.dataset.nyQuestion);
        const answer = Number(button.dataset.nyAnswer);
        if (question !== current.index) return;
        selecting = true;
        const version = renderVersion;
        state.answers[question] = answer;
        state.answers.fill(null, question + 1);
        state.gift = null;
        save();
        button.setAttribute("aria-pressed", "true");
        button
          .closest(".ny-choices")!
          .querySelectorAll<HTMLButtonElement>("button")
          .forEach((choice) => {
            choice.disabled = true;
          });
        if (!reducedMotion.matches) {
          await button
            .animate([{ scale: "1" }, { scale: "1.05" }, { scale: "1" }], {
              duration: 260,
              easing: "ease-out",
            })
            .finished.catch(() => {});
        }
        if (!signal.aborted && version === renderVersion)
          showScreen({ type: "tree", index: question });
      } else if (
        button.hasAttribute("data-ny-next") &&
        current.type === "tree"
      ) {
        if (current.index < 6)
          showScreen({ type: "question", index: current.index + 1 });
        else {
          state.gift ??= Math.floor(Math.random() * newYearGifts.length) + 1;
          save();
          showScreen({ type: "gift", index: state.gift - 1 });
        }
      } else if (button.hasAttribute("data-ny-share")) openShare(button);
      else if (button.hasAttribute("data-ny-copy")) await copyLink();
      else if (button.hasAttribute("data-ny-copy-close")) closeShare(true);
    },
    { signal },
  );

  document.addEventListener(
    "click",
    (event) => {
      if (
        event.target instanceof Element &&
        !event.target.closest(".ny-postcard, .ny-copy-fallback")
      )
        closeShare();
    },
    { signal },
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") closeShare(true);
    },
    { signal },
  );
  window.addEventListener(
    "popstate",
    () => showScreen(resolveScreen(), "replace"),
    { signal },
  );
  window.addEventListener(
    "hashchange",
    () => {
      const requested = resolveScreen();
      if (screenHash(requested) !== screenHash(current))
        showScreen(requested, "replace");
    },
    { signal },
  );
  const updateVisibility = () => {
    root.classList.toggle("is-inactive", document.hidden);
  };
  document.addEventListener("visibilitychange", updateVisibility, { signal });
  updateVisibility();
  const initialScreen = resolveScreen();
  showScreen(initialScreen, "replace", false);
  const finishAppearance = () => {
    if (signal.aborted || root.dataset.nyReady === "ready") return;
    root.dataset.nyReady = "ready";
    void revealScene(screens.find((screen) => !screen.hidden)!);
  };
  const appearanceTimeout = window.setTimeout(finishAppearance, 2500);
  const backdrop =
    initialScreen.type === "intro"
      ? ".ny-backdrop--intro img"
      : initialScreen.type === "tree" || initialScreen.type === "gift"
        ? ".ny-backdrop--tree img"
        : ".ny-backdrop--game img";
  const initialImages = root.querySelectorAll<HTMLImageElement>(
    `${backdrop}, .ny-frost img, .ny-garland > img, [data-ny-screen]:not([hidden]) img`,
  );
  void Promise.all([
    document.fonts.ready,
    ...[...initialImages]
      .filter((image) => image.offsetWidth)
      .map((image) => image.decode().catch(() => undefined)),
  ]).then(() => {
    window.clearTimeout(appearanceTimeout);
    finishAppearance();
  });
  cleanup = () => {
    window.clearTimeout(appearanceTimeout);
    controller.abort();
    cleanup = undefined;
  };
  document.addEventListener("astro:before-swap", cleanup, {
    once: true,
    signal,
  });
}

document.addEventListener("astro:page-load", initNewYear);
