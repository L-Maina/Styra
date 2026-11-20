-- Cancellation policy (user decision 2026-11-21): free up to a day before the appointment; inside 24 hours
-- a cancellation fee of half the price applies (the customer gets the other half back). Idempotent.
update styra.settings
   set value = '[{"hoursBefore":24,"refundBps":10000},{"hoursBefore":0,"refundBps":5000}]'::jsonb
 where key = 'cancellation_policy'
   and value is distinct from '[{"hoursBefore":24,"refundBps":10000},{"hoursBefore":0,"refundBps":5000}]'::jsonb;
