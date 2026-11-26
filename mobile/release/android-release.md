# Android / Google Play release

Prepared 2026-11-21. Package: dk.dingaardbutik.app.

## Ready locally
- Production profile creates an Android App Bundle (AAB).
- Preview profile creates an installable APK using production data.
- Android Maps key comes from GOOGLE_MAPS_ANDROID_API_KEY in app.config.js.
- Android cloud builds fail early if the key is missing.
- Existing icon and foreground location flow are reused.
- Lint, TypeScript and Android Metro export passed. No physical Android verification yet.

## Required before a usable native build
1. Create/verify the Google Play Console account under the correct owner.
2. Enable Maps SDK for Android in a Google Cloud project with the required billing setup.
3. Add GOOGLE_MAPS_ANDROID_API_KEY as a sensitive variable to the EAS production environment. Do not commit the key.
4. Create Android signing credentials in EAS. Restrict the Maps key to Maps SDK for Android and package dk.dingaardbutik.app plus the EAS signing SHA-1.
5. Build: npx eas-cli@latest build --platform android --profile preview
6. Test on a physical Android phone: launch, map markers, search, organic filter, location allowed/denied, list, photos/swiping, directions, external links, back button, keyboard and offline/error states.
7. Prepare Play listing, Android screenshots, feature graphic, content rating, app access and Data safety. Audit Google Maps data practices and update the privacy policy before release.
8. Build production AAB; upload first release manually to Play Console. Add the Play App Signing SHA-1 to the Maps key restrictions (different from upload certificate).
9. Complete any testing requirements shown for the developer account before requesting production access.

## Store copy draft
Name: Din Gårdbutik
Short description: Find gårdbutikker og lokale råvarer i Danmark.
Full description:
Find gårdbutikker i Danmark, og opdag lokale råvarer tæt på dig.
Søg efter navn, by eller postnummer, udforsk butikkerne på kortet, og filtrer efter økologiske varer. Se butikkernes oplysninger og billeder, og få hjælp til at finde vej.
Du kan bruge appen uden at oprette en konto. Din placering er valgfri og bruges til at finde butikker i nærheden.
Udvalget af oplysninger og billeder varierer fra butik til butik.

Support: https://www.dingaardbutik.dk/kontakt
Privacy: https://www.dingaardbutik.dk/privatliv/app
