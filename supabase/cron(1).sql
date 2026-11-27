-- Run after deploying the Edge Function and configuring secrets.
-- Replace YOUR_PROJECT_REF and YOUR_CRON_SECRET.
-- Supabase Cron invokes the Edge Function every 5 minutes.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'send-due-time-capsules',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-due-capsules',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer YOUR_CRON_SECRET'
    ),
    body := '{}'::jsonb
  );
  $$
);
