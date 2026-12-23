/**
 * Describes what the Incentives Scheme seed data spec should do. One of:
 *
 * - nothing (the default); or
 * - seed the test cases, optionally then checking the Incentives Scheme details that our service displays for them; or
 * - check test cases that were seeded by a previous run, listed in the CSV file that that run output
 */
export type IncentivesSchemeSeedingConfig =
  | {
      mode: 'disabled'
    }
  | {
      mode: 'seed'
      /** From `CHECK_INCENTIVES_SCHEME_TEST_CASES_WHEN_SEEDING` */
      checkAfterSeeding: boolean
    }
  | {
      mode: 'checkSeededData'
      /**
       * From `CHECK_INCENTIVES_SCHEME_TEST_CASES_SEEDED_DATA_FILE`; the path to a CSV file previously output by seeding
       * the test cases (i.e. a copy of `test_results/incentives_scheme.csv`)
       */
      seededDataFile: string
    }

/**
 * Reads the {@link IncentivesSchemeSeedingConfig} from environment variables.
 */
export function loadIncentivesSchemeSeedingConfig(): IncentivesSchemeSeedingConfig {
  const seed = process.env.SEED_INCENTIVES_SCHEME_TEST_CASES === 'true'
  const checkWhenSeeding = process.env.CHECK_INCENTIVES_SCHEME_TEST_CASES_WHEN_SEEDING === 'true'
  const seededDataFile = process.env.CHECK_INCENTIVES_SCHEME_TEST_CASES_SEEDED_DATA_FILE

  if (seed && seededDataFile) {
    throw new Error(
      'SEED_INCENTIVES_SCHEME_TEST_CASES and CHECK_INCENTIVES_SCHEME_TEST_CASES_SEEDED_DATA_FILE cannot be used together',
    )
  }

  if (checkWhenSeeding && !seed) {
    throw new Error(
      'CHECK_INCENTIVES_SCHEME_TEST_CASES_WHEN_SEEDING can only be used together with SEED_INCENTIVES_SCHEME_TEST_CASES',
    )
  }

  if (seed) {
    return { mode: 'seed', checkAfterSeeding: checkWhenSeeding }
  }

  if (seededDataFile) {
    return { mode: 'checkSeededData', seededDataFile }
  }

  return { mode: 'disabled' }
}
