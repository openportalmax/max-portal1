CREATE TABLE virtual_revisions (
 owner TEXT NOT NULL,
 world TEXT NOT NULL,
 version INTEGER NOT NULL CHECK(version>0),
 scene TEXT NOT NULL CHECK(json_valid(scene)),
 saved TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(owner,world,version)
);
