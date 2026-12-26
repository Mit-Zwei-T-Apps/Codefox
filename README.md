# 🦊 Codefox

Free learning app for **Java**, **Minecraft plugins**, **websites**, **Python** and **C++**. For computers and browsers.

- Short lessons with quizzes, gaps, sorting and coding tasks. Code is checked and simulated, never executed.
- Lessons unlock in order (can be switched off in the settings).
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
Behind a reverse proxy, pass on the visitor address for fair login limits (nginx: `proxy_set_header X-Real-IP $remote_addr;`).
User data is stored in `data/`. Back up this folder.

### Console commands

Type these into the server console (Pterodactyl: **Console**):

    users            list all accounts
    reset <name>     set a new random password
    delete <name>    delete an account

### Privacy page and legal notice

If other people use your server, you are responsible for these pages. Codefox ships no ready text.
Create `data/privacy.md` and `data/imprint.md` yourself (Pterodactyl: **Files → data**). Links appear at the bottom of the website.
The `data/` folder is not part of the repository and updates never touch it.

<!-- Points to cover in your privacy.md (check what applies to you, this is not legal advice):
     - who runs the server and how to contact them
     - stored on the server: user name, password hash, login tokens, days with finished lessons
     - visitor IP addresses: kept briefly in memory to limit login attempts; your proxy or host may log them
     - stored in the browser (localStorage): progress and login
     - lessons are downloaded from GitHub, so GitHub sees the visitor's IP address
     - how to delete an account (Settings -> Delete account) and how to ask for data
     imprint.md: name and contact details as your country requires -->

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
