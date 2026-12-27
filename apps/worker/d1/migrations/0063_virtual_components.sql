CREATE TABLE virtual_components (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version>0),
  world TEXT NOT NULL,
  world_version INTEGER NOT NULL,
  source_part TEXT NOT NULL,
  component TEXT NOT NULL CHECK(json_valid(component)),
  saved TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(owner,id,version),
  FOREIGN KEY(owner,world,world_version) REFERENCES virtual_revisions(owner,world,version)
);
