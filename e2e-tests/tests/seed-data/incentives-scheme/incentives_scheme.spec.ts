import path from 'path'
import test from '../../../fixtures/test'
import signIn from '../../../steps/signIn'
import { testCases } from './test_cases'
import { calculateScheduleForTestCase } from './scheduling'
import {
  addTimeTransferredFromAnotherProviderAdjustment,
  createAppointmentAndRecordOutcome,
  createPersonOnProbationAndProjectAndRecordNonCompliance,
  getAndAnnotateActualResult,
  navigateToPersonOnProbation,
} from './steps'
import { appendOutputFileRow, readSeededTestCases, writeOutputFileHeader } from './csv'
import { loadIncentivesSchemeSeedingConfig } from './config'

const config = loadIncentivesSchemeSeedingConfig()

const outputFile = path.join(
  __dirname,
  '../../../test_results',
  config.mode === 'checkSeededData' ? 'incentives_scheme_check.csv' : 'incentives_scheme.csv',
)

if (config.mode === 'seed') {
  const { checkAfterSeeding } = config
  writeOutputFileHeader(outputFile, { includeActualResult: checkAfterSeeding })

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

          await signIn(page, deliusUser)
          await navigateToPersonOnProbation({ page, crn: personOnProbation.crn })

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

          const actualResult = checkAfterSeeding
            ? await getAndAnnotateActualResult({ page, personFullName: personOnProbation.getFullName() })
            : null

          appendOutputFileRow(outputFile, {
            testCase,
            seededTestCase: {
              spreadsheetRowNumber: testCase.spreadsheetRowNumber,
              crn: personOnProbation.crn,
              name: personOnProbation.getFullName(),
              sentenceDate: schedule.sentenceDate.toString(),
              projectName: project.name,
              projectCode: project.code,
            },
            actualResult,
          })
        },
      )
    }
  })
} else if (config.mode === 'checkSeededData') {
  const seededTestCases = readSeededTestCases(config.seededDataFile)
  writeOutputFileHeader(outputFile, { includeActualResult: true })

  test.describe('Check seeded Incentives Scheme test cases', async () => {
    for (const seededTestCase of seededTestCases) {
      const testCase = testCases.find(
        candidate => candidate.spreadsheetRowNumber === seededTestCase.spreadsheetRowNumber,
      )

      test(
        `Spreadsheet row ${seededTestCase.spreadsheetRowNumber} (${seededTestCase.crn}): ${testCase?.expectedResult.rationale ?? 'unknown test case'}`,
        { annotation: { type: 'Test case', description: JSON.stringify(testCase, null, 2) } },
        async ({ page, deliusUser }) => {
          if (!testCase) {
            throw new Error(`There is no test case for spreadsheet row ${seededTestCase.spreadsheetRowNumber}`)
          }

          await signIn(page, deliusUser)
          await navigateToPersonOnProbation({ page, crn: seededTestCase.crn })

          const actualResult = await getAndAnnotateActualResult({ page, personFullName: seededTestCase.name })

          appendOutputFileRow(outputFile, { testCase, seededTestCase, actualResult })
        },
      )
    }
  })
} else {
  test.describe('Seed Data', () => {
    test('Seed Incentives Scheme test cases (skipped)', async () => {
      test.skip(
        true,
        'Neither SEED_INCENTIVES_SCHEME_TEST_CASES is "true" nor CHECK_INCENTIVES_SCHEME_TEST_CASES_SEEDED_DATA_FILE is set',
      )
    })
  })
}
