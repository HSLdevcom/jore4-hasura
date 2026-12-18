// This spec only runs with HASURA_DATABASE_SCHEMA=hsl.
import { defaultDayTypeIds } from '../day-types';
import testDatasetJson from './example.json';
import {
  hslTimetablesJsonSchema,
  hslVehicleJourneySchema,
  hslVehicleServiceSchema,
  timezoneSchema,
} from './json-schemas';

const wrapPeriod = (lineType: Record<string, unknown>) => ({
  _substitute_operating_periods: {
    p: { _substitute_operating_day_by_line_types: { l: lineType } },
  },
});

describe('HSL timetables JSON schema', () => {
  it('parses the example dataset', () => {
    expect(hslTimetablesJsonSchema.safeParse(testDatasetJson).success).toBe(
      true,
    );
  });

  it('rejects an unknown key at the top level', () => {
    expect(
      hslTimetablesJsonSchema.safeParse({ ...testDatasetJson, unknown: 1 })
        .success,
    ).toBe(false);
  });

  it('rejects an unknown key in a vehicle journey (extended schema)', () => {
    expect(
      hslVehicleJourneySchema.safeParse({
        _journey_pattern_ref_name: 'a',
        contract_number: 'C1',
        unknown: 1,
      }).success,
    ).toBe(false);
  });

  it('accepts the HSL-only vehicle journey key', () => {
    expect(
      hslVehicleJourneySchema.safeParse({
        _journey_pattern_ref_name: 'a',
        contract_number: 'C1',
      }).success,
    ).toBe(true);
  });

  it('rejects an unknown key in a substitute operating day', () => {
    expect(
      hslTimetablesJsonSchema.safeParse(wrapPeriod({ unknown: 1 })).success,
    ).toBe(false);
  });
});

describe('HSL id fields', () => {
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
    it('is handled by substitute_operating_day_by_line_type_id', () => {
      expect(
        hslTimetablesJsonSchema.safeParse(
          wrapPeriod({ substitute_operating_day_by_line_type_id: id }),
        ).success,
      ).toBe(valid);
    });

    it('is handled by day_type_id', () => {
      expect(
        hslVehicleServiceSchema.safeParse({ day_type_id: id }).success,
      ).toBe(valid);
    });
  });

  it('maps a day type key to its id', () => {
    expect(
      hslVehicleServiceSchema.parse({ day_type_id: 'MONDAY_FRIDAY' })
        .day_type_id,
    ).toBe(defaultDayTypeIds.MONDAY_FRIDAY);
  });
});

describe('timezoneSchema', () => {
  it('accepts Europe/Helsinki', () => {
    expect(timezoneSchema.safeParse('Europe/Helsinki').success).toBe(true);
  });

  it('rejects an unknown time zone', () => {
    expect(timezoneSchema.safeParse('Not/AZone').success).toBe(false);
  });
});
