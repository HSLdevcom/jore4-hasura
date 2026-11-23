DROP FUNCTION IF EXISTS route.search_for_routes(
  "query" TEXT,
  "observationDate" DATE,
  "priorities" INT[],
  "transportationModes" TEXT[],
  "typesOfLines" TEXT[],
  "onLineIds" UUID[]
);

DROP FUNCTION IF EXISTS route.search_for_lines(
  "query" TEXT,
  "observationDate" DATE,
  "priorities" INT[],
  "transportationModes" TEXT[],
  "typesOfLines" TEXT[]
);
