import fs from 'fs'
import path from 'path'
import test from '../../../fixtures/test'
import FindAPersonPage from '../../../pages/findAPersonPage'
import signIn from '../../../steps/signIn'
import { IncentivesSchemeTestCaseExpectedResult, testCases } from './test_cases'
import { calculateScheduleForTestCase } from './scheduling'
import {
  addTimeTransferredFromAnotherProviderAdjustment,
  createAppointmentAndRecordOutcome,
  createPersonOnProbationAndProjectAndRecordNonCompliance,
  getActualResult,
  IncentivesSchemeActualResult,
} from './steps'

const seedIncentivesSchemeTestCases = process.env.SEED_INCENTIVES_SCHEME_TEST_CASES === 'true'

const outputFile = path.join(__dirname, '../../../test_results/incentives_scheme.csv')

const csvRow = (fields: (string | number | boolean)[]) =>
  `${fields.map(field => (/[",\n]/.test(String(field)) ? `"${String(field).replace(/"/g, '""')}"` : field)).join(',')}\n`

const yesNo = (value: boolean) => (value ? 'Yes' : 'No')

const hours = (duration: Temporal.Duration) => duration.total({ unit: 'hours' })

const expectedResultHeaders = [
  'Expected: Eligible requirement',
  'Expected: Qualifying hours',
  'Expected: Maximum discount',
  'Expected: Earning',
  'Expected: Current credit',
  'Expected: Final adjustment',
]

const expectedResultFields = (expectedResult: IncentivesSchemeTestCaseExpectedResult) => {
  if (!expectedResult.eligibleRequirement) {
    return [yesNo(false), 'N/A', 'N/A', 'N/A', 'N/A', 'N/A']
  }
  return [
    yesNo(true),
    expectedResult.qualifyingHours,
    expectedResult.maximumDiscountHours,
    yesNo(expectedResult.earning),
    expectedResult.currentCreditHours,
    expectedResult.finalAdjustmentHours ?? 'N/A',
  ]
}

const actualResultHeaders = [
  'Actual: Status',
  'Actual: Current discount (hours)',
  'Actual: Projected discount (hours)',
  'Actual: Qualifying threshold (hours)',
  'Actual: Qualifying time worked (hours)',
  'Actual: Total requirement (hours)',
  'Actual: Total time worked (hours)',
  'Actual: Discount percentage',
  'Actual: Maximum discount percentage',
  'Actual: Qualifying threshold percentage',
]

const actualResultFields = (actualResult: IncentivesSchemeActualResult) => [
  actualResult.status,
  hours(actualResult.currentDiscount),
  hours(actualResult.projectedDiscount),
  hours(actualResult.qualifyingThreshold),
  hours(actualResult.qualifyingTimeWorked),
  hours(actualResult.totalRequirement),
  hours(actualResult.totalTimeWorked),
  actualResult.discountPercentage,
  actualResult.maximumDiscountPercentage,
  actualResult.qualifyingThresholdPercentage,
]

if (seedIncentivesSchemeTestCases) {
  if (!fs.existsSync(path.dirname(outputFile))) {
    fs.mkdirSync(path.dirname(outputFile), { recursive: true })
  }
  fs.writeFileSync(
    outputFile,
    csvRow([
      'Spreadsheet row',
      'CRN',
      'Name',
      'Sentence date',
      'Sentence date adjusted?',
      'Project name',
      'Project code',
      ...expectedResultHeaders,
      ...actualResultHeaders,
      'Rationale',
    ]),
  )

  test.describe('Seed Incentives Scheme test cases', async () => {
    for (const testCase of testCases) {
      test(
        `Spreadsheet row ${testCase.spreadsheetRowNumber}: ${testCase.expectedResult.rationale}`,
        { annotation: { type: 'Test case', description: JSON.stringify(testCase, null, 2) } },
        async ({ page, deliusUser, team }) => {
          const schedule = calculateScheduleForTestCase(testCase)
          test.info().annotations.push({ type: 'Schedule', description: JSON.stringify(schedule, null, 2) })

          // (Note: if it turns out that recording the non-compliance before we record the transfer and the hours worked
          // — which isn't a very realistic real-life sequence of events — causes problems, then split the
          // non-compliance part out of createPersonOnProbationAndProjectAndRecordNonCompliance and put it at the end of
          // the test case instead. For now I'm just keeping all the Delius actions in a single function for
          // simplicity.)
          const { personOnProbation, project } = await createPersonOnProbationAndProjectAndRecordNonCompliance({
            page,
            team,
            testCase,
            schedule,
          })

          const homePage = await signIn(page, deliusUser)

          await homePage.findAPersonLinkLocator.click()

          const findAPersonPage = new FindAPersonPage(page)
          await findAPersonPage.expect.toBeOnThePage()
          await findAPersonPage.search.enterSearchTerm(personOnProbation.crn)
          await findAPersonPage.search.submitForm()
          await findAPersonPage.people.clickPersonLink(personOnProbation.crn)

          // Record the hours transferred from another provider
          for (const adjustmentToRecord of schedule.timeTransferredFromAnotherProviderAdjustmentsToRecord) {
            // eslint-disable-next-line no-await-in-loop -- These need to happen in serial
            await addTimeTransferredFromAnotherProviderAdjustment({
              page,
              personOnProbation,
              adjustmentToRecord,
            })
          }

          // Record the time worked
          for (const appointmentToRecord of schedule.compliantAppointmentsToRecord) {
            // eslint-disable-next-line no-await-in-loop -- These need to happen in serial
            await createAppointmentAndRecordOutcome({
              page,
              team,
              personOnProbation,
              project,
              appointmentToRecord,
            })
          }

          // TODO: Make it so that you can choose whether to seed or just test
          const actualResult = await getActualResult({ page, personOnProbation })
          test.info().annotations.push({ type: 'Actual result', description: JSON.stringify(actualResult, null, 2) })

          fs.appendFileSync(
            outputFile,
            csvRow([
              testCase.spreadsheetRowNumber,
              personOnProbation.crn,
              personOnProbation.getFullName(),
              schedule.sentenceDate.toString(),
              schedule.sentenceDateWasAdjusted,
              project.name,
              project.code,
              ...expectedResultFields(testCase.expectedResult),
              ...actualResultFields(actualResult),
              testCase.expectedResult.rationale,
            ]),
          )
        },
      )
    }
  })
} else {
  test.describe('Seed Data', () => {
    test('Seed Incentives Scheme test cases (skipped)', async () => {
      test.skip(true, 'SEED_INCENTIVES_SCHEME_TEST_CASES environment variable is not "true"')
    })
  })
}
