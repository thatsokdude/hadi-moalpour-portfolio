"use strict";
const $ = (selector, parent = document) => parent.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const language = $(".lang");
const draft = $("#draft");
const drafts = { fa: draft.value, en: draft.dataset.templateEn };
const feedback = $(".feedback");
const copyPhone = $(".copyPhone");
const phoneFeedback = $(".phoneFeedback");
let feedbackTimer, phoneTimer;
let lang = "fa";
const say = (fa, en) => (lang === "fa" ? fa : en);
const english = all("[data-en]");
const labels = all("[data-label-en]");
for (const node of english)
  node.dataset.fa = node.tagName === "META" ? node.content : node.textContent;
for (const node of labels)
  node.dataset.labelFa = node.getAttribute("aria-label");

function localize(next) {
  drafts[lang] = draft.value;
  lang = next;
  root.lang = lang;
  root.dir = say("rtl", "ltr");
  for (const node of english) {
    if (node.tagName === "META") node.content = node.dataset[lang];
    else node.textContent = node.dataset[lang];
  }
  for (const node of labels)
    node.setAttribute(
      "aria-label",
      say(node.dataset.labelFa, node.dataset.labelEn),
    );
  language.lang = say("en", "fa");
  language.setAttribute(
    "aria-label",
    say("Switch to English", "تغییر زبان به فارسی"),
  );
  $("span", language).textContent = say("English", "فارسی");
  draft.value = drafts[lang];
  feedback.textContent = "";
  phoneFeedback.textContent = "";
  copyPhone.classList.remove("done");
  updateCopy();
  drawLibrary();
  updateLabels();
}
language.addEventListener("click", () => {
  localize(say("en", "fa"));
  try {
    localStorage.setItem("hm.lang", lang);
  } catch {}
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  try {
    history.replaceState(null, "", url);
  } catch {}
});
function updateCopy() {
  $(".copy").disabled = !draft.value.trim();
}
// Select a template field in one tap without changing user-written text.
const fields = new Set(
  Object.values(drafts).flatMap((text) => text.match(/\[[^\]\n]+\]/g) || []),
);
draft.addEventListener("click", () => {
  const caret = draft.selectionStart;
  if (caret !== draft.selectionEnd) return;
  const start = draft.value.lastIndexOf("[", caret);
  const end = draft.value.indexOf("]", caret);
  if (start < 0 || end < 0 || !fields.has(draft.value.slice(start, end + 1)))
    return;
  draft.setSelectionRange(start, end + 1);
});
draft.addEventListener("input", () => {
  updateCopy();
  feedback.textContent = "";
});
async function copyText(value, source) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // Keep the message or phone number selected for manual copying on older browsers.
    const selection = window.getSelection();
    if (source === draft) {
      draft.focus({ preventScroll: true });
      draft.select();
    } else {
      selection?.selectAllChildren(source);
    }
    try {
      if (!document.execCommand("copy")) return false;
      if (source !== draft) selection?.removeAllRanges();
      return true;
    } catch {
      return false;
    }
  }
}
$(".copy").addEventListener("click", async () => {
  const copied = await copyText(draft.value, draft);
  feedback.textContent = copied
    ? say("پیام کپی شد", "Message copied")
    : say("متن را انتخاب و کپی کنید.", "Select the message and copy it.");
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => (feedback.textContent = ""), 3000);
});
copyPhone.addEventListener("click", async () => {
  const number = $(".tel bdi");
  const copied = await copyText(number.textContent.replace(/\s/g, ""), number);
  copyPhone.classList.toggle("done", copied);
  phoneFeedback.textContent = copied
    ? say("شماره کپی شد", "Number copied")
    : say("شماره را انتخاب و کپی کنید.", "Select the number and copy it.");
  clearTimeout(phoneTimer);
  phoneTimer = setTimeout(() => {
    copyPhone.classList.remove("done");
    phoneFeedback.textContent = "";
  }, 2600);
});

// The hero never decodes alongside a playing project.
const film = $(".film"),
  reel = $("#reel");
let heroVisible = !("IntersectionObserver" in window);
let playing = false;
function syncLoop() {
  if (
    playing ||
    !heroVisible ||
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
    reel.src = matchMedia("(max-width:720px)").matches
      ? "media/loop-small.mp4"
      : "media/loop.mp4";
  }
  if (reel.paused && !reel.error) reel.play().catch(() => {});
}
reel.addEventListener("playing", () => film.classList.add("ready"));
reel.addEventListener("error", () => film.classList.remove("ready"));
if (motion.addEventListener) motion.addEventListener("change", syncLoop);
else motion.addListener(syncLoop);
window.addEventListener("pageshow", syncLoop);

