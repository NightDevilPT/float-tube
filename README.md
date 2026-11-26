# YouTube Floating PiP

A small Chrome extension that floats a YouTube video in an always-on-top, resizable window, so you can keep watching while you work in VS Code, a file manager or any other app. No frameworks, no build step, no backend, no accounts.

## Features

**Open the floating player (any of these)**
- A PiP button added to the YouTube player controls
- The toolbar icon
- The **Alt+P** hotkey (change it at `chrome://extensions/shortcuts`)
- **Automatically** when you switch to another tab (and, where Chrome allows it, another app). Coming back to the tab puts the video back on the page and keeps it playing.

**Two window modes**
| Mode | How | What you get |
| --- | --- | --- |
| **Native PiP** (default) | Click / Alt+P / toolbar | Frameless Chrome window, always the same shape as the video, resizable from any edge or corner. Chrome shows play/pause, next, previous and skip 10s. |
| **Custom window** | **Shift+click** the player button | Our own controls (below), with a Chrome title bar around it. |

**Custom window controls**
- Previous / next video, back / forward **10s** (Shift+click = **30s**), play/pause over the video, YouTube-style
- Seek bar with a red progress line, current time, chapter name and LIVE badge
- Mute and volume, playback speed (remembered), **S / M / L** sizes
- Controls appear only while the mouse is over the window; otherwise you see just the video
- Window follows the video's aspect ratio when you resize; last size is remembered
- Click the title to jump back to the YouTube tab
- Theme tokens follow the shadcn neutral palette and YouTube's light / dark mode
- Shortcuts: `Space`/`K` play, `←` `→` 5s (Shift = 30s), `J` `L` 10s, `Shift+J` `Shift+L` 30s, `M` mute, `<` `>` speed, `N` next, `P` previous, `1` `2` `3` sizes, `Esc` close

**Behavior**
- Closing the floating window pauses the video. Returning to the tab keeps it playing.
- The button re-appears after YouTube's in-page navigation.
- A small toast explains it when there is no video or Chrome blocks PiP.
- Next uses YouTube's own next button; previous uses the playlist's previous button, or browser Back.

## Supported

| Item | Support |
| --- | --- |
| Browser | Chrome and Edge 116+ (Document PiP). Native PiP works on older versions. |
| Site | `youtube.com` only |
| Pages | Watch pages, live streams and Shorts (Shorts: hotkey and toolbar icon; there is no player button) |
| Not supported | Firefox, Safari, other video sites, YouTube Music |

## Install
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. Reload any open YouTube tabs.

## Good to know (Chrome limits)
- PiP can only start from a click or key press, except the automatic open, which needs a recent Chrome (about 134+) and may ask you to allow "Automatic picture-in-picture" for youtube.com. Whether it fires when you switch apps (not tabs) is up to Chrome.
- One PiP window at a time. Chrome sets minimum and maximum window sizes.
- The YouTube tab must stay open.
- The custom window's title bar (with "youtube.com") is Chrome's and cannot be hidden. Chrome's "Live Caption" button in the native window is also Chrome's; turn it off at `chrome://settings/accessibility`.
- Chrome may refuse a script resize without a gesture, so the custom window re-fits to the video shape on your next click or key press.

## Permissions
`storage` (saves window size and speed), `activeTab`, and `https://www.youtube.com/*`. No network requests are made by the extension.

## Files
```text
manifest.json    MV3 config, hotkey, content scripts
background.js    toolbar click + hotkey -> tab, "back to tab"
content.js       finds the video, button, native PiP, auto-open, media keys
pip-window.js    custom floating window (UI, controls, sizing)
content.css      player button + toast
icons/           16, 48, 128 px PNG
```

## Manual test checklist
- [ ] Button, toolbar icon and Alt+P open the floating video
- [ ] Window stays above other apps; resize from every edge keeps the video shape
- [ ] Closing the window pauses; switching tabs opens it and returning closes it
- [ ] Button is still there after clicking another video
- [ ] Shift+click custom window: skip, next/previous, speed, sizes, hover-only controls
- [ ] Watch page, Shorts, fullscreen, ad and live stream
