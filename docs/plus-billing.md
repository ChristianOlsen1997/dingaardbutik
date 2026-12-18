# Plus-abonnementer

Betaling er som udgangspunkt slået fra. Kort bruger Stripe Checkout og Billing. MobilePay bruger Vipps Recurring v3. Prisen kommer fra PLUS_PLAN og er 199 kr. inkl. moms pr. måned.

## Testmiljø

1. Brug en separat Supabase-testdatabase med portalens migrationer. Kør 202612170002_plus_billing.sql én gang. Opret et særskilt login med medlemskab af plus_worker og uden øvrige rettigheder. Brug TLS med verificeret certifikat og en databaseforbindelse med dette login. Brug aldrig postgres, service_role eller en offentlig variabel til forbindelsen.
2. Sæt servervariabler PLUS_MODE=test, PLUS_DATABASE_URL, CRON_SECRET (tilfældigt langt kodeord) og PORTAL_SITE_URL (testsidens HTTPS-origin uden afsluttende skråstreg). Supabase-login og betalingsdatabasen skal tilhøre samme testprojekt.
3. Kort kræver STRIPE_SECRET_KEY og STRIPE_PLUS_PRICE_ID fra samme Stripe Sandbox. Opret et aktivt produkt med metadata plan=dingaardbutik_plus og en fast månedspris på 199 DKK inkl. moms (inclusive). Sæt STRIPE_DK_VAT_RATE_ID til ID'et (txr_...) på en aktiv, inklusiv dansk momssats på 25 % i samme miljø. Giv servernøglen læseadgang til momssatser. Satsen gælder alle kortabonnementer uanset faktureringsadresse og er kun beregnet til dansk salg. Aktivér kort i Stripe, og konfigurér kvitteringer, momsoplysninger og rykkerpolitik. MobilePay kræver en salgsenhed med Faste betalinger og VIPPS_CLIENT_ID, VIPPS_CLIENT_SECRET, VIPPS_SUBSCRIPTION_KEY og VIPPS_MSN fra testmiljøet. Test med MobilePays testapp.
4. Aktivér pg_cron og pg_net i Supabase. Gem hele HTTPS-adressen til /api/plus/sync som plus_sync_url i Vault og samme CRON_SECRET som plus_cron_secret. Kør supabase/scripts/schedule-plus.sql separat. Kontrollér HTTP-status i net._http_response og overvåg fejl og manglende kørsler. Jobbet gennemgår op til 20 abonnementer per kørsel. Justér kapaciteten ved vækst.
5. Log ind som ejer, åbn Produkter og Opgrader til Plus. Afprøv begge betalinger, afbrudt checkout, mislykket fornyelse, fornyelse og opsigelse med en testgård. Kontrollér profilgrænser og adgang med en anden konto. Kør node scripts/test-plus.cjs og npm run test:portal.

## Stripe-webhook

Opret et endpoint for egen konto på /api/plus/stripe i hvert miljø. Brug samme API-version som Stripe SDK'et. Gem endpointets signeringshemmelighed i STRIPE_WEBHOOK_SECRET på serveren. Brug separate hemmeligheder i sandbox og produktion. Stripe-nøglen skal kunne læse priser, produkter, momssatser, fakturaer, fakturabetalinger, PaymentIntents og charges samt læse og skrive Checkout Sessions og abonnementer.

Vælg disse hændelser

- checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired
- customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, customer.subscription.paused, customer.subscription.resumed
- invoice.paid, invoice.payment_failed, invoice.payment_action_required
- charge.refunded, charge.dispute.created, charge.dispute.closed, radar.early_fraud_warning.created

Kør node scripts/test-stripe-events.cjs lokalt. Test derefter et reelt sandboxkøb med lukket browser, genlevering af events, fornyelse, afvisning, fuld refundering og opsigelse. Kontrollér webhookens svar og adgang på gården. Fuld refundering fjerner den betalte periode ved næste kontrol. Den stopper ikke automatisk abonnementet. Gennemgå advarsler om indsigelser, delvise refunderinger og svindel manuelt i Stripe. Overvåg logbeskeden Plus payment needs review.

## Drift

Status genlæses fra udbyderen på Plus-siden og via jobbet. Omdirigering alene giver ingen adgang. Stripe håndterer fornyelse. MobilePay opretter næste træk 1–5 dage før forfald med tre dages genforsøg. Ved længere nedbrud eller afvist betaling uden flere genforsøg skal udestående aftaler afstemmes manuelt. Gennemgå også aftaler der bliver stående i starting før et nyt forsøg. Slet aldrig en aftale lokalt uden at have kontrolleret den hos udbyderen.

Gennemgå handelsvilkår, bogføring, moms, kvitteringer, tilbagebetalinger og indsigelser inden lancering. Delvise refunderinger og indsigelser kræver manuel afstemning. Aftaler skal stoppes før sletning af en gård. Behold to adskilte miljøer. Liveprisen er STRIPE_PLUS_PRICE_ID=price_1UnjxlEjbwXsI6JlUDTMLpQQ. Brug en separat liveværdi for STRIPE_DK_VAT_RATE_ID. Kontrollér i sandbox, at første faktura og fornyelser viser 39,80 kr. i moms af 199 kr. i alt. I produktion kræves separat database, job, live-nøgler, PLUS_MODE=live og PORTAL_SITE_URL=https://www.dingaardbutik.dk. Skift først databasebegrænsningen plus_environment til live i den tomme produktionsinstallation. Lad variablerne være frakoblet indtil godkendelse.