// Only the selected project has video elements. Each page adds at most three thumbnails.
const formats = {
  all: ["همهٔ پروژه‌ها", "All projects"],
  youtube: ["یوتیوب", "YouTube"],
  instagram: ["اینستاگرام", "Instagram"],
  shorts: ["شورتس", "Shorts"],
  motion: ["موشن‌گرافیک", "Motion graphics"],
  animation: ["انیمیشن", "Animation"],
  brand: ["تبلیغاتی", "Brand film"],
};
const format = (id) => (formats[id] ? say(...formats[id]) : id);
const pageSize = 3;
const category = $(".category"),
  picks = $(".picks");
let filter = "all",
  page = 0;
let project = projects[0];
const group = () =>
  projects.filter((item) => filter === "all" || item.category === filter);
const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function drawLibrary() {
  const items = group();
  const total = Math.ceil(items.length / pageSize);
  $(".catalog").hidden = projects.length <= pageSize;
  $(".pager").hidden = total <= 1;
  const categories = new Set(["all", ...projects.map((item) => item.category)]);
  category.replaceChildren(
    ...Array.from(
      categories,
      (id) => new Option(format(id), id, false, id === filter),
    ),
  );
  $(".count").textContent = page + 1 + " / " + total;
  $(".prev").disabled = page === 0;
  $(".nextPage").disabled = page === total - 1;
  const first = page * pageSize;
  picks.replaceChildren(
    ...items.slice(first, first + pageSize).map((item) => {
      const button = $("#pick").content.firstElementChild.cloneNode(true);
      button.dataset.id = item.id;
      button.toggleAttribute("data-portrait", item.ratio < 1);
      button.setAttribute("aria-pressed", item === project);
      $("img", button).src = item.poster;
      $("time", button).textContent = clock(Math.round(item.duration));
      $("strong", button).textContent = item.title[lang];
      $(".identity span", button).textContent = format(item.category);
      button.addEventListener("click", () => {
        if (project === item) togglePlayback();
        else choose(item);
        // Keep the controls reachable after a tall vertical clip replaces a wide one.
        if (stage.getBoundingClientRect().top < 0)
          $(".workHead").scrollIntoView({ block: "start" });
      });
      return button;
    }),
  );
}
function changePage(number) {
  page = number;
  const item = group()[page * pageSize];
  if (item) choose(item);
  drawLibrary();
}
category.addEventListener("change", () => {
  filter = category.value;
  changePage(0);
});
$(".prev").addEventListener("click", () => changePage(page - 1));
$(".nextPage").addEventListener("click", () => changePage(page + 1));

// In split mode the final cut is the playback clock. The source follows muted.
const stage = $(".stage"),
  canvas = $(".canvas"),
  before = $(".original"),
  after = $(".edit");
const split = $(".divider input"),
  scrub = $(".scrub"),
  play = $(".playback"),
  sound = $(".sound"),
  expand = $(".expand");
const modes = all("button[data-mode]"),
  retry = $(".retry"),
  spinner = $(".loading");
const media = [after, before];
let mode = "split",
  time = 0,
  muted = false,
  revision = 0;
let loadingTimer, timer;
let started = false;
const master = () => (mode === "before" ? before : after);
const visible = () => (mode === "split" ? media : [master()]);
const lengthOf = (v) =>
  Number.isFinite(v.duration) && v.duration > 0
    ? v.duration
    : (v === before && project.beforeDuration) || project.duration;
const activeDuration = () => lengthOf(master());

