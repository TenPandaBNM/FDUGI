# FDUGI

Unofficial desktop shell for the YouTube TV interface. It opens `https://www.youtube.com/tv` with the smart-TV user agent used by [marticliment/Youtube-TV-Client](https://github.com/marticliment/Youtube-TV-Client) (MIT, Copyright (c) 2023 Martí Climent).

This project is not affiliated with Google. YouTube names and marks belong to their owners.

## Run from source

```bash
npm ci
npm start
```

`./scripts/youtube-tv.sh` does the same thing. The window opens fullscreen. Arrow keys move through the TV interface, and Enter confirms the focused item. Ctrl+H (or Cmd+H) returns home, Alt+Left goes back, and F11 leaves fullscreen.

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

Windows and macOS packages are built on those systems. A macOS disk image cannot be produced on Linux, and the Windows installer needs Windows or Wine. GitHub Actions builds all three when a `v*` tag is pushed (see `.github/workflows/desktop.yml`).

The Linux Flatpak build needs `flatpak`, `flatpak-builder`, and `fuse3`, plus the Flathub remote:

```bash
sudo apt-get install -y flatpak flatpak-builder fuse3
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
npm run dist:linux
flatpak install --user dist/FDUGI-1.0.0-x86_64.flatpak
flatpak run io.github.tenpandabnm.fdugi
```
