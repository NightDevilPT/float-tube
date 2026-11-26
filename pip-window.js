// Custom floating mini-player (Document Picture-in-Picture).
// The page's <video> stays where it is; we mirror it with captureStream()
// and drive the original from our controls.
const YTPipWindow = (() => {
  const supported = "documentPictureInPicture" in window;
  const PRESETS = { S: 320, M: 480, L: 720 };
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const SMALL = 10, BIG = 30; // seconds: click = 10, Shift+click = 30

  const svg = (d, s = 16) =>
    `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    play: svg('<polygon points="6 3 20 12 6 21 6 3" fill="currentColor"/>'),
    pause: svg('<rect x="14" y="3" width="5" height="18" rx="1" fill="currentColor"/><rect x="5" y="3" width="5" height="18" rx="1" fill="currentColor"/>'),
    close: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    next: svg('<polygon points="5 4 15 12 5 20 5 4" fill="currentColor"/><line x1="19" x2="19" y1="5" y2="19"/>'),
    prev: svg('<polygon points="19 20 9 12 19 4 19 20" fill="currentColor"/><line x1="5" x2="5" y1="19" y2="5"/>'),
    back: svg('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', 22),
    fwd: svg('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>', 22),
    vol: svg('<path d="M11 4.7 6.5 9H3v6h3.5L11 19.3z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>'),
    mute: svg('<path d="M11 4.7 6.5 9H3v6h3.5L11 19.3z" fill="currentColor"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>'),
  };

  const CSS = `
:root{
  --background:oklch(1 0 0);--foreground:oklch(0.145 0 0);
  --card:oklch(1 0 0);--card-foreground:oklch(0.145 0 0);
  --primary:oklch(0.205 0 0);--primary-foreground:oklch(0.985 0 0);
  --secondary:oklch(0.97 0 0);--secondary-foreground:oklch(0.205 0 0);
  --muted:oklch(0.97 0 0);--muted-foreground:oklch(0.556 0 0);
  --accent:oklch(0.97 0 0);--accent-foreground:oklch(0.205 0 0);
  --destructive:oklch(0.577 0.245 27.325);
  --border:oklch(0.922 0 0);--input:oklch(0.922 0 0);--ring:oklch(0.708 0 0);
  --radius:0.625rem;
}
:root.dark{
  --background:oklch(0.145 0 0);--foreground:oklch(0.985 0 0);
  --card:oklch(0.205 0 0);--card-foreground:oklch(0.985 0 0);
  --primary:oklch(0.922 0 0);--primary-foreground:oklch(0.205 0 0);
  --secondary:oklch(0.269 0 0);--secondary-foreground:oklch(0.985 0 0);
  --muted:oklch(0.269 0 0);--muted-foreground:oklch(0.708 0 0);
  --accent:oklch(0.269 0 0);--accent-foreground:oklch(0.985 0 0);
  --destructive:oklch(0.704 0.191 22.216);
  --border:oklch(1 0 0 / 10%);--input:oklch(1 0 0 / 15%);--ring:oklch(0.556 0 0);
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;background:#000;
  font:500 12px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--card-foreground)}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
button:focus-visible,input:focus-visible{outline:2px solid var(--ring);outline-offset:1px}
.root{position:relative;width:100%;height:100%;container-type:size}
video{display:block;width:100%;height:100%;object-fit:contain;background:#000}

.glass{border:1px solid var(--border);color:var(--card-foreground);
  background:color-mix(in oklab,var(--card) 86%,transparent);backdrop-filter:blur(14px)}
.top{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:8px;align-items:center;
  opacity:0;transition:opacity .15s;pointer-events:none}
.top>*{pointer-events:auto}
.title{flex:1;min-width:0;height:28px;padding:0 12px;border-radius:999px;text-align:left;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:background .15s}
.title:hover{background:var(--accent)}
.close{flex:none;width:28px;height:28px;border-radius:999px;display:grid;place-items:center;transition:background .15s,color .15s}
.close:hover{background:var(--destructive);color:#fff;border-color:transparent}

/* YouTube-style bottom controls: dark scrim, thin red progress line, white icons */
.bar{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;gap:2px;
  padding:28px 10px 6px;color:#fff;
  background:linear-gradient(to top,oklch(0 0 0 / 80%),oklch(0 0 0 / 45%) 55%,transparent);
  --primary:#fff;--primary-foreground:oklch(0.145 0 0);--input:oklch(1 0 0 / 30%);
  --secondary:oklch(1 0 0 / 14%);--accent:oklch(1 0 0 / 22%);--muted:oklch(1 0 0 / 14%);
  --border:transparent;--secondary-foreground:#fff;--muted-foreground:oklch(1 0 0 / 70%);
  --card-foreground:#fff;--foreground:#fff;
  opacity:0;transition:opacity .15s}
.bar .time{color:oklch(1 0 0 / 88%)}
.chapter{max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[hidden]{display:none!important}
.seek{--fill:var(--destructive);height:12px}
.seek::-webkit-slider-runnable-track{height:3px}
.seek:hover::-webkit-slider-runnable-track{height:5px}
.seek::-webkit-slider-thumb{opacity:0;transition:opacity .1s}
.seek:hover::-webkit-slider-thumb{opacity:1}
.center{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  gap:clamp(6px,3cqw,22px);pointer-events:none;opacity:0;transition:opacity .15s}
.center>*{pointer-events:auto}
.center .ib{width:clamp(30px,9cqmin,48px);height:clamp(30px,9cqmin,48px);border:1px solid var(--border);
  background:color-mix(in oklab,var(--card) 72%,transparent);backdrop-filter:blur(10px)}
.center .ib:hover{background:var(--accent)}
.center .ib.play{width:clamp(40px,14cqmin,68px);height:clamp(40px,14cqmin,68px);border-color:transparent;background:var(--primary)}
.center .ib svg{width:55%;height:55%}
.center .ib.skip span{font-size:clamp(7px,2.4cqmin,10px)}
/* controls only while the mouse is over the window; otherwise just the video */
.root:hover .bar,.root:hover .top{opacity:1;transform:none}
.root:hover .center{opacity:1}
.root:not(:hover) *{cursor:none}
/* very short windows: hide the side buttons, keep play */
@container (max-height:150px){.center .ib:not(.play){display:none}}

.row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px}
.extra{display:flex;align-items:center;gap:6px;margin-left:auto}
.time{color:var(--muted-foreground);font-variant-numeric:tabular-nums;white-space:nowrap}

.ib{position:relative;width:28px;height:28px;border-radius:999px;display:grid;place-items:center;flex:none;
  color:var(--card-foreground);transition:background .15s,transform .1s}
.ib:hover{background:var(--accent)}.ib:active{transform:scale(.94)}
.ib:disabled{opacity:.4;cursor:default}
.ib.skip span{position:absolute;font-size:7px;font-weight:700;top:50%;left:50%;transform:translate(-50%,-42%)}
.ib.play{width:32px;height:32px;background:var(--primary);color:var(--primary-foreground)}
.ib.play:hover{opacity:.9;background:var(--primary)}
.chip{height:24px;min-width:24px;padding:0 8px;border-radius:calc(var(--radius) - 2px);
  font-variant-numeric:tabular-nums;color:var(--secondary-foreground);background:var(--secondary);
  border:1px solid var(--border);transition:background .15s}
.chip:hover{background:var(--accent)}
.seg{display:flex;padding:2px;gap:2px;border-radius:calc(var(--radius) - 2px);background:var(--muted);border:1px solid var(--border)}
.seg button{height:18px;width:22px;border-radius:calc(var(--radius) - 4px);color:var(--muted-foreground);transition:background .15s,color .15s}
.seg button:hover{color:var(--foreground)}
.seg button.on{background:var(--primary);color:var(--primary-foreground)}

input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:14px;background:none;cursor:pointer;--pct:0%}
input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:999px;
  background:linear-gradient(to right,var(--fill,var(--primary)) var(--pct),var(--input) var(--pct))}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-4px;
  border-radius:999px;background:var(--fill,var(--primary));box-shadow:0 1px 3px oklch(0 0 0 / 40%)}
