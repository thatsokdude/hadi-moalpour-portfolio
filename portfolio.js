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

function updateTime() {
  position.textContent = clock(seek.valueAsNumber);
  seek.setAttribute("aria-valuetext", seek.value + " ثانیه");
}

function previewFrame() {
  updateTime();
  if (active?.video === reel) return;
  reel.controls = false;
  reel.tabIndex = -1;
  film.classList.add("preview");
  if (reel.readyState >= 1) reel.currentTime = seek.valueAsNumber;
  else if (
    reel.networkState === HTMLMediaElement.NETWORK_IDLE ||
    reel.networkState === HTMLMediaElement.NETWORK_EMPTY
  )
    reel.load();
}

seek.addEventListener("input", previewFrame);
reel.addEventListener("loadedmetadata", () => {
  if (!Number.isFinite(reel.duration)) return;
  duration.textContent = clock(Math.round(reel.duration));
  seek.max = Math.max(0, reel.duration - 0.1).toFixed(1);
  if (film.classList.contains("preview") || active?.video === reel)
    reel.currentTime = seek.valueAsNumber;
});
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
    seek.value = 0;
    updateTime();
  }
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
    notice.hidden = true;
    if (video.error) video.load();
    container.classList.add(isReel ? "on" : "playing");
    close.hidden = false;
    if (isReel) {
      film.classList.remove("preview");
      video.tabIndex = 0;
      video.controls = true;
      if (video.readyState >= 1) video.currentTime = seek.valueAsNumber;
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
      closePlayer();
      showError();
    } else if (video === reel && film.classList.contains("preview")) {
      film.classList.remove("preview");
      showError();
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
});
