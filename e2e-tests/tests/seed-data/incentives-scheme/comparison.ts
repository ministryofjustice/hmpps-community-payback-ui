import { IncentivesSchemeTestCaseExpectedResult } from './test_cases'
import { IncentivesSchemeActualResult } from './steps'

/**
 * Whether an actual result matches one of the columns of an expected result: `true` or `false` if we were able to
 * compare them, `'N/A'` if the expected result column is "N/A", or `'Unknown'` if we don't yet know how to compare it.
 */
export type IncentivesSchemeFieldComparisonResult = boolean | 'N/A' | 'Unknown'

/**
 * For each of the "Expected result" columns of an {@link IncentivesSchemeTestCaseExpectedResult}, whether the actual
 * result matches it.
 */
export type IncentivesSchemeComparisonResult = {
  eligibleRequirement: IncentivesSchemeFieldComparisonResult
  qualifyingHours: IncentivesSchemeFieldComparisonResult
  maximumPossibleDiscountHours: IncentivesSchemeFieldComparisonResult
  earning: IncentivesSchemeFieldComparisonResult
  currentCreditHours: IncentivesSchemeFieldComparisonResult
  finalAdjustmentHours: IncentivesSchemeFieldComparisonResult
}

/**
 * What each of the statuses that our service displays means in terms of the "Eligible requirement" and "Earning"
 * columns of the expected result. A missing `earning` corresponds to "N/A" in the "Earning" column.
 */
const statusMeanings: Record<string, { eligibleRequirement: boolean; earning?: boolean }> = {
  INELIGIBLE: { eligibleRequirement: false },
  QUALIFYING: { eligibleRequirement: true, earning: true },
  DISQUALIFIED: { eligibleRequirement: true, earning: false },
  ELIGIBLE: { eligibleRequirement: true, earning: false },
}

function durationEqualsHours(duration: Temporal.Duration, expectedHours: number): boolean {
  return duration.total({ unit: 'hours' }) === expectedHours
}

/**
 * Compares the Incentives Scheme details that our service displays against the expected result from the spreadsheet.
 */
export function compareResults(
  expectedResult: IncentivesSchemeTestCaseExpectedResult,
  actualResult: IncentivesSchemeActualResult,
): IncentivesSchemeComparisonResult {
  const statusMeaning = statusMeanings[actualResult.status]
  if (statusMeaning === undefined) {
    throw new Error(`Unknown Incentives Scheme status "${actualResult.status}"`)
  }

  const eligibleRequirement = statusMeaning.eligibleRequirement === expectedResult.eligibleRequirement

  // We don't yet know how to compare the "Final adjustment" column since the API doesn't currently return it
  const finalAdjustmentHours = 'Unknown'

  if (!expectedResult.eligibleRequirement) {
    return {
      eligibleRequirement,
      qualifyingHours: 'N/A',
      maximumPossibleDiscountHours: 'N/A',
      earning: 'N/A',
      currentCreditHours: 'N/A',
      finalAdjustmentHours,
    }
  }

  return {
    eligibleRequirement,
    qualifyingHours: durationEqualsHours(actualResult.qualifyingThreshold, expectedResult.qualifyingHours),
    maximumPossibleDiscountHours: durationEqualsHours(
      actualResult.maximumDiscount,
      expectedResult.maximumPossibleDiscountHours,
    ),
    earning: statusMeaning.earning === expectedResult.earning,
    currentCreditHours: durationEqualsHours(actualResult.currentDiscount, expectedResult.currentCreditHours),
    finalAdjustmentHours,
  }
}
