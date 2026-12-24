# Kartik Sakhuja · Portfolio

Interactive portfolio at [ksakhuja.in](https://ksakhuja.in), hosted on AWS EC2 with HTTPS and automatic deployments from GitHub.

The entrance is a personal workspace with an interactive laptop, lighting controls, a Raspberry Pi guide and a writable notebook. The laptop contains projects, the original résumé PDF, GitHub and LeetCode profiles, music and games. Visitors can choose XP, Windows 10 or Windows 11 styling, browse Windows wallpapers and select their own background.

## The room

Click the wall clock for Indian Standard Time, Pune weather and lighting controls. Choose **Live** to follow local sunrise and sunset, or tap the window to cycle through the four scenes. **Explore the room** gives access to objects outside the visible area on small screens, including the INNOVATEX trophy. The six hidden achievements and object checklist are saved in this browser.

The server caches Pune conditions from [Open-Meteo](https://open-meteo.com/en/docs) for 15 minutes and checks [public GitHub repositories](https://github.com/KartikSakhuja02?tab=repositories) every five minutes while the room is in use. Weather is modelled for Pune, with no visitor location request. If weather is unavailable, the clock still works, lighting follows approximate local hours and the rain effect stays off.

The first visit highlights the newest eligible repository from the past week. Later visits highlight newly seen repositories. The feed checks the latest 100 repositories and skips forks, archives, the profile README and empty repositories. Notification history stays in the browser.

## Command Prompt

Open [Command Prompt](https://ksakhuja.in/?desktop=1&open=cmd) from the desktop or Start menu in any Windows theme. Type `help` or click a blue command. Try `projects` followed by `open 1`, `cloud-status` to time a request to the portfolio API, or `hire-me` to open Contact Me.

Tab completes a command and the up and down arrows recall previous commands. The app accepts predefined portfolio commands and keeps history in memory until the window closes.

## Run locally

Use Node.js 24.

```powershell
cd site
npm ci
npm run dev
```

Open [localhost:7500](http://127.0.0.1:7500). If that port is occupied, set `$env:PORT='7510'` before running the command.

The local admin page is available at `/admin`. Its development password is `kartik-dev` unless `ADMIN_PASSWORD` is configured. Keep credentials in an untracked environment file.

## Project structure

- `site/studio/` contains the workspace entrance and desk interactions.
- `site/apps/` contains the laptop applications.
- `site/lib/` contains shared UI, themes, wallpapers, sound and data helpers.
- `site/api/` and `site/admin/` contain the backend routes and admin interface.
- `site/data/` contains profile data, the résumé and media catalogs.
- `site/media/` contains active background animations, wallpapers and sounds.
- `site/dev/server.mjs` serves development and production HTTP requests.
- `deploy/` contains the EC2 deployment scripts and systemd units.

The accelerated desktop uses WebGL. Software graphics uses recorded animation from the same scene with interactive DOM windows. These paths retain the app and sound controls. Personalized links at `/hi/<slug>` and older `/room` links open the current studio.

Kartik's photograph appears in a timber wall frame and in About Me. Moving a pointer or finger over either portrait reveals colour through a fading brush over a halftone print. The shared Canvas 2D effect caches the print, limits its drawing size and stops after the trail fades. Keyboard focus reveals the portrait, and reduced-motion mode uses an immediate colour reveal. Clicking the wall frame keeps the camera on the photograph until you select Back to room or press Escape.

## Deployment and configuration

See [AWS setup](AWS-DEPLOY.md), [automatic deployments](GITHUB-DEPLOY.md) and [Spotify configuration](site/SPOTIFY-SETUP.md).

Production requires `ADMIN_PASSWORD`, `SESSION_SECRET` and either `SITE_DATA_DIR` or `BLOB_READ_WRITE_TOKEN`. Keep production data outside the checkout. Optional contact and Spotify integration settings are described in the deployment guides.

Pushes to `main` deploy through the existing EC2 webhook and timer setup. The production entry point is `npm start` from `site/`.

## Credits
Windows imagery and audio have their own [media credits and sources](site/media/windows/CREDITS.md). Personal room artwork was generated using Kartik's laptop photo as a reference. The soundtrack uses Kartik's selected public Spotify playlist.
