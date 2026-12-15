import { IncentivesSchemeTestCase } from './test_cases'

/**
 * Describes the sequence of events that need to be recorded in order to simulate the scenario described in an {@link IncentivesSchemeTestCase}.
 */
export interface IncentivesSchemeTestCaseSchedule {
  /**
   * The date to use for the Delius event.
   *
   * Note that this might be earlier than the `sentenceDate` given in the test case, since we may have had to make it
   * earlier than that date to handle the fact that Delius does not allow an event's date to be in the future. See
   * `sentenceDateWasAdjusted`.
   */
  sentenceDate: Temporal.PlainDate

  /**
   * Whether `sentenceDate` differs from the `sentenceDate` given in the test case.
   */
  sentenceDateWasAdjusted: boolean

  /**
   * "Transfer from another provider" adjustments to record.
   */
  timeTransferredFromAnotherProviderAdjustmentsToRecord: AdjustmentToRecord[]

  /**
   * A list of appointments which should be created ad-hoc in our service and whose outcome should be recorded as
   * "Attended – complied".
   */
  compliantAppointmentsToRecord: AppointmentToRecord[]

  /**
   * The date of an appointment that the person on probation should be recorded as having not attended, if any.
   */
  dateOfAppointmentToNotAttend?: Temporal.PlainDate

  /**
   * A date until which, at the earliest, the unpaid work project must be available.
   */
  scheduleEndDate: Temporal.PlainDate
}

export interface AdjustmentToRecord {
  date: Temporal.PlainDate
  duration: Temporal.Duration
}

export interface AppointmentToRecord {
  date: Temporal.PlainDate
  startTime: Temporal.PlainTime
  endTime: Temporal.PlainTime
}

/**
 * Calculates the sequence of events that need to be recorded in order to simulate the scenario described in an {@link IncentivesSchemeTestCase}.
 */
export function calculateScheduleForTestCase(testCase: IncentivesSchemeTestCase): IncentivesSchemeTestCaseSchedule {
  /* Constraints:
   *
   * 1. Appointments must be on or after the sentence date.
   * 2. Appointments must not be in the future.
   *
   * So, we'll record attendance at a sequence of appointments on consecutive days to make up the needed number of hours
   * worked, starting on the sentence date, and then if we need to record a non-compliance we'll record an absence the
   * day after these appointments. We will not record any appointment outcomes for today.
   */
  const appointmentsToRecordWithoutDate = calculateAppointmentsToRecord(testCase.hoursWorkedInEnglandAndWales)
  const numberOfDaysSentenceDateMustBeInPast = appointmentsToRecordWithoutDate.length + (testCase.nonCompliance ? 1 : 0)
  const sentenceDate = adjustedSentenceDate({
    testCaseSentenceDate: testCase.sentenceDate,
    minNumberOfDaysSentenceDateMustBeInPast: numberOfDaysSentenceDateMustBeInPast,
  })

  const adjustmentsToRecord: AdjustmentToRecord[] =
    testCase.transferFromAnotherAdjustmentHours > 0
      ? [
          {
            date: sentenceDate,
            duration: Temporal.Duration.from({ hours: testCase.transferFromAnotherAdjustmentHours }),
          },
        ]
      : []

  const appointmentsToRecord = appointmentsToRecordWithoutDate.map((appointmentWithoutDate, index) => ({
    ...appointmentWithoutDate,
    date: sentenceDate.add({ days: index }),
  }))

  const dateOfAppointmentToNotAttend = testCase.nonCompliance
    ? sentenceDate.add({ days: numberOfDaysSentenceDateMustBeInPast - 1 })
    : undefined

  /**
   * Constraints:
   *
   * 1. A project's availability end date must be later than its availability start date.
   * 2. In order for the project to appear in the "Choose project" dropdown in our service, it must not have ended on or
   *    before today.
   */
  const scheduleEndDate = todayInUK().add({ days: 1 })

  return {
    sentenceDate,
    sentenceDateWasAdjusted: !sentenceDate.equals(testCase.sentenceDate),
    timeTransferredFromAnotherProviderAdjustmentsToRecord: adjustmentsToRecord,
    compliantAppointmentsToRecord: appointmentsToRecord,
    dateOfAppointmentToNotAttend,
    scheduleEndDate,
  }
}

