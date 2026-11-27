# YouTube Floating PiP

Float any YouTube video in an always-on-top, resizable window and keep watching while you work in VS Code, a file manager, a browser tab or any other app.

One click or **Alt+P** opens it. Switch to another tab or app and it opens by itself. No frameworks, no build step, no backend, no accounts, no tracking.

> Chrome and Edge (version 116 or newer). YouTube only for now.

## Features

- **One-click floating player**: a PiP button in the YouTube player controls, the toolbar icon, or the **Alt+P** hotkey.
- **Auto-open when you leave**: switch to another tab (or, where Chrome allows it, another app) and the video floats. Come back and the video returns to the page.
- **Native PiP by default**: a frameless Chrome window that always matches the video's shape and can be resized from any edge or corner.
- **Next / previous / skip 10s** inside Chrome's PiP window, wired to YouTube.
- **Pauses when you close it**: closing the floating window with its X pauses the video; returning to the tab keeps it playing.
- **Optional custom mini-player** (Shift+click the button) with its own YouTube-style controls, see below.
- Works on watch pages, live streams and Shorts, and the button comes back after YouTube navigates between videos.
- A short on-screen message explains when there is no video or when Chrome blocks PiP.

### Custom mini-player

Shift+click the PiP button for a window with:

- Previous / next, back / forward **10s** (hold Shift for **30s**), play / pause over the video
- A red progress bar, time, current chapter name and a LIVE badge
- Mute and volume, playback speed (remembered), **S / M / L** window sizes
- Controls that appear only while the mouse is over the window
- A window that follows the video's aspect ratio, and remembers its last size
- Light and dark colors that follow YouTube's theme

| Key | Action |
| --- | --- |
| `Space` / `K` | Play / pause |
| `←` `→` | Seek 5s (hold Shift for 30s) |
| `J` / `L` | Back / forward 10s |
| `Shift+J` / `Shift+L` | Back / forward 30s |
| `M` | Mute |
| `<` `>` | Slower / faster |
| `N` / `P` | Next / previous video |
| `1` `2` `3` | Small / medium / large window |
| `Esc` | Close |

## Install

The extension isn't on the Chrome Web Store yet. Load it directly:

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Reload any open YouTube tabs.

To change the hotkey, open `chrome://extensions/shortcuts`.

## Usage

| Do this | To get this |
| --- | --- |
| Click the PiP button in the player, click the toolbar icon, or press **Alt+P** | Float the video |
| Do it again | Close the floating video |
| Switch to another tab or app while a video plays | Auto-open the floating video |
| Shift+click the PiP button | Open the custom mini-player instead |

## How it works

- A **content script** finds the video on the page, adds the button, and calls the browser's own PiP API: `video.requestPictureInPicture()` for native PiP.
- The **custom mini-player** uses Chrome's Document Picture-in-Picture API. It shows a muted copy of the video (`captureStream()`) and drives the real video from its controls, so the YouTube page is never changed.
- **Auto-open** uses the browser's media-session `enterpictureinpicture` action, the only way to open PiP without a click. Next, previous and skip use the same media-session actions.
- A small **background service worker** turns the toolbar click and Alt+P into a message to the tab.
- The window size and playback speed are saved with `chrome.storage.local`. Nothing else is stored.

## Privacy and permissions

| Permission | Why |
| --- | --- |
| `https://www.youtube.com/*` | Run on YouTube pages |
| `activeTab` | Toolbar click and hotkey |
| `storage` | Remember window size and playback speed |

The extension makes **no network requests**, collects no data and has no analytics.

## Known limitations

- PiP can only start from a click or key press, except auto-open, which needs a recent Chrome (about version 134 or newer). Chrome may ask you to allow "Automatic picture-in-picture" for youtube.com, and switching apps (not tabs) may not trigger it.
- Only one PiP window can be open at a time, and the YouTube tab must stay open.
- The floating video is its own operating-system window, so Windows lists it separately as "Picture in picture" in Alt+Tab and Task View.
- The custom mini-player sits inside Chrome's own title bar, and Chrome's "Live Caption" button (if you have Live Caption on) belongs to Chrome. Neither can be removed by an extension.
- Chrome's native PiP window has Chrome's own controls only. Speed, volume and size buttons exist only in the custom mini-player.
- Playback can drop a few frames when the video moves in or out of PiP, and YouTube may briefly change quality when you return to the tab. This comes from Chrome and YouTube, not the extension.

## Troubleshooting

- **The button isn't in the player**: reload the YouTube tab after installing or updating the extension.
- **YouTube says "Playing in picture-in-picture" but nothing is floating**: press F5 on the tab. The extension shows a message if it detects this.
- **Auto-open doesn't happen**: allow "Automatic picture-in-picture" for youtube.com in the site settings, and make sure the video is playing before you switch.
- **Stutter or low frame rate**: turn off Energy Saver and turn on hardware acceleration in Chrome's settings. The custom mini-player is heavier than native PiP.

## Project structure

```text
manifest.json    Manifest V3 configuration, hotkey, permissions
background.js    Toolbar click and Alt+P -> tells the tab to toggle PiP
content.js       Finds the video, adds the button, native PiP, auto-open, media keys
pip-window.js    Custom mini-player window
content.css      Player button and message styling
icons/           16, 48 and 128 px icons
PRD.md           Product requirements and scope
```

Plain JavaScript only. There is nothing to install and nothing to build.

## Roadmap

- Support for other video sites. This needs the code split into a site-independent engine plus a small adapter per site (for next / previous), and sites with DRM such as Netflix could only use native PiP.
- Chrome Web Store release.

## Contributing

Issues and pull requests are welcome. Please test on a watch page, a Short and a live stream, and include your Chrome or Edge version when reporting a bug.