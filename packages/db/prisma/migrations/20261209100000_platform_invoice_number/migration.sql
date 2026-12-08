-- Consecutive serial for MakeeShop's own invoices (existing rows are numbered in creation order).
ALTER TABLE "PlatformInvoice" ADD COLUMN "number" INTEGER;
CREATE SEQUENCE "PlatformInvoice_number_seq" OWNED BY "PlatformInvoice"."number";
UPDATE "PlatformInvoice" p SET "number" = o.n
FROM (SELECT id, row_number() OVER (ORDER BY "createdAt", id) AS n FROM "PlatformInvoice") o
WHERE p.id = o.id;
SELECT setval('"PlatformInvoice_number_seq"', COALESCE((SELECT max("number") FROM "PlatformInvoice"), 0) + 1, false);
ALTER TABLE "PlatformInvoice" ALTER COLUMN "number" SET DEFAULT nextval('"PlatformInvoice_number_seq"');
ALTER TABLE "PlatformInvoice" ALTER COLUMN "number" SET NOT NULL;
CREATE UNIQUE INDEX "PlatformInvoice_number_key" ON "PlatformInvoice"("number");
