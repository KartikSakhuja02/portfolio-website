# Kartik XP

Kartik Sakhuja's portfolio, adapted from [Kayzee XP by Kshitiz Mittal](https://github.com/lefotugrapher/kayzee-xp).

The entrance is a cozy workspace restyled from Kartik's own laptop photo, with a live portfolio on the laptop screen, a smooth zoom, an interactive lamp and desk objects. The grass desktop, XP-style windows and games are preserved. The portfolio content is based on Kartik's supplied resume, with an initials avatar, four project pages, experience, education, AWS certifications, achievements, GitHub, LinkedIn and email links.

## Run locally

Requires Node.js 24.

```powershell
cd site
npm ci
npm run dev
```

- Personal room entrance (default): http://127.0.0.1:7500/
- Personal room directly: http://127.0.0.1:7500/studio
- Desktop directly: http://127.0.0.1:7500/?desktop=1
- Original rendered room: http://127.0.0.1:7500/room?classic=1
- Resume: http://127.0.0.1:7500/?open=resume
- Projects: http://127.0.0.1:7500/?open=projects
- Admin: http://127.0.0.1:7500/admin

The local admin password defaults to `kartik-dev`. Set `ADMIN_PASSWORD` and `SESSION_SECRET` in `site/.env.local` to override it. Local edits are saved on disk.

The laptop always shows the original 3D desktop. On software-rendered WebGL, the completed background frame stays on screen while the windows, taskbar and controls remain responsive; it is repainted for a time-of-day change or resize. Accelerated browsers retain the ambient background animation. The hidden desktop pauses rendering while visitors are in the room.

## Deploy on AWS

See [AWS-DEPLOY.md](AWS-DEPLOY.md) for the initial EC2, GoDaddy DNS and HTTPS setup, and [GITHUB-DEPLOY.md](GITHUB-DEPLOY.md) for automatic updates from this repository. The production entry point is `npm start` from `site/`. It requires a strong `ADMIN_PASSWORD`, a persistent `SESSION_SECRET`, and `SITE_DATA_DIR` pointing outside the public site directory. The local development password is rejected in production.

## Explore the room

Hover over an object, use Tab to reach it, or open **Explore the room**. The object menu also reaches objects that fall outside a phone's cropped view. Ten objects contribute to the discovery counter. The Pi, notebook, coffee and bookshelf approaches keep the original room artwork throughout. A perspective camera moves across a shallow depth surface textured with that photograph, then a panel appears without replacing or resizing the scene. Drag gently or use arrow keys for a small viewpoint shift. Closing the panel moves back to the room. Escape cancels the approach. Reduced-motion preferences skip the camera travel. Browsers without WebGL or access to the Three.js CDN can still open the object panels.

| Object | Interaction |
| --- | --- |
| Laptop | Zoom into the live portfolio; Back to room returns to the scene. |
| Laptop power button | Press the physical power button near the keyboard's upper-right corner to turn the screen off, stop laptop audio and play an XP-style shutdown chime. Press it again for a short boot, fresh desktop and startup chime. These synthesized chimes use the laptop's saved volume/mute settings and play from the parent room so shutdown is not cut off when the iframe closes. Initial page prewarming is silent. A Power off control is also available while inside the desktop. Back to room keeps background music playing; Power off disposes the player. |
| Ring lamp | Tap the base or head to cycle White → Warm white → Extra warm white → Off. Hold longer than 450 ms to ramp brightness between 12% and 100%, reversing at each end. Release to keep the chosen level. Keyboard: hold Space/Enter, use arrow keys for 5% steps, Home for minimum and End for maximum. Colour and brightness are remembered on this browser. |
| Raspberry Pi | Personal introduction and a clickable, colour-coded 40-pin GPIO reference. Physical numbers and BCM GPIO names are shown separately, with a link to the official Raspberry Pi documentation. |
| Spiral notebook | Editable rough book. Text autosaves locally for the current visitor and can be downloaded as a text file. It is private to that browser, not a shared guestbook. Clear page requires a second click. |
| Coffee cup | Rising steam and a 30-second breathing break with pause/resume; a shortcut opens the soothing music player. Closing the panel stops the timer. |
| Bookshelf | Education and AWS certifications from the resume. |
| Plant | A small watering response and a little encouragement. |
| Window | Switch dusk to late night and back. |
| Fairy lights | Toggle the warm fairy-light glow. |
| Idea constellation | A glowing star in the window opens five connected interests. Select stars to reveal the stories behind the projects; their paths light up as you explore. Also available in Explore the room. |

Notebook and lighting storage failures are handled without breaking the room. Reduced-motion preferences disable the decorative steam, pulses and breathing animation. Soundtrack playback remains visitor-initiated.

## Content

