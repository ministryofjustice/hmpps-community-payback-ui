import fs from 'fs'
import path from 'path'
import { csvRow } from '../../../utils/csv'
import PersonOnProbation from '../../../delius/personOnProbation'
import Project from '../../../delius/project'
import { IncentivesSchemeTestCase } from './test_cases'
import { IncentivesSchemeTestCaseSchedule } from './scheduling'

/**
 * Creates the output file (replacing any existing one) and writes its header row.
 */
export function writeOutputFileHeader(outputFile: string) {
  if (!fs.existsSync(path.dirname(outputFile))) {
    fs.mkdirSync(path.dirname(outputFile), { recursive: true })
  }
  fs.writeFileSync(
    outputFile,
    csvRow(['Spreadsheet row', 'CRN', 'Name', 'Sentence date', 'Project name', 'Project code', 'Rationale']),
  )
}

export function appendOutputFileRow(
  outputFile: string,
  {
    testCase,
    personOnProbation,
    schedule,
    project,
  }: {
    testCase: IncentivesSchemeTestCase
    personOnProbation: PersonOnProbation
    schedule: IncentivesSchemeTestCaseSchedule
    project: Project
  },
) {
  fs.appendFileSync(
    outputFile,
    csvRow([
      testCase.spreadsheetRowNumber,
      personOnProbation.crn,
      personOnProbation.getFullName(),
      schedule.sentenceDate.toString(),
      project.name,
      project.code,
      testCase.expectedResult.rationale,
    ]),
  )
}
