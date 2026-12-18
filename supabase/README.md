Aktuel status og live-projekt: se [SETUP.md](SETUP.md). Appen er tilsluttet Supabase; teksten nedenfor beskriver den oprindelige migrationsforberedelse.

# Din Gårdbutik: fælles data, første lokale trin

Beslutninger: viderefør creme/grøn/Fraunces/DM Sans i appen. Ingen favoritter eller login i denne fase.
Den eksisterende hjemmeside, dens SVG-kort, datafiler, URL'er og deployment er ikke ændret.
Supabase skal senere være fælles kilde; dette trin forbereder og tester migrationen, men skifter ingen trafik.

## Datamodel

- farms.id er eksisterende stabil slug/ID. Navneændringer må ikke ændre den.
- website_url og facebook_url er separate nullable felter. Facebooklinks i det gamle website-felt flyttes tabsfrit til facebook_url. Ingen links gættes.
- latitude/longitude bruges af appen. legacy_map_position bevarer webkortets positioner.
- farm_opening_hours: ISO-ugedag 1–7, status open/closed/appointment/all_day og flere lokale tidsrum.
  Ingen række betyder ukendt. Tider skal være sorterede uden overlap. Over midnat deles ved 24:00/00:00.
  opening_hours_note kan beskrive sæson, helligdage og andre undtagelser. Appen må ikke love “åbent nu” uden at håndtere undtagelser.
- farm_images: flere HTTPS-billeder med alt-tekst, valgfri billedtekst og rækkefølge. Første billede bruges som primært.
  Selve upload og billedlager sættes op, når billederne tilføjes; tabellen lagrer kun referencer.
- categories/farm_categories er klar, men ingen automatiske kategorigæt importeres.
- private.farm_import_sources bevarer samtlige originale felter samt eksisterende geokodningsmetadata.
  Researchfiler forbliver i repositoryet, herunder øvrige kilder og noter.
- Offentlig læseadgang kun til publicerede butikker og deres billeder/åbningstider/kategoritilknytninger.
  Ingen offentlige skriverettigheder; private importkilder er utilgængelige.
- Ingen favorites, profiles eller producenter-login.

## Lokal forberedelse

Fra projektets rod:

    node supabase/scripts/prepare-import.mjs
    node --test supabase/scripts/import.test.mjs

Scriptet læser TypeScript-data som literals uden at eksekvere dem. Det opretter:
- generated/snapshot.json: 245 fysiske butikker + 1 onlinebutik, originale og konverterede data, kildehash.
- generated/import.sql: atomisk import og felt-for-felt kontrol.

generated/ er ignoreret af Git. Generér altid igen fra det endelige, kontrollerede datasæt.
26 eksisterende Facebooklinks flyttes til eget felt. Åbningstider og billeder forbliver tomme.
Det oprindelige felt med manglende værdi bevares præcist i det private kildesnapshot.

## PostgreSQL-integrationstest

Den valgfri integrationstest bruger @electric-sql/pglite i en separat midlertidig installation,
ikke en ny afhængighed i hjemmesiden. Sæt PGLITE_MODULE_PATH til pakkens dist/index.js.
Testen opretter en frisk database i hukommelsen, importerer to gange og kontrollerer:
antal, originale JSON-felter, databasebegrænsninger, offentlig adgang for anon/authenticated,
skjulte butikkers billeder/tider, afvisning af writes, samt rollback ved eksisterende rettelser og ekstra opslag.
Uden testmotoren markeres denne test som skipped; det er ikke en validering af en live Supabase-installation.

## Senere kørsel mod Supabase

1. Opret/vælg et særskilt testprojekt og tag backup, hvis der allerede er data.
2. Kør migrations/202610270001_discovery.sql som databaseejer via en sikker forbindelse.
3. Kør generated/import.sql med stop ved første SQL-fejl.
4. Kontrollér rapport: 246 i alt, 245 fysiske, 1 online, 0 manglende, 0 dubletter, 0 feltafvigelser.
5. Test også Supabases HTTP API med projektets offentlige nøgle før nogen klient tilsluttes.
6. Tilslut først en web-preview efter verificering, med samme rendering, adresser, kort og SEO.
7. Gentag med det endelige datasnapshot ved produktionsskift. Bevar gammel deployment og kildesnapshot som rollback.

Importen må gentages uændret, men overskriver aldrig senere rettelser: konflikt betyder “behold”,
og efterfølgende feltkontrol afbryder hele transaktionen, hvis data er forskellige.
Nye butikker eller rettelser efter cutover skal derfor ændres i databasen, ikke ved gentagen legacy-import.
Supabase service-role eller databasekodeord må aldrig ligge i NEXT_PUBLIC_* eller EXPO_PUBLIC_*.

## Næste trin

Vælg Supabase-projekt og verificér der. Derefter Expo-app med Opdag, Kort, søgning,
kategorifiltre, butiksdetaljer, lokation med manuel fallback, rute, opkald og eksterne links.
Ingen konto kræves. Web og app kan senere dele Supabase Auth, når der er et konkret behov.
