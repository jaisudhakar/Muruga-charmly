# Vel Buddy

A desktop buddy for **Windows** and **Ubuntu**. Muruga flies in on the peacock to remind you to
drink water, stretch and rest your eyes. He steps down and waits, gives his blessing when you say
yes, and flies home.

## Install

**Windows 10/11** – run `VelBuddy-1.0.0-portable.exe` (no install needed) or the installer
`VelBuddy-1.0.0-win-x64.exe` that the GitHub build produces.
The files are not code-signed, so SmartScreen may warn: choose *More info → Run anyway*.

**Ubuntu** – install the `.deb`:

```bash
sudo apt install ./VelBuddy-1.0.0-linux-amd64.deb
```

or run the AppImage (Ubuntu 22.04+ needs `libfuse2`; on 24.04 the package is `libfuse2t64`):

```bash
chmod +x VelBuddy-1.0.0-linux-x86_64.AppImage && ./VelBuddy-1.0.0-linux-x86_64.AppImage
```

## Use

- He visits once on first launch, then on schedule: eyes every 20 min, water every 45, stretch every 60.
- **Yes** resets that reminder. **No**, or no answer for a minute, brings him back in 5 minutes.
- Tray icon: remind me now, pause for an hour, settings, quit. `Ctrl+Alt+D` pauses or resumes.
- Settings: intervals, working hours, start at login.
- After 5 minutes away from the computer the timers start again.
- On Ubuntu the app runs through XWayland so it can sit in the corner and stay on top.

## Build

```bash
npm install
npm test
npm start            # or: npm run demo
npm run dist:linux   # AppImage + deb
npm run dist:win     # on Windows: installer + portable exe; on Linux: portable exe + zip
npm run preview      # preview.html: the animation in a browser
```

The **Build installers** GitHub Action builds both on real Windows and Ubuntu machines
(run it by hand, or push a `v*` tag).

## Credits

The pictures in `src/renderer/img` were AI-generated for this project. The idea of a desk buddy
is inspired by Charmly; this is a separate app and uses none of its code, art or packs.