function updateLabels() {
  $(".demo").hidden = !project.demo;
  $(".cutNote").textContent = project.note[lang];
  play.setAttribute(
    "aria-label",
    playing ? say("توقف", "Pause") : say("پخش", "Play"),
  );
  sound.setAttribute(
    "aria-label",
    muted ? say("وصل صدا", "Unmute") : say("قطع صدا", "Mute"),
  );
  expand.setAttribute(
    "aria-label",
    stage.classList.contains("big")
      ? say("خروج از تمام‌صفحه", "Exit fullscreen")
      : say("تمام‌صفحه", "Fullscreen"),
  );
  updateSplit();
}
function updateSplit() {
  const value = split.valueAsNumber;
  stage.style.setProperty("--split", value + "%");
  const beforeShare = say(100 - value, value);
  stage.dataset.thin =
    beforeShare < 26 ? "before" : beforeShare > 74 ? "after" : "";
  split.setAttribute(
    "aria-valuetext",
    say(beforeShare + " درصد قبل از تدوین", beforeShare + "% before"),
  );
}
split.addEventListener("input", updateSplit);
function position(value) {
  const end = activeDuration();
  time = Math.min(Math.max(0, value), end);
  if (Number(scrub.max) !== end) scrub.max = end;
  scrub.value = time;
  scrub.style.setProperty("--progress", (time / end) * 100 + "%");
  const current = clock(time);
  if (scrub.getAttribute("aria-valuetext") !== current) {
    $(".elapsed").textContent = current;
    scrub.setAttribute("aria-valuetext", current);
  }
  const duration = clock(Math.round(end));
  if ($(".duration").textContent !== duration)
    $(".duration").textContent = duration;
}
function updateAudio() {
  sound.hidden = !project.audio;
  sound.classList.toggle("off", muted);
  for (const video of media)
    video.muted = muted || video !== master() || !project.audio;
}
sound.addEventListener("click", () => {
  muted = !muted;
  updateAudio();
  updateLabels();
});
function loading(show) {
  clearTimeout(loadingTimer);
  if (!show) spinner.hidden = true;
  else loadingTimer = setTimeout(() => (spinner.hidden = false), 320);
}
function pause() {
  ++revision;
  clearInterval(timer);
  playing = false;
  for (const v of media) v.pause();
  loading(false);
  stage.classList.remove("playing");
  updateLabels();
  syncLoop();
}
function failure() {
  pause();
  retry.hidden = false;
}
function attach(video) {
  if (!video.hasAttribute("src")) {
    video.src = video === before ? project.before : project.after;
    video.load();
  }
}
function seek(value) {
  position(value);
  started = true;
  for (const v of visible()) {
    attach(v);
    v.currentTime = time;
  }
}
function tick() {
  if (!playing) return;
  const leader = master();
  if (leader.seeking || leader.readyState < 2) return;
  position(leader.currentTime);
  if (mode !== "split" || before.seeking || before.readyState < 2) return;
  const drift = leader.currentTime - before.currentTime;
  if (Math.abs(drift) > 0.11) {
    before.currentTime = leader.currentTime;
  } else {
    const rate = Math.abs(drift) > 0.035 ? 1 + drift * 0.8 : 1;
    if (Math.abs(before.playbackRate - rate) > 0.005)
      before.playbackRate = rate;
  }
}
async function start() {
  const id = ++revision;
  playing = true;
  syncLoop();
  stage.classList.add("playing");
  updateLabels();
  loading(true);
  retry.hidden = true;
  if (time >= activeDuration() - 0.04) position(0);
  started = true;
  updateAudio();
  try {
    const tracks = visible();
    const jobs = tracks.map(async (video) => {
      attach(video);
      video.playbackRate = 1;
      if (Math.abs(video.currentTime - time) > 0.04) video.currentTime = time;
      // Start both loads within the click gesture for mobile browsers.
      await video.play();
      if (id !== revision) return;
      // Hold the first frame if the other half is still buffering.
      if (tracks.some((v) => v !== video && (v.readyState < 3 || v.seeking)))
        video.pause();
    });
    await Promise.all(jobs);
    if (id !== revision) return;
    const held = tracks.filter((v) => v.paused && !v.ended);
    if (held.length) {
      await Promise.all(held.map((v) => v.play()));
      if (id !== revision) return;
    }
    loading(false);
    tick();
    timer = setInterval(tick, 100);
  } catch (error) {
    if (id !== revision) return;
    // Some devices only allow one video at a time. Keep the final cut playable.
    if (error.name === "NotAllowedError" && mode === "split") {
      pause();
      selectMode("after");
    } else failure();
  }
}
function togglePlayback() {
  if (playing) {
    tick();
    pause();
  } else start();
}
play.addEventListener("click", togglePlayback);
retry.addEventListener("click", () => {
  for (const video of visible()) video.load();
  start();
});
canvas.addEventListener("click", (event) => {
  if (mode !== "split" && !event.target.closest(".divider")) togglePlayback();
});
scrub.addEventListener("input", () => seek(scrub.valueAsNumber));