input[type=range]:disabled{cursor:default;opacity:.5}
.vol{width:56px}
.live{color:var(--destructive);font-weight:700;letter-spacing:.06em}
.toast{position:absolute;left:50%;top:44px;transform:translateX(-50%);padding:6px 10px;border-radius:999px;
  font-size:11px;opacity:0;pointer-events:none;transition:opacity .15s}
.toast.on{opacity:1}
`;

  let win = null;
  let skipPause = false;
  let saved = {}; // { size, speed }
  try { chrome.storage.local.get(["size", "speed"]).then((r) => (saved = r || {})).catch(() => {}); } catch (_) {}
  const persist = (patch) => {
    Object.assign(saved, patch);
    try { chrome.storage.local.set(patch); } catch (_) {}
  };

  const fmt = (s) => {
    if (!isFinite(s)) return "0:00";
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
  };
  const el = (doc, tag, cls, html) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };

  // ---- next / previous video: drive YouTube's own controls ----------------
  const visible = (b) => b && b.offsetParent !== null && getComputedStyle(b).display !== "none";
  function nextVideo() {
    const b = document.querySelector(".ytp-next-button") || document.querySelector("#navigation-button-down button");
    if (visible(b)) b.click();
    return visible(b);
  }
  function prevVideo() {
    const b = document.querySelector(".ytp-prev-button") || document.querySelector("#navigation-button-up button");
    if (visible(b)) b.click();
    else history.back();
    return true;
  }

  async function open(video) {
    let aspect = video.videoHeight / video.videoWidth || 9 / 16;
    const width = saved.size ? saved.size.width : PRESETS.M;
    win = await documentPictureInPicture.requestWindow({ width, height: Math.round(width * aspect) });
    const w = win, doc = w.document;
    // resizeTo() takes OUTER size; convert from the inner (content) size we care about
    const setInner = (iw, ih) => w.resizeTo(iw + (w.outerWidth - w.innerWidth), ih + (w.outerHeight - w.innerHeight));

    const pageTitle = () => document.title.replace(/^\(\d+\)\s*/, "").replace(/ - YouTube$/, "");
    doc.title = pageTitle();
    const style = doc.createElement("style");
    style.textContent = CSS;
    doc.head.appendChild(style);
    if (document.documentElement.hasAttribute("dark")) doc.documentElement.classList.add("dark");
    if (saved.speed) video.playbackRate = saved.speed;

    // --- DOM ---
    const root = el(doc, "div", "root");
    const mirror = el(doc, "video");
    mirror.srcObject = video.captureStream();
    mirror.muted = true; // audio keeps playing from the original video
    mirror.autoplay = true;
    mirror.playsInline = true;

    const top = el(doc, "div", "top");
    const titleBtn = el(doc, "button", "title glass");
    titleBtn.title = "Back to the YouTube tab";
    titleBtn.onclick = () => { try { chrome.runtime.sendMessage({ type: "focus-tab" }); } catch (_) {} };
    const closeBtn = el(doc, "button", "close glass", ICON.close);
    closeBtn.title = "Close (Esc)";
    top.append(titleBtn, closeBtn);

    const toastEl = el(doc, "div", "toast glass");

    const bar = el(doc, "div", "bar");
    const seek = el(doc, "input", "seek");
    seek.type = "range"; seek.min = 0; seek.max = 1000; seek.step = 1; seek.value = 0;
    seek.setAttribute("aria-label", "Seek");

    const ib = (cls, html, title) => {
      const b = el(doc, "button", "ib " + cls, html);
      b.title = title;
      return b;
    };
    const prevBtn = ib("", ICON.prev, "Previous video (P)");
    const backBtn = ib("skip", ICON.back + `<span>${SMALL}</span>`, `Back ${SMALL}s · Shift = ${BIG}s`);
    const playBtn = ib("play", "", "Play");
    const fwdBtn = ib("skip", ICON.fwd + `<span>${SMALL}</span>`, `Forward ${SMALL}s · Shift = ${BIG}s`);
    const nextBtn = ib("", ICON.next, "Next video (N)");
    const center = el(doc, "div", "center"); // YouTube-style buttons over the video
    center.append(prevBtn, backBtn, playBtn, fwdBtn, nextBtn);

    const time = el(doc, "span", "time");
    const muteBtn = ib("", "", "Mute (M)");
    const vol = el(doc, "input", "vol");
    vol.type = "range"; vol.min = 0; vol.max = 100; vol.value = 100;
    vol.setAttribute("aria-label", "Volume");
    const speedBtn = el(doc, "button", "chip");
    speedBtn.title = "Playback speed (click to cycle)";
    const seg = el(doc, "div", "seg");
    const sizeBtns = Object.keys(PRESETS).map((k) => {
      const b = el(doc, "button", "", k);
      b.title = `${k} window (${Object.keys(PRESETS).indexOf(k) + 1})`;
      b.onclick = () => setInner(PRESETS[k], Math.round(PRESETS[k] * aspect));
      seg.appendChild(b);
      return [k, b];
    });
    const extra = el(doc, "div", "extra");
    extra.append(muteBtn, vol, speedBtn, seg);

    const row = el(doc, "div", "row");
    const chapter = el(doc, "span", "chip chapter");
    chapter.hidden = true;
    row.append(time, chapter, extra);
    bar.append(seek, row);
    root.append(mirror, top, center, bar, toastEl);
    doc.body.appendChild(root);

    // --- helpers ---
    let toastT;
    const flash = (msg) => {
      toastEl.textContent = msg;
      toastEl.classList.add("on");
      clearTimeout(toastT);
      toastT = setTimeout(() => toastEl.classList.remove("on"), 1200);
    };
    const seekBy = (d) => {
      const max = isFinite(video.duration) ? video.duration : Infinity;
      video.currentTime = Math.max(0, Math.min(max, video.currentTime + d));
    };
    const togglePlay = () => (video.paused ? video.play() : video.pause());
    const toggleMute = () => { video.muted = !video.muted; };
    const setSpeed = (r) => {
      video.playbackRate = r;
      persist({ speed: r });
    };
    const stepSpeed = (dir) => {
      const i = SPEEDS.findIndex((s) => s >= video.playbackRate - 1e-6);
      const n = Math.max(0, Math.min(SPEEDS.length - 1, (i < 0 ? SPEEDS.length - 1 : i) + dir));
      setSpeed(SPEEDS[n]);
    };
    const goNext = () => { if (!nextVideo()) flash("No next video"); };

    // --- sync UI <-> original video ---
    const sync = () => {
      const live = !isFinite(video.duration);
      root.classList.toggle("paused", video.paused);
      playBtn.innerHTML = video.paused ? ICON.play : ICON.pause;
      playBtn.title = video.paused ? "Play (Space)" : "Pause (Space)";
      seek.disabled = live || !video.duration;
      const pct = live || !video.duration ? 0 : (video.currentTime / video.duration) * 100;
      seek.value = pct * 10;
      seek.style.setProperty("--pct", pct + "%");
      time.innerHTML = live ? '<span class="live">LIVE</span>' : `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
      speedBtn.textContent = `${video.playbackRate}×`;
      const level = video.muted ? 0 : video.volume * 100;
      muteBtn.innerHTML = level === 0 ? ICON.mute : ICON.vol;
      vol.value = level;
      vol.style.setProperty("--pct", level + "%");
      const t = pageTitle();
      titleBtn.textContent = t;
      doc.title = t;
      const ch = document.querySelector(".ytp-chapter-title-content");
      const chText = ch ? ch.textContent.trim() : "";
      chapter.textContent = chText;
      chapter.hidden = !chText;
      if (video.videoWidth) { // a new video may have a different shape
        const a = video.videoHeight / video.videoWidth;
        if (Math.abs(a - aspect) > 0.01) { aspect = a; fit(); }
      }
    };
    const markSize = () => {
      sizeBtns.forEach(([k, b]) => b.classList.toggle("on", Math.abs(w.innerWidth - PRESETS[k]) < 12));
    };

    const evts = ["timeupdate", "play", "pause", "ratechange", "durationchange", "loadedmetadata", "volumechange"];
    evts.forEach((e) => video.addEventListener(e, sync));
    document.addEventListener("yt-navigate-finish", sync);

    // --- controls ---
    playBtn.onclick = togglePlay;
    mirror.onclick = togglePlay;
    backBtn.onclick = (e) => seekBy(-(e.shiftKey ? BIG : SMALL));
    fwdBtn.onclick = (e) => seekBy(e.shiftKey ? BIG : SMALL);
    nextBtn.onclick = goNext;
    prevBtn.onclick = prevVideo;
    muteBtn.onclick = toggleMute;
    vol.oninput = () => { video.muted = false; video.volume = vol.value / 100; };
    seek.oninput = () => {
      if (isFinite(video.duration)) video.currentTime = (seek.value / 1000) * video.duration;
    };
    speedBtn.onclick = () => {
      const i = SPEEDS.indexOf(video.playbackRate);
      setSpeed(SPEEDS[(i + 1) % SPEEDS.length]);
    };
    closeBtn.onclick = () => w.close();

    doc.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const big = e.shiftKey ? BIG : 5;
      switch (e.key) {
        case " ": case "k": e.preventDefault(); togglePlay(); break;
        case "ArrowLeft": seekBy(-big); break;
        case "ArrowRight": seekBy(big); break;
        case "j": seekBy(-SMALL); flash(`−${SMALL}s`); break;
        case "l": seekBy(SMALL); flash(`+${SMALL}s`); break;
        case "J": seekBy(-BIG); flash(`−${BIG}s`); break;
        case "L": seekBy(BIG); flash(`+${BIG}s`); break;
        case "m": toggleMute(); break;
        case "<": stepSpeed(-1); flash(`${video.playbackRate}×`); break;
        case ">": stepSpeed(1); flash(`${video.playbackRate}×`); break;
        case "n": case "N": goNext(); break;
        case "p": case "P": prevVideo(); break;
        case "1": case "2": case "3": {
          const k = Object.keys(PRESETS)[+e.key - 1];
          setInner(PRESETS[k], Math.round(PRESETS[k] * aspect));
          break;
        }
        case "Escape": w.close(); break;
      }
    });

    // --- remember last size ---
    // --- keep the window the same shape as the video ---
    // Resizing from any edge/corner: whichever side you changed most wins and the
    // other side follows the video's aspect ratio.
    let t, last = { w: w.innerWidth, h: w.innerHeight };
    function fit() {
      const W = w.innerWidth, H = w.innerHeight;
      if (Math.abs(W / H - aspect) < 0.02) { last = { w: W, h: H }; return; }
      const byWidth = Math.abs(W - last.w) >= Math.abs(H - last.h);
      const nw = byWidth ? W : Math.round(H * aspect);
      const nh = byWidth ? Math.round(W / aspect) : H;
      try { setInner(nw, nh); } catch (_) {} // Chrome may refuse without a user gesture
    }
    w.addEventListener("resize", () => {
      markSize();
      clearTimeout(t);
      t = setTimeout(() => {
        fit();
        persist({ size: { width: w.innerWidth, height: w.innerHeight } });
      }, 200);
    });
    // If Chrome refused the automatic resize, the next click/key press has a gesture and finishes it.
    doc.addEventListener("pointerdown", fit, true);
    doc.addEventListener("keydown", fit, true);

    // --- cleanup: nothing to move back, the page video never left ---
    w.addEventListener("pagehide", () => {
      evts.forEach((e) => video.removeEventListener(e, sync));
      document.removeEventListener("yt-navigate-finish", sync);
      clearTimeout(t);
      clearTimeout(toastT);
      win = null;
      if (!skipPause) video.pause(); // closing the floating window pauses the video
      skipPause = false;
    });

    sync();
    markSize();
  }

  return {
    supported,
    open,
    next: nextVideo,
    prev: prevVideo,
    isOpen: () => !!win,
    // silent = close without pausing (used when you come back to the tab)
    close: (silent) => { skipPause = !!silent; if (win) win.close(); },
  };
})();
