# Længere profiler, 8. december 2026

Dækning: 264 fysiske steder og Lille Jord som webshop. 248 profiler er udvidet med et afsnit på 33–45 ord; 17 eksisterende længere profiler er bevaret. De korte introduktioner er bevaret til oversigter, bortset fra Svanholms daterede sæsontekst, som nu henviser til aktuel åbning.

Teksterne er redigeret ud fra de eksisterende gennemgåede butiksoplysninger, ikke en ny fuld research af alle producenters hjemmesider. Hvor sortimentet er sparsomt beskrevet, gives konkrete kontakt- og besøgsråd frem for nye produktpåstande. Produktionsmærkninger og kildeadresser er ikke ændret.

- evidence.json: sted-id, eksisterende faktagrundlag og kildeadresse.
- content-before.json / farms-before.json: backup før opdateringen.
- content-after.json: ønsket fælles indhold.
- publish-receipt.json: verificeret publicering via offentlig databaseadgang.
- paragraphs.txt: redaktionelt arbejdsudkast; indeks henviser til locations.json.

Fælles tekst er publiceret i farm_content. farms.description er desuden opdateret for ældre appversioner. Gamle builds kan stadig have indbyggede beskrivelsesoverrides og profiler, som først ændres med en ny appversion. Den opdaterede appkode henter farm_content og bevarer kort/butiksdata, hvis den særskilte indholdshentning fejler.

Ingen ny App Store-version er udgivet som led i denne tekstopdatering.
