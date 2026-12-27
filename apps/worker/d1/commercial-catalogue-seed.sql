-- LOCAL ONLY. Source: docs/catalogue/MAX-COMMERCIAL-CATALOGUE.md release 0.1,
-- openportalmax/max-portal1 commit 75bbb5d3f3d4079084600c26cfe23e9417d3d439.
-- Seed via npm run seed:commercial-catalogue:local; Wrangler batches this file atomically.
CREATE TABLE commercial_catalogue_seed (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL,
  release_type TEXT NOT NULL, division_id TEXT NOT NULL
);
INSERT INTO commercial_catalogue_seed VALUES
 ('commercial-catalogue-max-geos','MAX-GEOS Intelligence','Candidate, not yet qualified. Proposed commissioned geospatial intelligence report with an agreed scope, geographic analysis, sources, findings, maps where appropriate, and recommendations. Proposed quote depends on scope and cost validation.','app','max-apps'),
 ('commercial-catalogue-max-icv-fixer','MAX-ICV FIXER','Candidate, not yet qualified. Proposed quote-based ICV assessment and remediation engagement covering a baseline assessment, defects, authorised corrections, and a verification report.','app','max-apps'),
 ('commercial-catalogue-max-icv-integration','MAX-ICV WIDGET / SDK / API','Candidate, not yet qualified. Proposed integration access to qualified ICV capabilities via API or SDK, subject to implementation. Licensing or usage-based pricing is proposed.','framework','max-apps'),
 ('commercial-catalogue-max-chess','MAX-CHESS','Supporting portfolio: recover and qualify.','game','max-games'),
 ('commercial-catalogue-my-gm-journey','MY GM JOURNEY','Supporting portfolio: recover and qualify.','game','max-games'),
 ('commercial-catalogue-max-creators-studio','MAX-CREATORS STUDIO','Supporting portfolio: future qualification.','app','max-apps');

-- Refuse collisions rather than attaching a preview to an existing product,
-- release, creator, offer or published listing with the same key.
CREATE TABLE commercial_catalogue_seed_guard (
  ok INTEGER CONSTRAINT conflicting_commercial_catalogue_records CHECK(ok=1)
);
INSERT INTO commercial_catalogue_seed_guard
SELECT 0 WHERE EXISTS (
  SELECT 1 FROM marketplace_creators WHERE (id='commercial-catalogue' OR slug='commercial-catalogue')
    AND NOT (id='commercial-catalogue' AND slug='commercial-catalogue' AND name='MAX-COMMERCE'
      AND bio='Commercial catalogue qualification register, release 0.1.')
) OR EXISTS (
  SELECT 1 FROM products p JOIN commercial_catalogue_seed s ON s.id=p.id
    WHERE NOT (p.name=s.title AND p.description=s.summary AND p.stage='Idea' AND p.division_id=s.division_id)
) OR EXISTS (
  SELECT 1 FROM marketplace_releases r JOIN commercial_catalogue_seed s ON s.id=r.id OR s.id=r.slug OR s.id=r.product_id
    WHERE NOT (r.id=s.id AND r.slug=s.id AND r.product_id=s.id AND r.title=s.title AND r.summary=s.summary
      AND r.type=s.release_type AND r.creator_id='commercial-catalogue' AND r.price_minor=0 AND r.currency='USD'
      AND r.artifact='local-commercial-catalogue:v0.1' AND r.digest='' AND r.download_ref=''
      AND r.published_at='9999-12-31 23:59:59' AND r.withdrawn_at IS NULL)
) OR EXISTS (
  SELECT 1 FROM marketplace_offers o JOIN commercial_catalogue_seed s ON s.id=o.id OR s.id=o.release_id
    WHERE NOT (o.id=s.id AND o.release_id=s.id AND o.qualification='preview_only')
) OR EXISTS (
  SELECT 1 FROM marketplace_listing_revisions r JOIN commercial_catalogue_seed s ON s.id=r.listing_id
);

INSERT INTO marketplace_creators(id,slug,name,bio)
VALUES ('commercial-catalogue','commercial-catalogue','MAX-COMMERCE','Commercial catalogue qualification register, release 0.1.')
ON CONFLICT(id) DO NOTHING;
INSERT INTO products(id,name,description,stage,division_id)
SELECT id,title,summary,'Idea',division_id FROM commercial_catalogue_seed WHERE true
ON CONFLICT(id) DO NOTHING;
-- Required price and currency columns carry inert values; the API marks the
-- entries as preview so the UI does not show a price. No delivery ref exists.
INSERT INTO marketplace_releases(id,product_id,slug,title,summary,type,creator_id,price_minor,currency,artifact,digest,download_ref,published_at)
SELECT id,id,id,title,summary,release_type,'commercial-catalogue',0,'USD','local-commercial-catalogue:v0.1','','','9999-12-31 23:59:59'
FROM commercial_catalogue_seed WHERE true ON CONFLICT(id) DO NOTHING;
INSERT INTO marketplace_offers(id,release_id,qualification,starts_at,ends_at)
SELECT id,id,'preview_only',0,1 FROM commercial_catalogue_seed WHERE true ON CONFLICT(id) DO NOTHING;

DROP TABLE commercial_catalogue_seed_guard;
DROP TABLE commercial_catalogue_seed;
