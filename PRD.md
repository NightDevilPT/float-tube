# PRD: YouTube Floating PiP Extension

Nov 26, 2026 · @NightDevilPT · Status: v1 and v1.1 built, needs manual testing in Chrome

## Overview

A small Chrome extension that pops a YouTube video into a floating, always-on-top, resizable window, so you can keep watching while using VS Code, a file manager, or any other app.

**Problem:** The video stops being visible as soon as you switch tabs or apps. Chrome's built-in Picture-in-Picture (PiP) is hidden behind a double right-click and has no one-click button, hotkey or saved settings.

**Goal:** One click, one hotkey, or just switching tabs opens a floating player that stays on top of everything and can be resized.

**Guiding principle:** Use Chrome's built-in PiP features and write as little code as possible. No frameworks, no build step, no backend, no accounts.

## Scope (as built)

| Version | Delivered | Why |
| --- | --- | --- |
| v1 | PiP button in the player, Alt+P, toolbar icon, auto-open on tab switch, native PiP by default | Native PiP is always on top, frameless and keeps the video's shape with zero custom UI |
| v1.1 | Optional custom window (Document PiP, opened with Shift+click) with YouTube-style controls, S / M / L sizes, saved size | Gives extra controls and a branded mini-player |

**Out of scope:**

- Sites other than YouTube (including YouTube Music)
- Firefox or Safari versions
- Custom playlists, queue or search UI
- Accounts, sync, analytics, ads or a backend
- Downloading or modifying the video

## Features

**Triggers**
- Player-button, toolbar icon and **Alt+P** toggle PiP for the main video
- **Auto-open** when the tab is hidden (media-session `enterpictureinpicture`); returning to the tab closes it and the video keeps playing
- Button re-appears after YouTube's in-page navigation
- Toast message if the video is missing or PiP is blocked

**Native PiP (default)**
- Frameless Chrome window, always matches the video's width and height, resizable from any edge or corner
- Chrome shows play/pause, next, previous and skip 10s (wired to media-session actions)
- Closing it with its X pauses the video; "back to tab" keeps it playing

**Custom window (Shift+click)**
- Previous / next video, back / forward 10s (Shift = 30s), play/pause, shown over the video
- Seek bar with red progress, time, chapter name, LIVE badge
- Mute, volume, speed (remembered), S / M / L sizes, close, title click returns to the tab
- Controls only appear on mouse hover; otherwise just the video
- Window follows the video aspect ratio when resized; last size remembered
- Keyboard shortcuts: Space/K, arrows, J/L, Shift+J/L, M, < >, N, P, 1/2/3, Esc
- Colors: shadcn neutral tokens, light and dark (follows YouTube's theme)
- Closing it pauses the video; returning to the tab (auto-opened) keeps it playing

## Requirements and status

| ID | Requirement | Status |
| --- | --- | --- |
| F1 | PiP button in the YouTube player controls | Built |
| F2 | Button, toolbar icon and Alt+P toggle PiP | Built |
| F3 | Button re-appears after in-page navigation | Built |
| F4 | Clear message if video missing or PiP blocked | Built |
| F5 | Custom window with play/pause, seek, speed, close | Built |
| F6 | Size presets S / M / L and saved size (`chrome.storage.local`) | Built |
| F7 | Video returns to the page when the window closes (mirror, nothing moves) | Built |
| F8 | Auto-open on tab switch, auto-close on return | Built, depends on Chrome |
| F9 | Next / previous / skip 10s and 30s | Built |
| F10 | Pause when the floating window is closed | Built |

**Non-functional:** no network calls, permissions limited to `youtube.com`, `storage` and `activeTab`. The code grew past the original 300-line target because of the custom window (`pip-window.js`), which is kept in its own file.

## Support

| Item | Support |
| --- | --- |
| Browser | Chrome and Edge 116+ (Document PiP); native PiP on older versions |
| Site | `youtube.com` only |
| Pages | Watch pages, live streams, Shorts (Shorts: hotkey and toolbar only) |
| OS | Anywhere Chrome runs; developed on Windows |

## Technical approach and limitations

Manifest V3 content script plus a tiny background service worker.

| Piece | API | Used for |
| --- | --- | --- |
| Native PiP | `video.requestPictureInPicture()` | Default always-on-top window |
| Custom PiP | `documentPictureInPicture.requestWindow()` | Optional window with our controls |
| Mirror | `video.captureStream()` | Custom window shows a muted copy; the page video keeps playing |
| Hotkey | `chrome.commands` (+ page keydown) | Alt+P |
| Toolbar click | `chrome.action.onClicked` | Toggle PiP |
| Auto-open and media keys | `navigator.mediaSession` actions | `enterpictureinpicture`, next, previous, seek |
| Saved values | `chrome.storage.local` | Window size and speed |
| Button after navigation | `MutationObserver`, `yt-navigate-finish` | Re-add the button |

**Known limitations**

- PiP starts from a click or key, except auto-open, which needs a recent Chrome (about 134+) and may need "Automatic picture-in-picture" allowed for youtube.com. Switching apps (not tabs) may not trigger it.
- One PiP window at a time; Chrome enforces minimum and maximum sizes.
- The YouTube tab must stay open.
- The custom window sits inside Chrome's own title bar ("youtube.com", back-to-tab, close); it cannot be hidden or made transparent. Chrome has no aspect-ratio lock for it, and script resizing may need a click or key press, so the window re-fits to the video shape on the next gesture.
- Chrome's "Live Caption" button in the native window is Chrome's own; disable it at `chrome://settings/accessibility`.
- Native PiP controls are Chrome's, so speed, volume and size presets exist only in the custom window.
- Document PiP works on Chrome and Edge only.
- Closing native PiP pauses based on a tab-focus check that has not been verified on all setups.

## Folder structure

```text
youtube-pip/
├── manifest.json     # MV3 config: permissions, hotkey, content scripts
├── background.js     # toolbar click + hotkey -> tab; "back to tab"
├── content.js        # finds the video, button, native PiP, auto-open, media keys
├── pip-window.js     # custom floating window (UI, controls, sizing)
├── content.css       # player button and toast
├── icons/            # 16, 48 and 128 px PNG icons
└── README.md         # how to load, use and test it
```

Rules: plain JavaScript only, no build step, no options page or popup, only `chrome.storage.local` for state (size and speed).

## Acceptance criteria

**Native PiP**
- [ ] Button, toolbar icon and Alt+P open the floating video
- [ ] Window stays above VS Code and the file manager; audio keeps playing
- [ ] Resizing from any edge keeps the video's shape
- [ ] Closing with X pauses; back-to-tab keeps playing
- [ ] Button is present after clicking another video
- [ ] Switching tabs opens it; returning closes it
- [ ] No console errors on youtube.com and no requests to other domains

**Custom window**
- [ ] Skip 10s / 30s, previous / next, play/pause, seek, speed, volume work
- [ ] S / M / L resize the window; last size is restored
- [ ] Controls show only on hover
- [ ] Window re-fits to the video shape after a resize

## Open questions

- Do we need a toggle to choose native or custom as the default (today: native, Shift+click for custom)?
- Chapter markers on the seek bar, loop toggle, opacity slider: wanted later?
- Should YouTube Music or other sites be supported later?