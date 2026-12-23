/**
 * A test case from the [Incentives Scheme test cases spreadsheet](https://justiceuk.sharepoint.com/:x:/r/sites/CommunityPayback502/Shared%20Documents/Community%20Payback/Beta/Incentive%20Scheme/Data%20points/Incentive%20Scheme%20-%20draft%20data%20views.xlsx?d=w69f04603f4ab4736bb324a76c0321d0a&csf=1&web=1&e=lUC6s5&nav=MTVfezNFQUI1MTZCLUUwQzYtNDQxNi1BNkMzLTg3NDNDOUYxNjk0OH0).
 */
export type IncentivesSchemeTestCase = {
  /** The row number in the spreadsheet */
  spreadsheetRowNumber: number
  /** Column "Sentence date" */
  sentenceDate: Temporal.PlainDate
  /** Column "Order" */
  order: string
  /** Column "Requirement" */
  requirement: string
  /** Column "Requirement sub-type" */
  requirementSubType: string
  /** Column "Length (Hours)" */
  lengthHours: number
  /** Column "Adjustment: Transfer from Another" */
  transferFromAnotherAdjustmentHours: number
  /** Column "Hours worked (England & Wales) BEFORE scheme start" */
  hoursWorkedInEnglandAndWalesBeforeSchemeStart: number
  /** Column "Non-compliance" under "Before scheme introduction" (undefined when "N/A" in the spreadsheet) */
  nonComplianceBeforeSchemeStart?: boolean
  /** Column "Hours worked" under "After scheme introduction" */
  hoursWorkedAfterSchemeStart: number
  /** Column "Non-compliance" under "After scheme introduction" (undefined when "N/A" in the spreadsheet) */
  nonComplianceAfterSchemeStart?: boolean
  /** The columns under "Expected result" */
  expectedResult: IncentivesSchemeTestCaseExpectedResult
}

/**
 * The "Expected result" columns of an {@link IncentivesSchemeTestCase}.
 *
 * This type reflects the fact that, in the spreadsheet, all these columns are "N/A" if and only if the requirement is
 * not eligible.
 */
export type IncentivesSchemeTestCaseExpectedResult = (
  | {
      /** Column "Eligible requirement" */
      eligibleRequirement: false
    }
  | {
      /** Column "Eligible requirement" */
      eligibleRequirement: true
      /** Column "Qualifying hours" */
      qualifyingHours: number
      /** Column "Maximum possible discount" */
      maximumPossibleDiscountHours: number
      /** Column "Earning" */
      earning: boolean
      /** Column "Current credit" */
      currentCreditHours: number
      /** Column "Final adjustment" (undefined when "N/A" in the spreadsheet) */
      finalAdjustmentHours?: number
    }
) & {
  /** Column "Rationale" */
  rationale: string
}

/**
 * The test cases from the [Incentives Scheme test cases spreadsheet](https://justiceuk.sharepoint.com/:x:/r/sites/CommunityPayback502/Shared%20Documents/Community%20Payback/Beta/Incentive%20Scheme/Data%20points/Incentive%20Scheme%20-%20draft%20data%20views.xlsx?d=w69f04603f4ab4736bb324a76c0321d0a&csf=1&web=1&e=lUC6s5&nav=MTVfezNFQUI1MTZCLUUwQzYtNDQxNi1BNkMzLTg3NDNDOUYxNjk0OH0).
 */
