-- Run separately on the environment used for billing after configuring its Vault.
-- Requires pg_cron, pg_net, Vault and an HTTPS URL for the matching deployment.
select cron.schedule('plus-billing-sync','*/10 * * * *', $job$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name='plus_sync_url'),
    headers := jsonb_build_object('Authorization','Bearer '||
      (select decrypted_secret from vault.decrypted_secrets where name='plus_cron_secret')),
    timeout_milliseconds := 60000
  );
$job$);
