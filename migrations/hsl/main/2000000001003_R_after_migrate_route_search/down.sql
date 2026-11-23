DROP FUNCTION IF EXISTS network.search_for_routes(
  "query" TEXT,
  "observationDate" DATE,
  "priorities" INT[],
  "transportationModes" TEXT[],
  "typesOfLines" TEXT[],
  "onLineIds" UUID[]
);