export const testCases: IncentivesSchemeTestCase[] = [
  {
    spreadsheetRowNumber: 5,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'CJA - Youth Rehabilitation Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 0,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: false,
      rationale:
        'Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    },
  },
  {
    spreadsheetRowNumber: 6,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Youth Rehab Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 50,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 10,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: false,
      rationale:
        'Transfer. Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    },
  },
  {
    spreadsheetRowNumber: 7,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 0,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Person has worked zero hours - must complete qualifying period',
    },
  },
  {
    spreadsheetRowNumber: 8,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 20,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - not completed qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 9,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 20,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme only applies to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 10,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: true,
      currentCreditHours: 12.5,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    },
  },
  {
    spreadsheetRowNumber: 11,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 12.5,
      maximumPossibleDiscountHours: 12.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme only applies to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 12,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 70,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: true,
      currentCreditHours: 22.5,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    },
  },
  {
    spreadsheetRowNumber: 13,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 70,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumPossibleDiscountHours: 7.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme only applies to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 14,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 80,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: true,
      currentCreditHours: 27.5,
      finalAdjustmentHours: 20,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    },
  },
  {
    spreadsheetRowNumber: 15,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 80,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 5,
      maximumPossibleDiscountHours: 5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme only applies to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 16,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 95,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: true,
      currentCreditHours: 35,
      finalAdjustmentHours: 5,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    },
  },
  {
    spreadsheetRowNumber: 17,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 95,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 1.25,
      maximumPossibleDiscountHours: 1.25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme only applies to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 18,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 10,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - has not completed qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 19,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'Scottish Comm Payback (CJLA2010)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 10,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 17.5,
      maximumPossibleDiscountHours: 17.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 20,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: true,
      currentCreditHours: 15,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - completed qualifying hours and accrued discount',
    },
  },
  {
    spreadsheetRowNumber: 21,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumPossibleDiscountHours: 7.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 22,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'Scottish Comm Payback (CJLA2010)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 70,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: true,
      currentCreditHours: 25,
      finalAdjustmentHours: 10,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) -  hours complete due to retrospective discount',
    },
  },
  {
    spreadsheetRowNumber: 23,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 70,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 0,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 2.5,
      maximumPossibleDiscountHours: 2.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 26,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 0,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 10,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Person has worked 10 hours since scheme began - not completed qualifying period',
    },
  },
  {
    spreadsheetRowNumber: 27,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 0,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 10,
    nonComplianceAfterSchemeStart: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Person has worked 10 hours since scheme began - not completed qualifying period - disqualified from scheme due to non-compliance',
    },
  },
  {
    spreadsheetRowNumber: 28,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 20,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 10,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: true,
      currentCreditHours: 2.5,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - has subsequently completed qualifying hours and is now earning',
    },
  },
  {
    spreadsheetRowNumber: 29,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 20,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 40,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: true,
      currentCreditHours: 10,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme only applies to remaining hours - subsequently completed qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 30,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 20,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 60,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: true,
      currentCreditHours: 20,
      finalAdjustmentHours: 20,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme only applies to remaining hours - subsequently completed qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 31,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 28,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: true,
      currentCreditHours: 25,
      finalAdjustmentHours: 25,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - has completed requirement',
    },
  },
  {
    spreadsheetRowNumber: 32,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 28,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 12.5,
      maximumPossibleDiscountHours: 12.5,
      earning: true,
      currentCreditHours: 7.75,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - subsequently completed qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 33,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 40,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 12.5,
      maximumPossibleDiscountHours: 12.5,
      earning: true,
      currentCreditHours: 12.5,
      finalAdjustmentHours: 12.5,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - subsequently completed requirement with max credit',
    },
  },
  {
    spreadsheetRowNumber: 34,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 70,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 5,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumPossibleDiscountHours: 25,
      earning: true,
      currentCreditHours: 25,
      finalAdjustmentHours: 25,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - subsequently completed requirement with max credit',
    },
  },
  {
    spreadsheetRowNumber: 35,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 70,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 8,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumPossibleDiscountHours: 7.5,
      earning: true,
      currentCreditHours: 0.25,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - subsequently complete qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 36,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 80,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 8,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 5,
      maximumPossibleDiscountHours: 5,
      earning: true,
      currentCreditHours: 1.5,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - subsequently complete qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 37,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 95,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 4,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 1.25,
      maximumPossibleDiscountHours: 1.25,
      earning: true,
      currentCreditHours: 1,
      finalAdjustmentHours: 1.25,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - subsequently completed requirement with max credit',
    },
  },
  {
    spreadsheetRowNumber: 38,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 10,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 40,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: true,
      currentCreditHours: 15,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - subsequently completed qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 39,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'Scottish Comm Payback (CJLA2010)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 10,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 40,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 17.5,
      maximumPossibleDiscountHours: 17.5,
      earning: true,
      currentCreditHours: 11.25,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - subsequently completed qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 40,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: false,
    hoursWorkedAfterSchemeStart: 8,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumPossibleDiscountHours: 20,
      earning: true,
      currentCreditHours: 19,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - completed qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 41,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 50,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 8,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumPossibleDiscountHours: 7.5,
      earning: true,
      currentCreditHours: 0.25,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - completed qualifying hours and earning',
    },
  },
  {
    spreadsheetRowNumber: 42,
    sentenceDate: Temporal.PlainDate.from('2026-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWalesBeforeSchemeStart: 70,
    nonComplianceBeforeSchemeStart: true,
    hoursWorkedAfterSchemeStart: 7,
    nonComplianceAfterSchemeStart: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 2.5,
      maximumPossibleDiscountHours: 2.5,
      earning: true,
      currentCreditHours: 2.25,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - completed qualifying hours and earning',
    },
  },
]
