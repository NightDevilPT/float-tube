(() => {
  const BTN = "ytpip-btn";
  const ICON =
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10h6V4"/><path d="m2 4 6 6"/><path d="M21 10V7a2 2 0 0 0-2-2h-7"/><path d="M3 14v2a2 2 0 0 0 2 2h3"/><rect x="12" y="14" width="10" height="7" rx="1"/></svg>';

  // ---- toast (F4) ---------------------------------------------------------
  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "ytpip-toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
  }

  // ---- find the main video (watch page or Shorts) -------------------------
  function mainVideo() {
    const score = (v) => {
      const r = v.getBoundingClientRect();
      return (v.paused ? 0 : 1e9) + Math.max(0, r.width * r.height);
    };
    return [...document.querySelectorAll("video")]
      .filter((v) => v.videoWidth > 0)
      .sort((a, b) => score(b) - score(a))[0];
  }

  // ---- toggle -------------------------------------------------------------
  let lastToggle = 0;
  // Native PiP is the default (frameless, always matches the video shape).
  // Shift+click on the player button opens the custom window instead.
  let selfExit = false;
  // Leaving PiP. If the page is still in PiP two seconds later, Chrome and the page
  // have got out of step (see the visibilitychange note below): tell the user.
  const exitNative = () => {
    if (!document.pictureInPictureElement) return Promise.resolve();
    selfExit = true;
    setTimeout(() => {
      if (document.pictureInPictureElement) toast("Video is stuck in picture-in-picture. Press F5 to reload the page.");
    }, 2000);
    return document.exitPictureInPicture();
  };
  async function toggle(custom = false) {
    const now = Date.now();
    if (now - lastToggle < 400) return; // hotkey can arrive twice
    lastToggle = now;
    auto = false;
    try {
      if (document.pictureInPictureElement) return await exitNative();
      if (YTPipWindow.isOpen()) return YTPipWindow.close();
      const v = mainVideo();
      if (!v) return toast("No video found on this page");
      v.disablePictureInPicture = false;
      if (custom && YTPipWindow.supported) await YTPipWindow.open(v);
      else await v.requestPictureInPicture();
    } catch (e) {
      toast(e && e.name === "NotAllowedError"
        ? "Chrome blocked PiP. Click the button or press Alt+P again."
        : "Couldn't open the floating player.");
    }
  }

  // ---- button in the player controls (F1, F3) -----------------------------
  function ensureButton() {
    const bar = document.querySelector(".ytp-right-controls");
    if (!bar || bar.querySelector("." + BTN)) return;
    const b = document.createElement("button");
    b.className = "ytp-button " + BTN;
    b.title = "Float video (Alt+P) · Shift+click for custom window";
    b.setAttribute("aria-label", "Float video");
    b.innerHTML = ICON;
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      toggle(e.shiftKey);
    });
    bar.prepend(b);
  }

  let raf = 0;
  new MutationObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ensureButton);
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("yt-navigate-finish", ensureButton);
  ensureButton();

  // ---- auto-open when you leave the tab / app -----------------------------
  // Chrome fires the "enterpictureinpicture" media action when a playing tab is
  // hidden. That is the only way to open PiP without a click.
  let auto = false;
  async function autoOpen() {
    const v = mainVideo();
    if (!v || v.paused || YTPipWindow.isOpen() || document.pictureInPictureElement) return;
    v.disablePictureInPicture = false;
    await v.requestPictureInPicture();
    auto = true;
  }
  // Media-session handlers: auto-open, plus the next / previous / skip buttons
  // Chrome shows inside its native PiP window.
  function registerMedia() {
    const set = (action, fn) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch (_) {} };
    const skip = (d) => { const v = mainVideo(); if (v) v.currentTime = Math.max(0, v.currentTime + d); };
    set("enterpictureinpicture", autoOpen);
    set("nexttrack", () => YTPipWindow.next());
    set("previoustrack", () => YTPipWindow.prev());
    set("seekbackward", (d) => skip(-((d && d.seekOffset) || 10)));
    set("seekforward", (d) => skip((d && d.seekOffset) || 10));
  }
  registerMedia();
  document.addEventListener("playing", registerMedia, true); // YouTube re-sets its handlers
  document.addEventListener("yt-navigate-finish", registerMedia);
  // Back on the tab: put the video back on the page and keep it playing.
  // Chrome closes an automatically opened PiP window ITSELF when you return. If we
  // also call exitPictureInPicture() at that same instant the two collide: the window
  // disappears but the page stays "in picture-in-picture" (YouTube shows "Playing in
  // picture-in-picture", black video, audio only) and nothing can undo it. So we wait
  // and only step in if Chrome has not closed it.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !auto) return;
    auto = false;
    if (YTPipWindow.isOpen()) YTPipWindow.close(true); // our own window: no collision
    setTimeout(() => {
      if (document.visibilityState === "visible" && document.pictureInPictureElement) exitNative().catch(() => {});
    }, 1500);
  });
  // Closing the native PiP window with its X pauses the video. "Back to tab"
  // (tab visible and focused) and our own exits keep it playing.
  document.addEventListener("leavepictureinpicture", (e) => {
    if (selfExit) { selfExit = false; return; }
    if (document.visibilityState === "visible" && document.hasFocus()) return;
    if (e.target && e.target.pause) e.target.pause();
  }, true);

  // ---- triggers -----------------------------------------------------------
  chrome.runtime.onMessage.addListener((m) => m && m.type === "toggle" && toggle());
  document.addEventListener("keydown", (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyP") {
      e.preventDefault();
      toggle();
    }
  });
})();
