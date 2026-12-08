# FDUGI

Unofficial desktop shell for the YouTube TV interface. It opens `https://www.youtube.com/tv` with the smart-TV user agent used by [marticliment/Youtube-TV-Client](https://github.com/marticliment/Youtube-TV-Client) (MIT, Copyright (c) 2023 Martí Climent). `navigator.userAgentData` is hidden before YouTube loads, so the page does not also see a desktop Linux client hint.

This project is not affiliated with Google. YouTube names and marks belong to their owners.

## Run from source

```bash
npm ci
npm start
```

`./scripts/youtube-tv.sh` does the same thing. The window opens fullscreen. Arrow keys move through the TV interface, and Enter confirms the focused item. Ctrl+H (or Cmd+H) returns home, Alt+Left goes back, and F11 leaves fullscreen.

An Xbox controller works the same way. Press any button once so the window can see the pad. The D-pad and left stick move the highlight, A selects, B and View go back, Menu returns home, X sends play/pause, and Y highlights Settings. On the playback scrubber, Left and Right still seek; Up and Down step onto the nearest button so the settings gear can be reached. The YouTube TV menu shows the controller name while it is connected.

The window uses a device scale factor of 1. A fractional scale clips the playback menu.

```bash
npm test
./scripts/check-tv-endpoint.sh
```

## Packages

| Platform | Package | Command |
| --- | --- | --- |
| Windows | NSIS installer `.exe` | `npm run dist:win` |
| macOS | `.dmg` for Intel and Apple Silicon | `npm run dist:mac` |
| Linux | Flatpak `.flatpak` | `npm run dist:linux` |

Windows and macOS packages are built on those systems. A macOS disk image cannot be produced on Linux, and the Windows installer needs Windows or Wine. GitHub Actions builds all three when a `v*` tag is pushed and attaches them to that GitHub release (see `.github/workflows/desktop.yml`). The local package commands only write files under `dist/`.

The Linux Flatpak build needs `flatpak`, `flatpak-builder`, and `fuse3`, plus the Flathub remote:

```bash
sudo apt-get install -y flatpak flatpak-builder fuse3
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
npm run dist:linux
flatpak install --user dist/FDUGI-1.2.0-x86_64.flatpak
flatpak run io.github.tenpandabnm.fdugi
```
