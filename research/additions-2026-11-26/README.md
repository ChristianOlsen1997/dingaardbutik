# Udkast kontrolleret 26. november 2026

Intet er pushet eller publiceret. Syv nye steder er forberedt lokalt. DAR-opslag bekræfter adressernes eksistens og koordinater, ikke åbningstider eller butiksdrift. De rå DAR-svar ligger i de enkelte `*-address.json`-filer. `entries.json` er data til gennemgang; `prepare.mjs` genopbygger netop denne tilføjelse uden at fjerne andre poster.

| Sted | Kilder og begrænsninger |
| --- | --- |
| Calendula Gårdbutik | VisitLangelands præsentation på https://www.visitdenmark.dk/danmark/explore/calendula-gaardbutik-i-snoede-gdk1162293 bekræfter Snødevej 142, 5953 Tranekær, telefon 53628898 og sortiment. Facebook: https://www.facebook.com/calendulapermakultur . Separat sted fra Rixgården. Ikke givet generelt økomærke; økologiske leverandører gør ikke hele butikken økologisk. |
| Rixgården | Brugerens adresse sammenholdt med https://akra.dk/producenter/rixgaarden/ og Fødevarestyrelsens registrering. DAR bekræfter Randers NV, ikke Randers V. Aktuelt direkte Facebook-/hjemmesidelink ikke sikkert identificeret. Æg, frugt og grønt fra Akras katalog; intet telefonnummer gættet. Fødevarestyrelsens kontrolmateriale omtaler økologiske varer, men et generelt økomærke afventer friskere dokumentation af afgrænsning. |
| Laden Langå | Brugerens Facebook-link og adresse, understøttet af https://www.proff.dk/firma/ladenlangaa-aps/lang%C3%A5/detailhandel-andet/0ROBFLI10MO . Ældre Lottes Gårdbutik på samme adresse er ikke brugt som kilde til Ladens sortiment, åbningstider eller økologi. Facebook-indhold kunne ikke læses sikkert; beskrivelsen er derfor konservativ. |
| Lov Gårdbutik | Brugerens Facebook-link. https://www.krak.dk/lov%2Bg%C3%A5rdbutik%2Bn%C3%A6stved/305067162/firma og https://www.degulesider.dk/lov%2Bg%C3%A5rdbutik%2Bn%C3%A6stved/305067162/firma bekræfter Østre Kærvej 6, 4700 Næstved og 27246477. Sortiment, faste tider og økologi ikke sikkert bekræftet. |
| Langebjerggård | Adresse fra ejerhenvendelsen og https://aabentlandbrug.dk/besoeg-en-gaardbutik/kort/langebjerggaard/ med sortiment. Telefon og Facebook fra https://voresmad.dk/viden-om/hvor-kommer-maden-fra/produktion-af-oekologiske-koedkaniner/ . Hjemmeside https://langebjerggard.dk/ kunne ikke læses via webværktøjet. Instagram-navn leveret af brugeren, ikke uafhængigt bekræftet. Ældre økologiregistrering og omtale af økologiske kaniner er fundet; intet generelt mærke tilføjet, før nuværende omfang er bekræftet. Må ikke forveksles med frugtplantagen med lignende navn. |
| by Nygaard | Muligt match med https://bynygaard.dk/ og https://skef.dk/by-nygaard/ : Basnæsvej 2, 4230 Skælskør, telefon 24487893. Hjemmesiden bekræfter garnbutik. Ægsalg kommer fra brugerens videresendte henvendelse. Afsenderen underskriver sig Dicte, mens hjemmesiden nævner Dorte; identiteten bør bekræftes før publicering. |
| Vestermark Skovlandbrug | Ejerens beskrivelse, telefon og adresse fra brugerens henvendelse er bevaret. Adresse også understøttet af https://www.postage.dk/virksomhed/1265768-vestermark-skovlandbrug/ . https://skovlandbruget.dk/ kunne ikke læses via webværktøjet. Ingen generel ØKO-badge: økologiske dyrkningsprincipper er ikke det samme som certificerede varer. Ingen påstand om aktuelt lager af æblemost; sæsonsortiment. |

