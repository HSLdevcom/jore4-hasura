ALTER TABLE vehicle_schedule.vehicle_schedule_frame
  ADD COLUMN user_id text NULL;
COMMENT ON COLUMN vehicle_schedule.vehicle_schedule_frame.user_id IS 'The authenticated subject (X-Hasura-User-Id) of the user who imported this frame. Set for staging frames imported from Hastus so that staging timetables are owned by and visible only to their importer. NULL for frames that have no known owner, e.g. non-staging frames.';

CREATE INDEX vehicle_schedule_frame_user_id_priority_idx
  ON vehicle_schedule.vehicle_schedule_frame (user_id, priority);
