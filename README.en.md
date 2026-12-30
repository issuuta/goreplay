<div align="center">

[한국어](README.md) · **English**

<img src="docs/images/icon.png" width="96" alt="GoReplay icon">

# GoReplay

**Watch a presentation live on another PC, then pause and rewind it. Free, for Windows.**

<a href="https://github.com/issuuta/goreplay/releases/latest/download/GoReplay-Setup-v1.4.0.exe"><img src="docs/images/download-button-en.png" width="480" alt="Download for Windows v1.4.0"></a>

**This has not been tested on a real Windows PC yet.** It was built on Linux and checked only in a simulated setup. See [Not checked yet](#not-checked-yet).

<img src="docs/images/main-en.png" width="900" alt="The viewing PC: the presentation on top, the scene list at the bottom left, and the Live, Pause and Play buttons with a dial at the bottom right">

</div>

## What it does

- The talk goes on as usual. Only the viewing PC pauses or rewinds.
- Each time the slide changes, a picture is added to the scene list. Click it, or type its number, to go back to it.
- Videos and animations are recorded too, so you can play them back.
- With two monitors, one holds the controls and the other shows the picture alone.
- No account, ads or payments. The picture stays on your local network.

## What you need

1. **Presenting PC:** Windows 10 or 11 (64-bit), with GoReplay installed.
2. **Viewing PC:** Chrome or Edge. If you install GoReplay there too, it finds the presentation for you.
3. **One network:** both PCs on the same Wi-Fi or LAN.

## Getting started

1. Click **Download for Windows** above and open **GoReplay-Setup-v1.4.0.exe**. If the browser asks about an uncommon file, choose **Keep**. No administrator rights are needed.
2. If the blue "Windows protected your PC" window appears, click **More info**, then **Run anyway**. It appears because the app is not code-signed. Open only files you downloaded from this page.
3. When the firewall asks, allow **Private networks**.
4. On the presenting PC, open GoReplay and click **Present from this PC**. An address and a 6-digit code appear. Start your PowerPoint slide show with **F5**, and GoReplay sends it. For Canva, PDF or web slides, pick the window yourself.
5. On the viewing PC, open the address in the browser and enter the code. After the first time, the PCs reconnect by themselves. You can turn that off in Settings.

## Shortcuts

Hold **Alt** to see them on the buttons.

| Key | What it does |
|---|---|
| End | Back to live |
| Space | Pause and play |
| ← → | Rewind and forward. Tap twice for 2x, three times for 4x, four times for 8x |
| ↑ ↓ | Previous and next scene |
| Number keys | Go to that scene |
| S, B, F | Slow motion, bookmark, full screen |
| O | Output on another monitor |
| C | USB volume knob and media keys |

## Good to know

- **Sound is not sent.** Only the picture is.
- **The connection inside your network is not encrypted.** Don't show confidential material on a shared public Wi-Fi.
- Recordings stay on the presenting PC and are deleted when you close the app, unless you save them.
- The app checks this page once at launch and installs an update only when you click **Update**.
- The app runs in English and Korean. The PDF guide is in Korean only.

## Not checked yet

It was tested on Linux with a simulated slide show, two simulated monitors and simulated key presses. These have **not** been tried for real:

- installing and running on a real Windows PC, including the firewall prompt
- two PCs connected over Wi-Fi or LAN
- output on a real second monitor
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
