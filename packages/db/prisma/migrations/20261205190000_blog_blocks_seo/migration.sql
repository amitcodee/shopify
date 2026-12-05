-- Blog articles as blocks, a cover image, and SEO fields.
ALTER TABLE "BlogPost"
  ADD COLUMN "blocks" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "coverImageUrl" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "coverImageAlt" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "seoTitle" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "seoDescription" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "focusKeyword" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "noindex" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "BlogPost" NO FORCE ROW LEVEL SECURITY;

-- Existing plain-text posts become paragraph blocks, one per blank-line-separated paragraph.
UPDATE "BlogPost" p
SET "blocks" = COALESCE((
  SELECT jsonb_agg(
    jsonb_build_object('id', substr(md5(p.id::text || ord::text), 1, 10), 'type', 'paragraph', 'text', para)
    ORDER BY ord)
  FROM regexp_split_to_table(p."body", E'\n\s*\n') WITH ORDINALITY AS t(para, ord)
  WHERE btrim(para) <> ''
), '[]'::jsonb);

ALTER TABLE "BlogPost" FORCE ROW LEVEL SECURITY;
