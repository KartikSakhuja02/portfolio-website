# Windows wallpaper and sound sources

Wallpaper artwork and Windows sound recordings are copyright Microsoft and the
respective photographers and composers. They are not covered by the portfolio's
code license. This is an independent browser portfolio, not a Microsoft product.

## Wallpapers

The gallery contains 356 wallpaper images from these archived collections.

| Collection | Images |
| --- | ---: |
| Windows 95 / 98 | 39 |
| Windows 2000 / Me | 31 |
| Windows XP | 20 |
| Windows Vista | 36 |
| Windows 7, including regional collections | 139 |
| Windows 8 | 21 |
| Windows 8.1 | 20 |
| Windows 10 | 18 |
| Windows 11 | 32 |

Sources include desktop, lock-screen and keyboard wallpapers, depending on the
release. This collection does not claim to include every OEM, beta or Server
edition wallpaper.

- XP through Windows 11 — [bartekl1/windows-ui-assets](https://github.com/bartekl1/windows-ui-assets).
  Each gallery entry records its original path and source URL in
  `/data/windows-wallpapers.json`.
- Windows 95/98, 2000/Me and 8 — the archive downloads linked from
  [Brajeshwar's Windows wallpaper collection](https://brajeshwar.com/2021/windows-wallpapers/).
- Original Windows 11 images were also verified against the Windows Web
  wallpaper collection on the development computer.

Images are served as WebP copies capped at 1920 × 1200, with separate
320 × 180 gallery previews. Original compositions are preserved. Gallery previews
crop to fit their cards. The desktop uses cover positioning.

## Power sounds

- XP startup and shutdown — the original WAV recordings from the
  [Windows UI assets archive](https://github.com/bartekl1/windows-ui-assets/tree/main/Sounds/Windows%20XP).
- Windows 10 startup — the legacy Vista/7 startup chime also used by Windows 10,
  from this [archived startup recording](https://archive.org/details/windows_7_startup_sound).
  Windows 10 normally disables its startup sound by default.
- Windows 11 startup — the original WAVE resource 5080, read from
  `Windows/SystemResources/imageres.dll.mun` on the development computer.
  The loose `Windows Startup.wav` file in the Media folder is a different legacy
  sound and is not used as the Windows 11 startup chime.
- Windows 10/11 shutdown — their shared archived `Windows Shutdown.wav`.
  This sound is optional in the portfolio and enabled initially because the
  requested experience includes audible shutdown. Modern Windows does not play
  a shutdown sound by default. See
  [Microsoft's shutdown sound explanation](https://learn.microsoft.com/en-us/answers/questions/4306938/windows-shutdown-sound-not-showing-up).

The volume and mute settings apply to these recordings. Audio begins only after
a visitor interacts with the page. The previous synthesized power sounds remain
as a fallback if an audio asset cannot be fetched or decoded.
