CREATE OR REPLACE FUNCTION network.search_for_routes(
  "query" TEXT,
  "observationDate" DATE,
  "priorities" INT[] DEFAULT NULL,
  "transportationModes" TEXT[] DEFAULT NULL,
  "typesOfLines" TEXT[] DEFAULT NULL,
  "onLineIds" UUID[] DEFAULT NULL
) RETURNS SETOF network.route_search
LANGUAGE sql STABLE AS $$
  WITH filtered_routes AS (
    SELECT DISTINCT ON (unique_label, direction) route_id
    FROM network.route
    INNER JOIN network.line ON line.line_id = route.on_line_id
    WHERE (query IS NULL OR unique_label ILIKE query)
      AND (array_length(priorities, 1) IS NULL OR route.priority = ANY (priorities))
      AND route.validity_start <= "observationDate"
      AND (route.validity_end IS NULL OR route.validity_end >= "observationDate")
      AND (array_length("transportationModes", 1) IS NULL OR line.primary_vehicle_mode = ANY("transportationModes"))
      AND (array_length("typesOfLines", 1)        IS NULL OR line.type_of_line         = ANY("typesOfLines"))
      AND (array_length("onLineIds", 1)           IS NULL OR route.on_line_id          = ANY("onLineIds"))
    ORDER BY unique_label, direction, route.priority DESC
  )
  SELECT route_search.*
  FROM network.route_search
  WHERE route_id IN (SELECT route_id FROM filtered_routes)
$$;




CREATE OR REPLACE FUNCTION network.search_for_lines(
  "query" TEXT,
  "observationDate" DATE,
  "priorities" INT[] DEFAULT NULL,
  "transportationModes" TEXT[] DEFAULT NULL,
  "typesOfLines" TEXT[] DEFAULT NULL
) RETURNS SETOF network.line_search
LANGUAGE sql STABLE AS $$
  WITH filtered_lines AS (
    SELECT DISTINCT ON (line.label) line_id
    FROM network.line
    WHERE (query IS NULL OR label ILIKE query)
      AND (array_length(priorities, 1) IS NULL OR line.priority = ANY (priorities))
      AND (line.validity_start <= "observationDate")
      AND (line.validity_end IS NULL OR line.validity_end >= "observationDate")
      AND (array_length("transportationModes", 1) IS NULL OR line.primary_vehicle_mode = ANY("transportationModes"))
      AND (array_length("typesOfLines", 1)        IS NULL OR line.type_of_line         = ANY("typesOfLines"))
    ORDER BY label, priority DESC
  )
  SELECT *
  FROM network.line_search
  WHERE line_id IN (SELECT line_id FROM filtered_lines)
$$;
