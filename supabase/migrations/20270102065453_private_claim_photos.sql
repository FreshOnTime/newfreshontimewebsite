CREATE SCHEMA IF NOT EXISTS freshpick_private;
REVOKE ALL ON SCHEMA freshpick_private FROM PUBLIC, anon, authenticated;

-- Small, owner-supplied WebP previews. Position zero is the cover.
CREATE TABLE freshpick_private.claim_photos (
  prospect_id text NOT NULL REFERENCES public.discovery_prospects(id) ON DELETE CASCADE,
  position smallint NOT NULL CHECK (position BETWEEN 0 AND 8),
  alt text NOT NULL CHECK (length(trim(alt)) BETWEEN 1 AND 250),
  webp bytea NOT NULL CHECK (octet_length(webp) BETWEEN 16 AND 131072
    AND substring(webp from 1 for 4) = 'RIFF'::bytea
    AND substring(webp from 9 for 4) = 'WEBP'::bytea),
  source_note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (prospect_id, position)
);
ALTER TABLE freshpick_private.claim_photos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON freshpick_private.claim_photos FROM PUBLIC, anon, authenticated;
