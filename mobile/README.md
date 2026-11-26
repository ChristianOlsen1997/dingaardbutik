# Din Gårdbutik — hjemmeside og mobilapp

Hele repoet skal hentes: appen bruger også fælles kode og data uden for mobile-mappen.

## På en ny pc
Installer Node.js 22 LTS eller nyere kompatibel LTS og Git. Åbn repoets mappe i din editor.

### Hjemmesiden
Fra repoets rod:

```powershell
npm ci
npm run dev
```

### Appen
Åbn en anden terminal i repoets rod:

```powershell
cd mobile
npm ci
npm run start
```

Expo viser adressen og QR-koden. Expo Go på telefonen skal understøtte projektets SDK 58.
Browser-preview kan startes med `npm run web`. Native kort og telefonfunktioner skal også testes på en rigtig telefon.

## Appens data og miljøindstillinger
Uden miljøindstillinger bruger udviklingsversionen repoets lokale butiksdata. Produktionsbilleder og åbningstider hentes fra Supabase, når forbindelsen er opsat.

For de samme live data som den udgivne app: kopiér `mobile/.env.local` sikkert fra den oprindelige pc til samme placering på den nye pc. Alternativt kopiér `.env.example` til `.env.local` og udfyld de to offentlige Supabase-værdier fra projektets indstillinger. Fjern eksempelværdier; de er ikke en gyldig forbindelse.

Brug kun EXPO_PUBLIC_SUPABASE_URL og EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY til appens databaseadgang. Service-role-nøgler, adgangskoder og signeringsfiler må aldrig tilføjes til Git eller appen. Genstart Expo efter miljøændringer.

Android-builds kræver desuden GOOGLE_MAPS_ANDROID_API_KEY. Se release/android-release.md. Denne nøgle er endnu ikke opsat. iOS-builds bruger Apple Maps.

## Arbejd fra begge pc'er
Før du begynder: `git pull` i repoets rod (gem/commit først eventuelle lokale ændringer).
Når ændringerne er klar: gennemgå dem, commit og push. På den anden pc: `git pull` igen.
Kør `npm ci` i den relevante mappe, hvis dens package-lock.json er ændret.

- Hjemmeside: src/ og public/
- App: mobile/src/ og mobile/assets/
- Fælles kode og data: shared/

## Kontroller appen
Fra mobile:

```powershell
npm run lint
npm run typecheck
npx expo export --platform ios --output-dir dist-ios
npx expo export --platform android --output-dir dist-android
```

## Cloud-builds
Log ind på den eksisterende Expo-konto med adgang til olsen-video:

```powershell
npx eas-cli@latest login
```

Projektet er allerede knyttet til den eksisterende app via eas.projectId. Opret ikke et nyt Expo-projekt. Build-miljøets værdier administreres i Expo; lokale .env-filer synkroniseres ikke med Git.
