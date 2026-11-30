DROP INDEX vehicle_schedule.vehicle_schedule_frame_user_id_priority_idx;

ALTER TABLE vehicle_schedule.vehicle_schedule_frame
  DROP COLUMN user_id;
