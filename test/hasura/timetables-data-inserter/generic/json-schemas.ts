import { z } from 'zod';
import { parseDate, parseDateTime } from '@util/time';
import { TypeOfLine } from 'generic/networkdb/datasets/types';
import {
  RouteDirection,
  TimetablePriority,
} from 'generic/timetablesdb/datasets/types';
import { defaultDayTypeIds } from '../day-types';

// Temporal throws a RangeError on input it cannot parse. Report that as a
// validation issue, so that bad input in a dataset is reported the same way as
// any other schema violation.
const parseTemporalValue =
  <T>(parse: (value: string) => T) =>
  (value: string, ctx: z.RefinementCtx) => {
    try {
      return parse(value);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Invalid input',
      });
      return z.NEVER;
    }
  };

// Only accept date-only strings: Temporal.PlainDate.from() would otherwise
// silently drop the time and offset of a date-time string and keep its UTC
// calendar date, which is rarely the date the caller meant.
export const dateSchema = z
  .string()
  .date()
  .transform(parseTemporalValue(parseDate));

export const dateTimeSchema = z
  .string()
  .datetime({ offset: true })
  .transform(parseTemporalValue(parseDateTime));

export const durationSchema = z
  .string()
  .transform(parseTemporalValue(Temporal.Duration.from));

export const localizedStringSchema = z
  .object({
    fi_FI: z.string(),
    sv_FI: z.string(),
  })
  .strict()
  .transform((name) => name as LocalizedString);

// Design choice: pass these enums by key value instead of the final value. Makes reading the easier.
// TODO: could this be done automagically? Should contain all possible keys of TimetablePriority.
// Currently fails with invalid keys like supposed to, but does not detect new keys.
const timetablePriorities = [
  'Standard',
  'Temporary',
  'Special',
  'Draft',
  'Staging',
] as const;

const defaultDayTypeIdKeys = [
  'MONDAY_THURSDAY',
  'MONDAY_FRIDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;

const stopPointSchema = z
  .object({
    scheduled_stop_point_label: z.string(),
    scheduled_stop_point_sequence: z.number(),
    timing_place_label: z.string().optional(),
  })
  .strict();

const journeyPatternRefSchema = z
  .object({
    journey_pattern_ref_id: z.string().guid().optional(),
    journey_pattern_id: z.string().guid().optional(),
    observation_timestamp: dateTimeSchema.optional(),
    snapshot_timestamp: dateTimeSchema.optional(),
    type_of_line: z.nativeEnum(TypeOfLine).optional(),
    route_label: z.string().optional(),
    route_direction: z.nativeEnum(RouteDirection).optional(),
    route_validity_start: dateSchema.optional(),
    route_validity_end: dateSchema.optional(),

    _stop_points: z.array(stopPointSchema).optional(),
  })
  .strict();

export const timetabledPassingTimeSchema = z
  .object({
    timetabled_passing_time_id: z.string().guid().optional(),
    arrival_time: durationSchema.nullable().optional(),
    departure_time: durationSchema.nullable().optional(),
    vehicle_journey_id: z.string().guid().optional(),
    scheduled_stop_point_in_journey_pattern_ref_id: z
      .string()
      .guid()
      .optional(),
    _scheduled_stop_point_label: z.string(),
  })
  .strict();

export const vehicleJourneySchema = z
  .object({
    vehicle_journey_id: z.string().guid().optional(),
    block_id: z.string().guid().optional(),
    journey_pattern_ref_id: z.string().guid().optional(),

    _journey_pattern_ref_name: z.string(),
    _passing_times: z.array(timetabledPassingTimeSchema).optional(),
  })
  .strict();

export const vehicleServiceBlockSchema = z
  .object({
    block_id: z.string().guid().optional(),
    vehicle_service_id: z.string().guid().optional(),

    _vehicle_journeys: z.record(z.string(), vehicleJourneySchema).optional(),
  })
  .strict();

export const vehicleServiceSchema = z
  .object({
    vehicle_service_id: z.string().guid().optional(),
    day_type_id: z
      .enum(defaultDayTypeIdKeys)
      .transform((dayTypeIdKey) => defaultDayTypeIds[dayTypeIdKey])
      .or(z.string().guid()),
    vehicle_schedule_frame_id: z.string().guid().optional(),

    _blocks: z.record(z.string(), vehicleServiceBlockSchema).optional(),
  })
  .strict();

export const vehicleScheduleFrameSchema = z
  .object({
    vehicle_schedule_frame_id: z.string().guid().optional(),
    label: z.string().optional(),
    // Note: ideally name and name_18n would be mutually exclusive, but there doesn't seem to be a way to implement that with zod.
    name: z.string().optional(),
    name_i18n: localizedStringSchema.optional(),
    validity_start: dateSchema.optional(),
    validity_end: dateSchema.optional(),
    priority: z
      .enum(timetablePriorities)
      .transform((priority) => TimetablePriority[priority])
      .optional(),
    created_at: dateTimeSchema.optional(),
    user_id: z.string().optional(),

    _vehicle_services: z.record(z.string(), vehicleServiceSchema).optional(),
  })
  .strict();

export const genericTimetablesJsonSchema = z
  .object({
    _vehicle_schedule_frames: z
      .record(z.string(), vehicleScheduleFrameSchema)
      .optional(),
    _journey_pattern_refs: z
      .record(z.string(), journeyPatternRefSchema)
      .optional(),
  })
  .strict();
