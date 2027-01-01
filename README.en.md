<div align="center">

[한국어](README.md) · **English**

<img src="docs/images/icon.png" width="96" alt="GoReplay icon">

# GoReplay

**Record a presentation as it runs, then pause and rewind it for the room. Free, for Windows.**

Works on one PC, or on two.

<a href="https://github.com/issuuta/goreplay/releases/latest/download/GoReplay-Setup-v1.6.0.exe"><img src="docs/images/download-button-en.png" width="480" alt="Download for Windows v1.6.0"></a>

**This version has not been tested on a real Windows PC yet.** The test build before it (1.5.0) was tried on a real PC; this one was checked only in a simulated setup. See [Not checked yet](#not-checked-yet).

<img src="docs/images/main-en.png" width="900" alt="Watching a replay: the REPLAY 0.5x mark at the top right, the scene list at the bottom left, and the Live, Pause and Play buttons with a dial at the bottom right">

</div>

## What it does

- **On one PC,** press F8 during the talk to bring up the replay over your slides, and again to go back.
- **On two PCs,** the talk goes on as usual. Only the viewing PC pauses or rewinds.
- Each time the slide changes, a picture is added to the scene list. Click it, or type its number, and that scene plays in a loop.
- **Each loop is slower:** 1x, 0.5x, 0.25x, then 0.125x. A REPLAY mark shows at the top right while you replay.
- Videos and animations are recorded too, so you can play them back.
- With two monitors or a projector, one holds the controls and the other shows the picture alone.
- No account, ads or payments. The picture never leaves your PC or your local network.

## What you need

1. **Presenting PC:** Windows 10 or 11 (64-bit), with GoReplay installed. That is all you need for one-PC use.

For two PCs, you also need:

2. **Viewing PC:** Chrome or Edge. If you install GoReplay there too, it finds the presentation for you.
3. **One network:** both PCs on the same Wi-Fi or LAN.

## Getting started

1. Click **Download for Windows** above and open **GoReplay-Setup-v1.6.0.exe**. If the browser asks about an uncommon file, choose **Keep**. No administrator rights are needed.
2. If the blue "Windows protected your PC" window appears, click **More info**, then **Run anyway**. It appears because the app is not code-signed. Open only files you downloaded from this page.

### On one PC

1. Open your slides first, then open GoReplay and click **Use this PC on its own**.
2. The first screen shows your open windows and screens. **Click the one with your slides, and recording starts.** A PowerPoint slide show is picked automatically when you start it with **F5**.
3. During the talk, press **F8**. The replay appears over your slides, paused at that moment. Type a **scene number** to loop that scene, or rewind with **← →**.
4. Press **F8** again to go back to the talk. Esc and End work too.

<img src="docs/images/choose-en.png" width="820" alt="The first screen, where you pick the window or screen to record">

With a projector or second monitor set to **Extend**, you control the replay on the laptop and the projector shows only the picture. Pick the monitor on the first screen. You can turn off the REPLAY mark on the projector in Settings.

<img src="docs/images/one-pc-en.png" width="820" alt="The laptop holds the scene list and buttons; the projector shows only the replay">

Any video in the slides underneath keeps playing, with its sound, while you replay. If another program uses F8, choose F7, F9 or Ctrl+Alt+R in Settings.

### On two PCs

1. When the firewall asks, allow **Private networks**.
2. On the presenting PC, open GoReplay and click **Present from this PC**. An address and a 6-digit code appear. Click the window to send. A PowerPoint slide show is sent automatically when you start it with **F5**.
3. On the viewing PC, open the address in the browser and enter the code. After the first time, the PCs reconnect by themselves. You can turn that off in Settings.

## Shortcuts

Hold **Alt** to see them on the buttons.

| Key | What it does |
|---|---|
| F8 | One-PC use: bring up the replay, and go back to the talk |
| End | Back to live |
| Space | Pause, then loop that scene |
| ← → | Rewind and forward. Tap twice for 2x, three times for 4x, four times for 8x |
| ↑ ↓ | Loop the previous or next scene |
| Number keys | Loop that scene |
| S | Hold one speed: one step slower each time. At 0.125x, press again to go back to automatic |
| B, F | Bookmark, full screen |
| W | Choose the window or screen again |
| O | Two-PC use: output on another monitor |
| C | USB volume knob and media keys |

## Good to know

- **Sound is not recorded.** Only the picture is.
- **With two PCs, the connection inside your network is not encrypted.** Don't show confidential material on a shared public Wi-Fi.
- Recordings stay on the presenting PC and are deleted when you close the app, unless you save them.
- The app checks this page once at launch and installs an update only when you click **Update**.
- The app runs in English and Korean. The PDF guide is in Korean only.

## Not checked yet

It was tested on Linux with a simulated slide show, two simulated monitors and simulated key presses. These have **not** been tried for real:

- installing and running this version on a real Windows PC, including the firewall prompt (the test build before it, 1.5.0, was tried on one)
- bringing up the replay over PowerPoint with F8 and going back
- two PCs connected over Wi-Fi or LAN
- output on a real projector or second monitor
- real PowerPoint and Canva presentations
- a real volume-knob controller, such as a media keyboard for QLab
- installing over an older version, and updating from inside the app

Please try it at a rehearsal before an event, and tell us how it went in **Issues**.

## For developers

GoReplay is an Electron app. Install Node.js 22 and NSIS (`makensis`), run `npm ci` in both `app` and `tool`, then `node tool/pack.mjs out`. It builds the Windows installer on Linux. Third-party licenses are in [`THIRD-PARTY-NOTICES.txt`](THIRD-PARTY-NOTICES.txt).

Made with Claude.

## License

[MIT](LICENSE) © 2026 issuuta.

Not related to the GoReplay traffic-testing tool at [goreplay.org](https://goreplay.org). Not affiliated with or endorsed by Microsoft, Canva, Figure 53 or any other company named here. Names are trademarks of their owners.