for (const video of media) {
  video.addEventListener("loadedmetadata", () => {
    if (video === master()) position(time);
    if (
      started &&
      visible().includes(video) &&
      time > 0 &&
      Math.abs(video.currentTime - time) > 0.08
    )
      video.currentTime = time;
  });
  video.addEventListener("ended", () => {
    if (video === master()) {
      pause();
      position(activeDuration());
    }
  });
  video.addEventListener("error", () => {
    if (video.error && visible().includes(video)) failure();
  });
  video.addEventListener("waiting", () => {
    if (playing && visible().includes(video)) loading(true);
  });
  video.addEventListener("playing", () => {
    if (visible().every((v) => v.readyState >= 3)) loading(false);
  });
}
function selectMode(next) {
  const resume = playing;
  if (resume) tick();
  const fraction = time / activeDuration();
  pause();
  mode = next;
  stage.dataset.mode = mode;
  modes.forEach((button) =>
    button.setAttribute("aria-pressed", button.dataset.mode === mode),
  );
  retry.hidden = true;
  updateAudio();
  const target = project.synced ? time : fraction * activeDuration();
  if (started) seek(target);
  else position(0);
  if (resume) start();
}
modes.forEach((button) =>
  button.addEventListener("click", () => {
    if (mode !== button.dataset.mode) selectMode(button.dataset.mode);
    else if (mode === "split") {
      split.value = 50;
      updateSplit();
    }
  }),
);
function choose(item) {
  pause();
  project = item;
  started = false;
  time = 0;
  for (const video of media) {
    video.removeAttribute("src");
    if (video === before && !item.before) video.removeAttribute("poster");
    else
      video.poster =
        video === before ? item.beforePoster || item.poster : item.poster;
    video.load();
  }
  all(".pick").forEach((node) =>
    node.setAttribute("aria-pressed", node.dataset.id === item.id),
  );
  stage.classList.toggle("portrait", item.ratio < 1);
  stage.style.setProperty("--ratio", item.ratio);
  stage.style.setProperty("--art", 'url("' + item.poster + '")');
  $(".modes").hidden = !item.before;
  $("[data-mode=split]", $(".modes")).hidden = !item.synced;
  split.value = 48;
  selectMode(item.synced && item.before ? "split" : "after");
  updateLabels();
}

function big(enabled) {
  stage.classList.toggle("big", enabled);
  updateLabels();
}
document.addEventListener("fullscreenchange", () =>
  big(document.fullscreenElement === stage),
);
async function fullscreen() {
  if (document.fullscreenElement === stage) return document.exitFullscreen();
  if (stage.classList.contains("big")) {
    big(false);
    return;
  }
  try {
    await stage.requestFullscreen();
  } catch {
    big(true);
  }
}
expand.addEventListener("click", fullscreen);
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    stage.classList.contains("big") &&
    !document.fullscreenElement
  )
    big(false);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) pause();
  syncLoop();
});
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncLoop();
  }).observe(film);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && playing && !stage.classList.contains("big"))
      pause();
  }).observe(stage);
}
let initial = new URLSearchParams(location.search).get("lang");
if (initial !== "en" && initial !== "fa")
  try {
    initial = localStorage.getItem("hm.lang");
  } catch {}
localize(initial === "en" ? "en" : "fa");
choose(project);
syncLoop();

if (
  "IntersectionObserver" in window &&
  Element.prototype.animate &&
  !motion.matches
) {
  const reveal = new IntersectionObserver(
    (entries) => {
      let i = 0;
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (
          motion.matches ||
          boundingClientRect.top < 0 ||
          target.matches(":focus-within")
        )
          continue;
        const fx = target.animate(
          [
            {
              opacity: 0,
              transform: "translateY(21px) scale(.985)",
              easing: "cubic-bezier(.18,.72,.29,1)",
            },
            {
              opacity: 1,
              transform: "translateY(-1px) scale(1.001)",
              offset: 0.83,
            },
            { opacity: 1, transform: "none" },
          ],
          { duration: 570, delay: Math.min(i++, 3) * 55, fill: "backwards" },
        );
        const finish = () => fx.finish();
        target.addEventListener("focusin", finish);
        fx.onfinish = () => target.removeEventListener("focusin", finish);
      }
    },
    { rootMargin: "0px 0px -3% 0px" },
  );
  all(".workHead,.viewer,.library,.services article,.trial,.brief").forEach(
    (node) => reveal.observe(node),
  );
}
