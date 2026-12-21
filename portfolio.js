"use strict";
const film = document.querySelector(".film");
const reel = film.querySelector("video");
const notice = document.querySelector(".notice");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const smallScreen = window.matchMedia("(max-width: 720px)");
let active = null;
let messageTimer;
let inView = !("IntersectionObserver" in window);

// Load a single silent rendition, only when the hero can be seen.
function syncLoop() {
  if (
    active ||
    !inView ||
    document.hidden ||
    motion.matches ||
    navigator.connection?.saveData
  ) {
    reel.pause();
    if (motion.matches) film.classList.remove("ready");
    return;
  }
  if (!reel.hasAttribute("src")) {
    reel.muted = true;
    reel.src = smallScreen.matches ? "media/loop-small.mp4" : "media/loop.mp4";
  }
  if (reel.paused && !reel.error) {
    // Autoplay restrictions leave the matching poster visible.
    reel.play().catch(() => {});
  }
}
reel.addEventListener("playing", () => film.classList.add("ready"));
reel.addEventListener("error", () => film.classList.remove("ready"));
if ("IntersectionObserver" in window) {
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncLoop();
  });
  visibility.observe(film);
}
motion.addEventListener("change", syncLoop);
window.addEventListener("pageshow", syncLoop);
syncLoop();

function closePlayer(restoreFocus = true, switching = false) {
  if (!active) return;
  const { container, video, button, close } = active;
  active = null;
  video.pause();
  if (video.readyState >= 1) video.currentTime = 0;
  close.hidden = true;
  container.classList.remove("playing");
  if (!switching) syncLoop();
  if (restoreFocus) button.focus({ preventScroll: true });
}

function showError() {
  notice.textContent = "پخش ویدیو ممکن نشد. لطفاً دوباره تلاش کنید.";
  notice.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (notice.hidden = true), 5000);
}

function bindPlayer(container) {
  const video = container.querySelector("video");
  const button = container.querySelector(".cover");
  const close = container.querySelector(".closeClip");
  const player = { container, video, button, close };
  close.hidden = true;
  button.addEventListener("click", async () => {
    closePlayer(false, true);
    active = player;
    syncLoop();
    notice.hidden = true;
    if (video.error) video.load();
    container.classList.add("playing");
    close.hidden = false;
    video.focus({ preventScroll: true });
    try {
      await video.play();
    } catch (error) {
      if (active !== player || error.name === "AbortError") return;
      if (error.name !== "NotAllowedError") {
        closePlayer();
        showError();
      }
    }
  });
  close.addEventListener("click", () => closePlayer());
  video.addEventListener("ended", () => {
    if (active === player)
      closePlayer(container.contains(document.activeElement));
  });
  video.addEventListener("error", () => {
    if (active === player) {
      closePlayer();
      showError();
    }
  });
}

document.querySelectorAll(".project").forEach((project) => bindPlayer(project));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.fullscreenElement) closePlayer();
});
document
  .querySelectorAll('a[href^="#"]')
  .forEach((link) => link.addEventListener("click", () => closePlayer(false)));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) active?.video.pause();
  syncLoop();
});

// Reveal once per item. The page stays fully visible if motion is disabled or unsupported.
if ("IntersectionObserver" in window && Element.prototype.animate) {
  const reveal = new IntersectionObserver(
    (entries) => {
      let index = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target;
        reveal.unobserve(item);
        if (
          motion.matches ||
          item.matches(":focus-within") ||
          entry.boundingClientRect.top < 0
        )
          continue;
        const animation = item.animate(
          [
            {
              opacity: 0,
              transform: "translateY(26px) scale(.968)",
              easing: "cubic-bezier(.16,.75,.3,1)",
            },
            {
              opacity: 1,
              transform: "translateY(-1px) scale(1.003)",
              offset: 0.8,
              easing: "ease-out",
            },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: 640,
            delay: Math.min(index++, 3) * 65,
            fill: "backwards",
          },
        );
        const finish = () => animation.finish();
        item.addEventListener("focusin", finish);
        animation.onfinish = () => item.removeEventListener("focusin", finish);
      }
    },
    { rootMargin: "0px 0px -4% 0px" },
  );
  document
    .querySelectorAll(
      ".galleryTitle,.project,.offers h2,.services article,.contact > *",
    )
    .forEach((item) => reveal.observe(item));
}
