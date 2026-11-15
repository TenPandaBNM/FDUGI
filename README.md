# FDUGI

Linux shell for the YouTube TV interface. It opens `https://www.youtube.com/tv` in Chrome with the smart-TV user agent used by [marticliment/Youtube-TV-Client](https://github.com/marticliment/Youtube-TV-Client) (MIT, Copyright (c) 2023 Martí Climent).

This project is unofficial and is not affiliated with Google. YouTube names and marks belong to their owners.

## Run

```bash
./scripts/youtube-tv.sh
```

The window opens fullscreen. Arrow keys move through the TV interface, and Enter confirms the focused item.

## Check

```bash
./scripts/check-tv-endpoint.sh
```

The check requests `https://www.youtube.com/tv` with the same user agent and expects HTTP 200 plus the YouTube page bootstrap.
