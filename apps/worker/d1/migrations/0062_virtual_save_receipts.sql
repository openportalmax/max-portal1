ALTER TABLE virtual_revisions ADD COLUMN save_key TEXT;

CREATE UNIQUE INDEX virtual_save_key
ON virtual_revisions(owner, world, save_key)
WHERE save_key IS NOT NULL;
