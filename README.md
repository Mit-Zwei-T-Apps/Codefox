# 🦊 Codefox

Free learning app for **Java**, **Minecraft plugins** and **websites**. For computers and browsers.

- Short lessons with quizzes, gaps, sorting and coding tasks. Code is checked and simulated, never executed.
- Review of missed exercises, step-by-step hints, mistake explanations.
- Export your own project as a ZIP.
- Works offline. Add your own lesson repositories.
- Optional server with accounts, sync and streaks. The web version needs an account (unless login is switched off); the desktop app works without one.
- Questions and bugs: [Issues](https://github.com/Mit-Zwei-T-Apps/Codefox/issues)

## Desktop app

GitHub: **Actions → Desktop app → Run workflow**, then download the Windows installer (`Codefox-Setup`) or portable `.exe` (`Codefox-Portable`), Linux `.AppImage` or macOS `.dmg`.
The macOS app is not signed: after the first blocked start, allow it in System Settings → Privacy & Security.
Locally: `cd desktop && npm install && npm start`

## Server

    npm start

Open `http://localhost:8080`: the server also serves the web version for browsers. Settings (environment variables): `PORT`, `AUTH=on|off`, `REGISTRATION=on|off`, `DATA_DIR`.

**Use HTTPS (for example with a reverse proxy) before other people create accounts**, otherwise passwords are sent unencrypted.
User data is stored in `data/`. Back up this folder.

### Pterodactyl

1. Admin panel → Nests → Import Egg → `pterodactyl/egg-codefox.json`
2. Create a server with this egg and one port. 256 MB RAM is enough to start.
3. Start it and open `http://your-ip:port`.

The repository must be public.

## Lessons

The official lessons live in [Codefox-Lessons](https://github.com/Mit-Zwei-T-Apps/Codefox-Lessons). The app downloads them from there.
`app/bundle.js` is a copy for the first offline start. Release builds refresh it automatically; locally run `npm run bundle`.

Other people can publish their own repository with a `catalog.json` and add it in the app settings.

## License

[PolyForm Noncommercial 1.0.0](LICENSE): free to use, change and share for non-commercial purposes, with credit to **Matteo Mit Zwei T**. Selling or other commercial use is only allowed with written permission from Matteo Mit Zwei T (ask by opening an issue: https://github.com/Mit-Zwei-T-Apps/Codefox/issues).
Projects you export from the app are yours, without any restrictions.
