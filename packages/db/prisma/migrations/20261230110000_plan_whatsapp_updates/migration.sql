-- WhatsApp order updates are part of the Pro plan (operators can add them to other plans in
-- Platform → Plans).
UPDATE "Plan"
SET "features" = array_append("features", 'whatsapp_updates'), "updatedAt" = now()
WHERE "code" = 'pro' AND NOT ('whatsapp_updates' = ANY ("features"));