- `site/data/site.json`: profile, contact links, project list and soundtrack selection.
- `site/studio/`: the personal room image, responsive screen overlay, zoom and hotspots. The image and laptop screen use the same coordinate system so they stay aligned when resizing. This is a photo-based scene with a live iframe, rather than a Blender mesh. `art-direction.md` records the image-generation prompt.
- `site/studio/desk-3d.js`: photo-projected depth surface and restrained camera paths for the object close-ups. The photographic materials, lighting and object positions are preserved. This is a shallow reconstruction from one image, with limited viewpoint movement; it cannot show the hidden sides or tops of objects. No separate low-detail desk is substituted. It loads only when an object is opened.
- `site/studio/hiring.js`: Hiring? Find my fit. Four curated role views reference the canonical résumé data and real project pages. Recruiters can select evidence and copy an interview brief. No messages are sent automatically.
- `site/studio/lamp.js`: lamp tap, pointer/keyboard hold, brightness limits and persistence. `objects.js` manages discovery and object panels; `panels.js` contains the scratchpad, coffee break, bookshelf and Pi explorer; `pi-pins.js` holds the referenced pin mapping.
- `site/lib/resume-data.js`: detailed resume, skills, certifications and About Me highlights.
- `site/data/Kartik_Sakhuja_Resume.pdf`: the supplied original resume, served by every download link.
- `site/projects/`: four bundled project pages, including the live links supplied in the resume. No repository URLs were invented for projects without one.
- `site/data/playlist-snapshot.json`: metadata fallback for Kartik's selected Spotify playlist (`2mzlU8dfi5qqdWahPvbQyE`). The player is called Soothing Music. Its record animation follows Spotify playback updates, pauses during buffering, and respects reduced motion. Playback starts on visitor interaction.
- The playlist's official preview clips play through native audio, so the laptop slider controls the actual song volume without Spotify sign-in. The disc follows audio playback events. The player clearly labels these as previews; it does not turn previews into full tracks.
- Music window close retains the existing player; reopening restores it without restarting playback. Back to room keeps the desktop iframe alive. The room has play/pause, mute and reopen controls. Reloading or leaving the site ends that browser session.
- The laptop volume slider controls UI sounds, pinball sound, direct media, native song previews and a connected Spotify SDK player. Spotify's iframe is only a fallback when preview clips are unavailable; that fallback has pause/mute support but no song-volume setter. Third-party video embeds keep their own volume controls.
- An optional Premium connection provides full tracks and real song-volume control through Spotify's Web Playback SDK. See [SPOTIFY-SETUP.md](site/SPOTIFY-SETUP.md) for the public Client ID, exact redirect URI and authorization setup. No Client Secret is required, and listener tokens are kept in memory. The connection button stays hidden until configured.

Project years are left blank because they were not specified in the resume. Both the room résumé viewer and XP résumé app display the supplied PDF directly; open, save and print use that same document. The copied PDF has been checked against the source file byte for byte. Local `/admin` uses `kartik-dev` when `ADMIN_PASSWORD` is not configured.

## Hosting

The laptop includes a GitHub shortcut for KartikSakhuja02. Its window loads public
repository data from GitHub and links to the original profile and repositories.
If GitHub is unavailable or rate limits the request, the original profile link
remains available.

Windows Update is a portfolio theme chooser for XP, Windows 10 and Windows 11.
It changes the desktop wallpaper, shortcuts, taskbar, Start menu and window
styling without reloading app instances. The choice is saved in the visitor's
browser under `kartik.desktop.version`. These are simulated desktop themes,
not operating system installations. XP remains the initial choice.

The modern themes include their own Start menus, app search, smooth vector icons,
taskbar buttons, volume controls and window transitions. Windows 10 uses an
alphabetical app list and tile groups. Windows 11 uses pinned apps, an All apps
view, recommended portfolio files and centered taskbar controls. The layout
references are Microsoft's [Start menu guide](https://support.microsoft.com/en-us/windows/experience/personalization/customize-the-windows-start-menu)
and [Windows 11 Start layout documentation](https://learn.microsoft.com/en-us/windows-hardware/customize/desktop/customize-the-windows-11-start-menu).
The vector icons are recreations for this portfolio. The wallpaper gallery uses
original Windows imagery with optimized copies for the web.
Power commands in the embedded laptop use its existing shutdown and startup flow.

Open **Background & sounds** from Start, from Windows Update, or by right clicking
the desktop. Visitors can browse 356 wallpapers spanning Windows 95/98 through
11, filter by release, search, and select a background independently of their
desktop theme. Each theme remembers its own wallpaper. Custom images are resized
and stored only in that visitor's browser. XP can return to its original animated
world using the button in Personalization.

Power sounds now use original audio recordings for XP, Windows 10's legacy
startup chime and the Windows 11 startup resource. Windows 10 and 11 share an
archived shutdown file, enabled initially in this portfolio and configurable in
Personalization. The website's mute and volume controls still apply.
See [Windows media credits](site/media/windows/CREDITS.md) for sources, collection
scope and the distinction between archived shutdown audio and modern Windows'
silent default shutdown.

Use `site` as the Vercel project root. The desktop, room, local project pages and API functions are served together. No build command is required. Run locally with Node rather than opening HTML files directly.

For production admin and guestbook storage, configure `ADMIN_PASSWORD`, `SESSION_SECRET` and `BLOB_READ_WRITE_TOKEN`. To send contact messages directly, also configure `RESEND_API_KEY`, `CONTACT_TO` and `CONTACT_FROM`; otherwise the form opens a prefilled message in the visitor's email app. Optional Spotify API credentials: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`.

The live EC2 site uses a GitHub pull timer for code updates. Production passwords and editable data remain on the instance outside the Git checkout.

## Credits

Personal room artwork: generated with the built-in image-generation tool from Kartik's supplied laptop photo, with the original room used as an atmosphere reference. Original room renders, artwork, desktop engine, icons and games: Kshitiz Mittal / Kayzee XP. Original development and design notes remain in `docs/`; Blender source remains in `room/`. The original room remains available at `/room?classic=1`. Soundtrack: the public Spotify playlist selected by Kartik, curated by uDiscover India.
