import { TimetablePriority } from 'generic/timetablesdb/datasets/types';
import { defaultDayTypeIds } from '../day-types';
import testDatasetJson from './example.json';
import {
  dateSchema,
  dateTimeSchema,
  durationSchema,
  genericTimetablesJsonSchema,
  timetabledPassingTimeSchema,
  vehicleJourneySchema,
  vehicleScheduleFrameSchema,
  vehicleServiceSchema,
} from './json-schemas';

describe('Temporal JSON schemas', () => {
  it('parses dates', () => {
    expect(dateSchema.parse('2023-01-02')).toEqual(
      Temporal.PlainDate.from('2023-01-02'),
    );
  });

  it('rejects date times as dates instead of silently dropping their offset', () => {
    expect(dateSchema.safeParse('2023-01-02T23:00:00Z').success).toBe(false);
  });

  it('parses offset date times in the Helsinki time zone', () => {
    expect(dateTimeSchema.parse('2023-07-01T00:00:00Z')).toEqual(
      Temporal.ZonedDateTime.from('2023-07-01T03:00:00+03:00[Europe/Helsinki]'),
    );
  });

  it('parses valid durations', () => {
    expect(durationSchema.parse('PT7H55M')).toEqual(
      Temporal.Duration.from('PT7H55M'),
    );
  });

  it('reports invalid durations as validation errors', () => {
    expect(durationSchema.safeParse('not-a-duration').success).toBe(false);
  });
});

describe('Date time strictness', () => {
  it.each([
    '2021-01-01T02:34:56.789+02:00',
    '2023-07-01T00:00:00Z',
    '2023-07-01T00:00:00+00:00',
  ])('accepts %s', (value) => {
    expect(dateTimeSchema.safeParse(value).success).toBe(true);
  });

  it('rejects a date time without an offset', () => {
    expect(dateTimeSchema.safeParse('2023-07-01T00:00:00').success).toBe(false);
  });

  // zod 4's datetime check requires seconds and a colon in the offset.
  it('rejects a date time without seconds', () => {
    expect(dateTimeSchema.safeParse('2023-07-01T00:00Z').success).toBe(false);
  });

  it('rejects an offset without a colon', () => {
    expect(dateTimeSchema.safeParse('2023-07-01T00:00:00+0300').success).toBe(
      false,
    );
  });
});

describe('Generic timetables JSON schema', () => {
  it('parses the example dataset', () => {
    expect(genericTimetablesJsonSchema.safeParse(testDatasetJson).success).toBe(
      true,
    );
  });

  it('rejects an unknown key at the top level', () => {
    expect(
      genericTimetablesJsonSchema.safeParse({ ...testDatasetJson, unknown: 1 })
        .success,
    ).toBe(false);
  });

  it('rejects an unknown key in a nested object', () => {
    expect(
      vehicleJourneySchema.safeParse({
        _journey_pattern_ref_name: 'a',
        unknown: 1,
      }).success,
    ).toBe(false);
  });
});

describe('Generic id fields', () => {
  const ids = [
    ['database UUID', '38853b0d-ec36-4110-b4bc-f53218c6cdcd', true],
    ['upper case UUID', '38853B0D-EC36-4110-B4BC-F53218C6CDCD', true],
    [
      'non-RFC version and variant',
      '00000000-0000-0000-0000-000000000001',
      true,
    ],
    ['non-UUID', 'abc', false],
  ] as const;

  describe.each(ids)('%s', (_name, id, valid) => {
    it('is handled by a plain id field', () => {
      expect(
        vehicleJourneySchema.safeParse({
          vehicle_journey_id: id,
          _journey_pattern_ref_name: 'a',
        }).success,
      ).toBe(valid);
      expect(
        timetabledPassingTimeSchema.safeParse({
          timetabled_passing_time_id: id,
          _scheduled_stop_point_label: 'H1',
        }).success,
      ).toBe(valid);
    });

    it('is handled by day_type_id', () => {
      const result = vehicleServiceSchema.safeParse({ day_type_id: id });
      expect(result.success).toBe(valid);
      expect(result.data?.day_type_id).toBe(valid ? id : undefined);
    });
  });
});

describe('Generic day type, priority and records', () => {
  it('maps a day type key to its id', () => {
    expect(
      vehicleServiceSchema.parse({ day_type_id: 'MONDAY_FRIDAY' }).day_type_id,
    ).toBe(defaultDayTypeIds.MONDAY_FRIDAY);
  });

  it('maps a priority key to its enum value', () => {
    expect(
      vehicleScheduleFrameSchema.parse({ priority: 'Standard' }).priority,
    ).toBe(TimetablePriority.Standard);
  });

  it('rejects an unknown priority key', () => {
    expect(
      vehicleScheduleFrameSchema.safeParse({ priority: 'Nope' }).success,
    ).toBe(false);
  });

  it('keeps both keys of a record', () => {
    const parsed = vehicleScheduleFrameSchema.parse({
      _vehicle_services: {
        one: { day_type_id: 'MONDAY' },
        two: { day_type_id: 'SUNDAY' },
      },
    });
    expect(Object.keys(parsed._vehicle_services ?? {})).toEqual(['one', 'two']);
  });
});
