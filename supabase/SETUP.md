# Opsætning af Din Gårdbutik

Status: Projekt oprettet og app tilsluttet 2026-10-30.
- Organisation: dingaardbutik (ysdlmflnbsekbayhcqum), Free.
- Projekt: Din Gårdbutik (twwybampjkjbqvdmyhgf), eu-central-1 / Frankfurt.
- Dashboard: https://supabase.com/dashboard/project/twwybampjkjbqvdmyhgf
- 246 butikker importeret: 245 fysiske og 1 online.
- Schema anvendt via SQL; det er endnu ikke registreret i CLI migrationshistorik. Kør ikke oprettelsesmigrationen igen.
- Databaseimport, offentlige API-felter, RLS, skriverettigheder og appens live-data er kontrolleret.
- Billedlagrene farm-images (offentligt) og farm-originals (privat) er oprettet uden offentlige skriverettigheder.
- mobile/.env.local indeholder kun projekt-URL og publishable key og er Git-ignoreret.
- Databasekodeordet er gemt Windows-krypteret for den aktuelle bruger i generated/database-password.dpapi (Git-ignoreret).
- JSON-formatering af float8 kan afrunde koordinater; API-kontrollen tolererer højst 1e-12 grader. Originalfelter bevares i private.farm_import_sources.
- Komprimering og uploadside afventer første billedimport.

## Nyt projekt
- Navn: Din Gårdbutik.
- Vælg en tilgængelig EU-region tæt på Danmark.
- Brug Free til den første opsætning, hvis organisationen tillader det.
- Bekræft en eventuel pris før oprettelse på en betalt organisation.
- Kør migrations/202610270001_discovery.sql på det nye, tomme projekt.
- Generér import igen: node supabase/scripts/prepare-import.mjs.
- Kør generated/import.sql. Forvent 246 i alt, 245 fysiske og 1 onlinebutik.
- Kontrollér RLS og at anon/authenticated ikke kan skrive eller læse private importkilder.

## Billedlager
Opret buckets via Storage API eller dashboard med indstillingerne i storage-buckets.json.
Ingen offentlige upload-, ændrings- eller sletterettigheder. Administration sker via en betroet server eller dashboard.
farm-images er offentligt tilgængelig: læg kun billeder her, som må være offentlige.
Skjulte butikkers databaseposter skjuler ikke en allerede offentlig billed-URL.
farm-originals er privat og skal ikke bruges direkte af appen.

Ved kommende upload:
1. Kontrollér filtype og størrelse; ret orienteringen og fjern metadata inklusive GPS.
2. Gem eventuelt originalen privat.
3. Generér WebP i ca. 400 og 1200 pixels bredde uden at opskalere små billeder.
4. Brug unikke filnavne ved ændringer og lang cachetid til uændrede filer.
5. Gem galleri-URL, alt-tekst og rækkefølge i farm_images. Opbevar thumbnail-referencen, når listebilleder tilføjes.
6. Appen må kun læse; hemmelige nøgler må aldrig ligge i EXPO_PUBLIC_*.

Komprimering er implementeret i scripts/prepare-images.py. En uploadside er endnu ikke implementeret.

## Tilslut appen efter verificering
Kopiér mobile/.env.example til mobile/.env.local og indsæt URL og publishable key.
Kør fra projektets rod:
node --env-file=mobile/.env.local supabase/scripts/verify-remote.mjs

Genstart Expo. Bekræft at data kommer fra Supabase og ikke den lokale udviklingsfallback.
Hjemmesiden fortsætter med sine eksisterende data.

## Private billedkladder
Migration 202610300002_private_image_drafts.sql er anvendt.
Rosenbeck: seks galleri-WebP og seks miniature-WebP er uploadet til den private
bucket farm-originals under rosenbeck/pending/ (692.708 bytes samlet).
private.farm_image_drafts gemmer kilder, filplaceringer, rækkefølge og pending-tilladelsesstatus
med app-only anvendelse. Der er ingen offentlige farm_images-poster for disse billeder.
Udviklingsappen viser fortsat lokale kopier. Offentlig billedvisning aktiveres senere.
Uploadkvitteringen ligger i App-billeder/rosenbeck/optimeret/upload-receipt.json;
den bevares også ved ny komprimering, som gendanner manifest.json.
2026-11-02: User confirmed Rosenbeck permission in chat. Six existing compressed gallery images, thumbnails and logo copied to public farm-images/rosenbeck. Six farm_images records published; public app API and all gallery URLs verified. Installed TestFlight build 3 can display these after a full app restart. No recompression was performed. Local preview still uses the logo thumbnail; build 3 uses the first gallery image for its list thumbnail.