## Medier og video

Supplerende fund: Madlands producentguide https://madland.dk/madland-guide-handl-lokalt-ved-500-af-danmarks-dygtigste-producenter-og-forhandlere/ linker direkte til https://www.instagram.com/rixgaarden/ . Instagram er derfor tilføjet som kontaktmulighed; profilens indhold kunne ikke hentes uafhængigt. https://langaa.dk/langaas-nye-gaardbutik-er-et-tilloebsstykke/ (3. august 2026) bekræfter Ladens surdejsbrød og kager og linker til samme Facebook-side, som brugeren har angivet. Ladens beskrivelse er udvidet på den baggrund.

Originale filer fra brugerens Downloads er konverteret med Sharp til WebP i `public/images/vestermark-skovlandbrug`. Ét logo og seks unikke fotos; det gentagne DSC04139 er kun brugt én gang. Maksimal bredde 1600 px, billedkvalitet 80. Alt-tekster beskriver det synlige uden at identificere en person uden dokumentation. Ingen originale PNG-filer tilføjet til Git. Billederne er leveret i forbindelse med Vestermarks henvendelse.

Fælles metadata ligger i `shared/location-media.ts`. Facebook-reels fra brugeren er knyttet til de eksisterende ID'er `copenhagen-goat-milk` og `krastrupsoegaard`. Der linkes ud ved klik; ingen Facebook-afspiller eller trackingkode indlæses på siden. Afspilning uden Facebook-login er ikke bekræftet.

## SEO og GEO

Faste, servergenererede profilsider for alle eksisterende og nye steder på `/gaardbutik/{id}` med canonical, beskrivende titler, Open Graph, interne links og sitemap. JSON-LD Store viser samme navn, adresse, koordinater og sortiment som den synlige profil. Ingen opdigtede anmeldelser, certificeringer eller åbningstider. Strukturerede data er en hjælp til forståelse, ikke et løfte om placering i Google eller AI-svar.

## Billedopbevaring og app

Anbefaling ved vækst: objektlager med CDN (gerne den eksisterende apps lagerudbyder) til selve billedfilerne og en tabel med `location_id`, filsti, alt-tekst, dimensioner, sortering, fotograf/kilde, tilladelsesgrundlag og primært billede. Gem ikke billedbytes/base64 i butiksdatabasen. Fælles medier kan betjene app og hjemmeside. Lokal `public`-mappe er tilstrækkelig til dette preview; ingen betalt tjeneste er oprettet.

Denne checkout indeholder hjemmesiden, kildearkiv og fælles produktions-/privatlivsdata, men ingen appklient, databaseklient, SQL-import eller miljøkonfiguration. Nabomappen `mingårdbutik` er en anden Next.js-hjemmeside. Appens eksisterende Supabase-skema og lager skal identificeres, før en sikker import og appændring kan laves. Ingen ændringer i produktionsdatabasen er foretaget.

## Kontrol og preview

`npm run build` bestod med 281 genererede sider. `verify.mjs` kontrollerer de syv profilsiders HTML, canonical, JSON-LD-navn/adresse/koordinater, seks Vestermark-billeder, fravær af generel øko-badge for Vestermark, begge videolinks, sitemap og 404 ved ukendt ID.

`browser-preview.mjs` kontrollerer desktop 1440 px og mobil 390 px, galleri, ingen vandret overflow, søgning/udfoldning, profillink og videolinks samt ingen browserfejl. Billeder af desktop, mobil, søgekort og videoprofil ligger ved siden af rapporten. Interaktiv browserkontrol kunne ikke åbne pga. GetCursorPos/adgang nægtet; screenshot- og interaktionskontrollen blev gennemført med Playwright og den allerede installerede Edge. Eksterne Facebook-videoer er ikke afspillet; kun de angivne mål-URL'er er kontrolleret.
