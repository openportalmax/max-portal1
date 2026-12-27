CREATE TABLE virtual_checkpoints (
  owner TEXT NOT NULL,
  world TEXT NOT NULL,
  token TEXT NOT NULL,
  base_version INTEGER NOT NULL CHECK(base_version>=0),
  scene TEXT NOT NULL CHECK(json_valid(scene)),
  updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(owner,world)
);