/**
 * Calculates the date to use for the Delius event given an {@link IncentiveSchemeTestCase}'s `sentenceDate`.
 *
 * Note that this might be earlier than the `sentenceDate` given in the test case, since we may have had to make it
 * earlier than that date to handle the fact that Delius does not allow an event's date to be in the future. We can
 * revisit this approach as we evolve the set of test cases, but it'll do for now.
 *
 * `minNumberOfDaysSentenceDateMustBeInPast` sets an upper bound on how recent the returned value may be. A value of 0
 * means that the returned value may be today, 1 that it may be yesterday, etc.
 */
function adjustedSentenceDate({
  testCaseSentenceDate,
  minNumberOfDaysSentenceDateMustBeInPast,
}: {
  testCaseSentenceDate: Temporal.PlainDate
  minNumberOfDaysSentenceDateMustBeInPast: number
}) {
  const latestAllowed = todayInUK().subtract({ days: minNumberOfDaysSentenceDateMustBeInPast })
  return Temporal.PlainDate.compare(latestAllowed, testCaseSentenceDate) < 0 ? latestAllowed : testCaseSentenceDate
}

/**
 * Calculates a sequence of appointments whose total duration equals `hoursToHaveWorked`.
 */
function calculateAppointmentsToRecord(hoursToHaveWorked: number): Omit<AppointmentToRecord, 'date'>[] {
  // I haven't thought through whether the algorithm below works with non-integer number of hours so let's just forbid
  // it for now
  if (!Number.isInteger(hoursToHaveWorked)) {
    throw new Error('Expected an integer hoursToHaveWorked')
  }

  // Constraint: The longest an appointment can be is 00:00 to 23:59 on a single day; appointments cannot span multiple days.

  const FULL_DAY_START_TIME = Temporal.PlainTime.from('00:00')
  const FULL_DAY_END_TIME = Temporal.PlainTime.from('23:59')
  const FULL_DAY_DURATION = FULL_DAY_START_TIME.until(FULL_DAY_END_TIME)

  const hoursToHaveWorkedDuration = Temporal.Duration.from({ hours: hoursToHaveWorked })

  // Break hoursToHaveWorked down into a number of full days (i.e. 00:00 to 23:59) and then a final non-full day.

  const fullDaysToHaveWorked = Math.floor(
    hoursToHaveWorkedDuration.total({ unit: 'second' }) / FULL_DAY_DURATION.total({ unit: 'second' }),
  )
  const durationToHaveWorkedOnNonFullDay = hoursToHaveWorkedDuration.subtract(
    Temporal.Duration.from({
      seconds: fullDaysToHaveWorked * FULL_DAY_DURATION.total({ unit: 'second' }),
    }),
  )

  // Turn fullDaysToHaveWorked and durationToHaveWorkedOnNonFullDay into a list of appointments to record.
  const result: Omit<AppointmentToRecord, 'date'>[] = []

  // First, full days...
  for (let fullDayNumber = 1; fullDayNumber <= fullDaysToHaveWorked; fullDayNumber += 1) {
    result.push({ startTime: FULL_DAY_START_TIME, endTime: FULL_DAY_END_TIME })
  }

  // ...then the remaining time.
  if (durationToHaveWorkedOnNonFullDay.sign !== 0) {
    result.push({
      startTime: FULL_DAY_START_TIME,
      endTime: FULL_DAY_START_TIME.add(durationToHaveWorkedOnNonFullDay),
    })
  }

  return result
}

/**
 * Returns the date that it is in the UK right now.
 */
function todayInUK() {
  return Temporal.Now.plainDateISO('Europe/London')
}
