"use strict";

const hero = document.querySelector(".intro");
const film = hero.querySelector(".film");
const reel = film.querySelector("video");
const seek = hero.querySelector("input");
const [position, duration] = hero.querySelectorAll("time");
const notice = document.querySelector(".notice");
let active = null;
let messageTimer;

function clock(seconds) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const toggle = hero.querySelector(".previewToggle");
const track = hero.querySelector(".track");
let previewEnabled = !motion.matches;
let inView = !location.hash || location.hash === "#home";
let cued = false;
let frameId;

function updateTime(seconds = reel.currentTime) {
  const time = Math.min(seconds, seek.max);
  seek.value = time;
  const label = clock(time);
  if (position.textContent !== label) position.textContent = label;
  seek.setAttribute("aria-valuetext", seek.value + " ثانیه");
  seek.style.setProperty("--progress", (time / seek.max) * 100 + "%");
}

function followPreview() {
  if (active?.video === reel || reel.paused) return;
  if (Math.abs(reel.currentTime - seek.valueAsNumber) >= 0.05) updateTime();
  frameId = requestAnimationFrame(followPreview);
}

function showPlayState(playing) {
  toggle.classList.toggle("running", playing);
  toggle.setAttribute(
    "aria-label",
    playing ? "توقف پیش‌نمایش" : "پخش پیش‌نمایش",
  );
}

function syncPreview() {
  if (active?.video === reel) return;
  if (active || !inView || document.hidden || !previewEnabled) {
    reel.pause();
    return;
  }
  reel.play().catch((error) => {
    if (error.name !== "AbortError" && active?.video !== reel)
      showPlayState(false);
  });
}

function preparePreview() {
  reel.muted = true;
  reel.loop = true;
  reel.controls = false;
  reel.tabIndex = -1;
  reel.setAttribute("aria-hidden", "true");
  film.classList.add("preview");
  syncPreview();
}

reel.addEventListener("playing", () => {
  if (active?.video === reel) return;
  showPlayState(true);
  cancelAnimationFrame(frameId);
  followPreview();
});
reel.addEventListener("pause", () => {
  cancelAnimationFrame(frameId);
  showPlayState(false);
});

toggle.addEventListener("click", () => {
  previewEnabled = reel.paused;
  if (reel.error) reel.load();
  inView = true;
  if (previewEnabled && active) closePlayer(false);
  syncPreview();
});

seek.addEventListener("input", () => {
  if (active?.video === reel) return;
  cued = true;
  previewEnabled = false;
  reel.pause();
  updateTime(seek.valueAsNumber);
  reel.currentTime = seek.valueAsNumber;
});
reel.addEventListener("loadedmetadata", () => {
  if (!Number.isFinite(reel.duration)) return;
  duration.textContent = clock(Math.round(reel.duration));
  seek.max = Math.max(0.1, reel.duration - 0.1).toFixed(1);
  if (cued) reel.currentTime = seek.valueAsNumber;
});

motion.addEventListener("change", () => {
  previewEnabled = !motion.matches;
  syncPreview();
});
if ("IntersectionObserver" in window) {
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPreview();
  });
  visibility.observe(film);
} else inView = true;

preparePreview();
updateTime();

function closePlayer(restoreFocus = true) {
  if (!active) return;
  const { container, video, button, close } = active;
  active = null;
  video.pause();
  if (video.readyState >= 1) video.currentTime = 0;
  close.hidden = true;
  container.classList.remove("on", "playing");
  if (video === reel) {
    cued = false;
    updateTime(0);
    preparePreview();
  } else syncPreview();
  if (restoreFocus) button.focus({ preventScroll: true });
}

function showError() {
  notice.textContent = "پخش ویدیو ممکن نشد. لطفاً دوباره تلاش کنید.";
  notice.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (notice.hidden = true), 5000);
}

function bindPlayer(container, isReel = false) {
  const video = container.querySelector("video");
  const button = container.querySelector(isReel ? ".watch" : ".cover");
  const close = container.querySelector(isReel ? ".end" : ".closeClip");
  const player = { container, video, button, close };
  close.hidden = true;
  button.addEventListener("click", async () => {
    closePlayer(false);
    active = player;
    if (!isReel) syncPreview();
    notice.hidden = true;
    if (video.error) video.load();
    container.classList.add(isReel ? "on" : "playing");
    close.hidden = false;
    if (isReel) {
      film.classList.remove("preview");
      video.tabIndex = 0;
      video.controls = true;
      video.removeAttribute("aria-hidden");
      video.loop = false;
      video.muted = false;
      if (!cued) video.currentTime = 0;
      cancelAnimationFrame(frameId);
      hero.scrollIntoView({ block: "start" });
    }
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
      if (isReel) previewEnabled = false;
      closePlayer();
      showError();
    } else if (video === reel && film.classList.contains("preview")) {
      previewEnabled = false;
      showPlayState(false);
    }
  });
}

bindPlayer(hero, true);
document.querySelectorAll(".project").forEach((project) => bindPlayer(project));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.fullscreenElement) closePlayer();
});
document
  .querySelectorAll('a[href^="#"]')
  .forEach((link) => link.addEventListener("click", () => closePlayer(false)));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) active?.video.pause();
  syncPreview();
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
