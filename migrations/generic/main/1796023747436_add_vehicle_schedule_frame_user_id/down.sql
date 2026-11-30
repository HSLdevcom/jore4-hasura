DROP INDEX timetables.vehicle_schedule_frame_user_id_priority_idx;

ALTER TABLE timetables.vehicle_schedule_frame
  DROP COLUMN user_id;
