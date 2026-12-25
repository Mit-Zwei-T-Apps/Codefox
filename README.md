# 🦊 Codefox

Free and open learning app for **Java**, **Minecraft plugins** and **websites**. For computers and browsers.

- Short lessons with quizzes, gaps, sorting and coding tasks. Code is checked and simulated, never executed.
- Review of missed exercises, step-by-step hints, mistake explanations.
- Export your own project as a ZIP.
- Works offline. Add your own lesson repositories.
- Optional server with accounts, sync and streaks.

## Desktop app

GitHub: **Actions → Desktop app → Run workflow**, then download the Windows `.exe`, Linux `.AppImage` or macOS `.dmg`.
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

## Writing lessons

    lessons/catalog.json       courses and lessons
    lessons/<course>/<id>.md   one file per lesson

A lesson is Markdown with exercise blocks (` ```quiz `, ` ```fill `, ` ```order `, ` ```type `) containing JSON. See the existing files.
After changing a lesson, raise its `version` in `catalog.json` and run `npm test`.
`export` of a course can be `java`, `minecraft` or `web`.

Other people can publish their own repository with a `catalog.json` (in `lessons/` or in the root) and add it in the app settings.

## License

MIT
