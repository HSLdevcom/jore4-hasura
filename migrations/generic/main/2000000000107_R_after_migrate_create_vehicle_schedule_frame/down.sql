-- Need to drop manually even if this would be dropped in a repeatable migration:
-- this depends on an internal function from non-repeatable migrations,
-- so if this constraint is not dropped here it will break migration tests.
ALTER TABLE timetables.vehicle_schedule_frame
  DROP CONSTRAINT one_day_validity_priorities
