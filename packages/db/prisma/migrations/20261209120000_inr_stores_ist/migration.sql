-- Rupee stores created before new stores defaulted to IST were left on UTC, so their order
-- times and daily reports were 5.5 hours off. Move the ones still on the default.
UPDATE "Store" SET "timezone" = 'Asia/Kolkata' WHERE "currency" = 'INR' AND "timezone" = 'UTC';
