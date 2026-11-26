# Din Gårdbutik

Dette repo indeholder både hjemmesiden (Next.js) og mobilappen (Expo / React Native til iOS og Android).

- `src/` og `public/`: hjemmeside
- `mobile/`: mobilapp med egen package.json og package-lock.json
- `shared/`: fælles kode og data

Se [opsætning på en ny pc](mobile/README.md) for installation, miljøindstillinger og arbejdsgangen mellem computere.

Hjemmeside fra repoets rod: `npm ci`, derefter `npm run dev`.
App fra mobile-mappen: `npm ci`, derefter `npm run start`.

Lokale .env-filer og signeringsnøgler er ikke med i GitHub. Kopiér appens .env.local sikkert fra din anden pc, hvis du vil bruge de samme live data.
