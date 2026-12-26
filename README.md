# JARVIS: Focus Sanctuary and Job Prep Workspace

A private, offline-first study and job-prep web app that combines a focus timer, a gamified bonsai forest, interview revision flashcards and a job application tracker in one installable PWA.

**Live demo:** _add your GitHub Pages link here_

---

## About

I built JARVIS to manage my own placement preparation in one place: timed focus sessions, revision, coding practice, CV projects and job applications. It runs entirely in the browser with no backend and no sign-up. Each profile is protected by a PIN and all data stays on the user's own device.

## Features

**Profiles and privacy**
- Multiple local profiles with a "Who is entering today?" screen
- 4-digit PIN lock per profile, stored as a salted SHA-256 hash (Web Crypto API)
- Delete a profile with its PIN, or force delete if the PIN is forgotten
- Welcome pop-up on unlock with level, streak, pending tasks and upcoming interviews

**Focus timer**
- Pomodoro and stopwatch modes, custom durations up to 4 hours and saved presets
- Real-clock timing, so the timer stays accurate when the tab is in the background
- Auto breaks, a one-line reflection note per session and a brain-dump scratchpad
- Browser notifications when a session ends and Screen Wake Lock to keep the screen on
- Ambient sounds (soft rain, lo-fi, binaural) generated with the Web Audio API
- Option to log a study session done offline

**Gamification**
- Every finished session plants a bonsai in an animated SVG forest, with paginated groves
- XP, levels, focus coins, daily streak and a streak shield
- Unlockable bonsai species and animated avatars

**Job prep**
- Revision flashcards for Core Java and OOP, Spring and Spring Boot, aptitude and DSA, plus your own cards
- Level 1 to 7 coding practice tracker for Java and DSA problems
- CV projects sprint tracker with a pre-deploy checklist
- Job application tracker with stages (Wishlist, Applied, Coding Round, Interview, Offer, Rejected), interview countdowns, follow-up reminders, resume version and round notes
- Daily intentions and task list

**Insights**
- 365-day consistency heatmap
- Weekly focus report with bar and donut charts drawn in plain JavaScript, a past-weeks archive and PNG export of the weekly card

**Data and backup**
- All data saved in the browser with `localStorage`
- Backup and restore as a code, a `.json` file or a WhatsApp message to your own number, with a preview before restoring
- Light and dark themes, mobile bottom tab bar
- Installable as a PWA with a service worker cache, so it works offline after the first visit

## Tech stack

| Area | Used |
| --- | --- |
| Markup and styling | HTML5, CSS3 (custom properties, responsive layout, animations) |
| Logic | Vanilla JavaScript (ES6+), no framework, no build step |
| Graphics | Inline SVG, HTML Canvas |
| Browser APIs | Web Crypto, Web Audio, Notifications, Screen Wake Lock, Clipboard, Service Worker, Web App Manifest |
| Storage | `localStorage` (client side only) |
| Fonts | Inter and Plus Jakarta Sans from Google Fonts |

## Getting started

No install, no dependencies and no environment variables are needed.

1. Clone the repository
   ```bash
   git clone https://github.com/rajveersunilkumarroy-ux/JARVIS.git
   cd JARVIS
   ```
2. Serve the folder with any static server. The service worker and install option need `http://localhost` or HTTPS, not a `file://` path.
   ```bash
   # Python
   python -m http.server 8000
   # or Node
   npx serve .
   ```
3. Open `http://localhost:8000` and create your first profile.

To install it on a phone, open the hosted version in Chrome and choose **Add to Home screen**.

### Deploy on GitHub Pages

Repository **Settings > Pages > Build and deployment**, set the source to the `main` branch and the root folder, then save. The site appears at `https://<your-username>.github.io/JARVIS/`.

## Project structure

```
JARVIS/
├── index.html        # All screens: profile gate, dashboard, timer, forest, prep, projects, jobs, reports, profile
├── manifest.json     # PWA name, colours and icons
├── sw.js             # Service worker: caches app files for offline use
├── css/
│   └── style.css     # Theme, layout, light and dark mode, animations
├── js/
│   ├── app.js        # Core app: profiles, PIN hashing, timer, XP, tasks, jobs, reports, backup
│   ├── audio.js      # Web Audio ambient sounds and chimes
│   ├── avatars.js    # SVG avatar definitions and unlock rules
│   ├── charts.js     # Bar chart, donut chart and 365-day heatmap
│   ├── forest.js     # Bonsai species and the animated forest island
│   └── prepdata.js   # Built-in flashcards and coding practice bank
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

## Screenshots

_Add 3 or 4 screenshots here, for example:_

| Profile gate | Dashboard | Forest | Job tracker |
| --- | --- | --- | --- |
| ![Profile gate](screenshots/gate.png) | ![Dashboard](screenshots/dashboard.png) | ![Forest](screenshots/forest.png) | ![Jobs](screenshots/jobs.png) |

## Limitations

- Data lives in one browser on one device. Clearing site data removes it, so use the backup option.
- The PIN keeps other people on the same device out of a profile. It is not server-grade security.

## Future improvements

- A Spring Boot REST API with MySQL or PostgreSQL and JWT login, so data syncs across devices
- Moving the UI to React with TypeScript
- Unit tests for the timer, XP and backup logic
- Export of the job tracker to CSV
- An Android build with Capacitor or a Trusted Web Activity

## Author

**Veer**, Computer Engineering graduate
GitHub: [@rajveersunilkumarroy-ux](https://github.com/rajveersunilkumarroy-ux)

Built with the help of AI coding tools.
