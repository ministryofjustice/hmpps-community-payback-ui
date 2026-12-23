import { IncentivesSchemeTestCase } from './test_cases'

/**
 * The date that we expect the API to be using for the Incentives Scheme start date (a temporary value in place of the
 * real scheme start date of 4 May 2027). We need to know this here since we have test cases that require certain events
 * to happen before or after this date.
 *
 * We've hardcoded this here for now but it might be added to the API in the future.
 */
const SCHEME_START_DATE = Temporal.PlainDate.from('2026-12-15')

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
   * "Transfer from another provider" adjustments to record.
   */
  timeTransferredFromAnotherProviderAdjustmentsToRecord: AdjustmentToRecord[]

  /**
   * A list of appointments which should be created ad-hoc in our service and whose outcome should be recorded as
   * "Attended – complied".
   */
  compliantAppointmentsToRecord: AppointmentToRecord[]

  /**
   * The dates of appointments that the person on probation should be recorded as having not attended, if any.
   */
  datesOfAppointmentsToNotAttend: Temporal.PlainDate[]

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
   * So, for the hours worked before the Incentives Scheme start date, we'll record attendance at a sequence of
   * appointments on consecutive days to make up the needed number of hours worked, starting on the sentence date, and
   * then if we need to record a non-compliance before the scheme start date we'll record an absence the day after these
   * appointments.
   *
   * Similarly, for the hours after the Incentives Scheme start date, we'll record attendance at a sequence of
   * appointments on consecutive days to make up the needed number of hours worked, starting the day after the scheme
   * start date, and then if we need to record a non-compliance after the scheme start date we'll record an absence the
   * day after these appointments.
   *
   * We will not record any appointment outcomes for today.
   */

  // Schedule the appointments that the person on probation will attend before the Incentives Scheme start date.
  const {
    appointments: appointmentsToRecordBeforeSchemeStart,
    dayAfter: dayAfterAppointmentsToRecordBeforeSchemeStart,
  } = calculateAppointmentsToRecord({
    hoursToHaveWorked: testCase.hoursWorkedInEnglandAndWalesBeforeSchemeStart,
    startingOn: testCase.sentenceDate,
  })

  // Validate that these appointments are indeed before the Incentives Scheme start date.
  for (const appointment of appointmentsToRecordBeforeSchemeStart) {
    if (Temporal.PlainDate.compare(appointment.date, SCHEME_START_DATE) !== -1) {
      throw new Error(
        `Compliant appointment with date ${appointment.date} is meant to be before scheme start date ${SCHEME_START_DATE}`,
      )
    }
  }

  // Schedule the appointments that the person on probation will attend after the Incentives Scheme start date.
  const { appointments: appointmentsToRecordAfterSchemeStart, dayAfter: dayAfterAppointmentsToRecordAfterSchemeStart } =
    calculateAppointmentsToRecord({
      hoursToHaveWorked: testCase.hoursWorkedAfterSchemeStart,
      startingOn: SCHEME_START_DATE.add({ days: 1 }),
    })

  const compliantAppointmentsToRecord = [
    ...appointmentsToRecordBeforeSchemeStart,
    ...appointmentsToRecordAfterSchemeStart,
  ]

  // Schedule the adjustment for the transferred hours.
  const adjustmentsToRecord: AdjustmentToRecord[] =
    testCase.transferFromAnotherAdjustmentHours > 0
      ? [
          {
            date: testCase.sentenceDate,
            duration: Temporal.Duration.from({ hours: testCase.transferFromAnotherAdjustmentHours }),
          },
        ]
      : []

  // Schedule the appointments that the person on probation will not attend.
  const datesOfAppointmentsToNotAttend: Temporal.PlainDate[] = []
  if (testCase.nonComplianceBeforeSchemeStart) {
    // Validate that this appointment is indeed before the Incentives Scheme start date.
    if (Temporal.PlainDate.compare(dayAfterAppointmentsToRecordBeforeSchemeStart, SCHEME_START_DATE) !== -1) {
      throw new Error(
        `Non-compliant appointment with date ${dayAfterAppointmentsToRecordBeforeSchemeStart} is meant to be before scheme start date ${SCHEME_START_DATE}`,
      )
    }

    datesOfAppointmentsToNotAttend.push(dayAfterAppointmentsToRecordBeforeSchemeStart)
  }
  if (testCase.nonComplianceAfterSchemeStart) {
    datesOfAppointmentsToNotAttend.push(dayAfterAppointmentsToRecordAfterSchemeStart)
  }

  /**
   * Constraints:
   *
   * 1. A project's availability end date must be later than its availability start date.
   * 2. In order for the project to appear in the "Choose project" dropdown in our service, it must not have ended on or
   *    before today.
   */
  const scheduleEndDate = todayInUK().add({ days: 1 })

  // Validate that all of the appointments are before today.
  const allAppointmentDates = [
    ...compliantAppointmentsToRecord.map(appointment => appointment.date),
    ...datesOfAppointmentsToNotAttend,
  ]
  for (const appointmentDate of allAppointmentDates) {
    if (Temporal.PlainDate.compare(appointmentDate, todayInUK()) !== -1) {
      throw new Error(
        `Appointment with date ${dayAfterAppointmentsToRecordBeforeSchemeStart} is meant to be before today`,
      )
    }
  }

  return {
    sentenceDate: testCase.sentenceDate,
    timeTransferredFromAnotherProviderAdjustmentsToRecord: adjustmentsToRecord,
    compliantAppointmentsToRecord,
    datesOfAppointmentsToNotAttend,
    scheduleEndDate,
  }
}

/**
 * The result of {@link calculateAppointmentsToRecord}.
 */
interface CalculatedAppointments {
  /**
   * The appointments to record.
   */
  appointments: AppointmentToRecord[]
  /**
   * The day after the last appointment in `appointments`, or `startingOn` if there are no appointments.
   */
  dayAfter: Temporal.PlainDate
}

/**
 * Calculates a sequence of appointments, one per day, whose total duration equals `hoursToHaveWorked`, the first
 * appointment being on `startingOn`.
 */
function calculateAppointmentsToRecord({
  hoursToHaveWorked,
  startingOn,
}: {
  hoursToHaveWorked: number
  startingOn: Temporal.PlainDate
}): CalculatedAppointments {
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
  const appointmentsWithoutDate: Omit<AppointmentToRecord, 'date'>[] = []

  // First, full days...
  for (let fullDayNumber = 1; fullDayNumber <= fullDaysToHaveWorked; fullDayNumber += 1) {
    appointmentsWithoutDate.push({ startTime: FULL_DAY_START_TIME, endTime: FULL_DAY_END_TIME })
  }

  // ...then the remaining time.
  if (durationToHaveWorkedOnNonFullDay.sign !== 0) {
    appointmentsWithoutDate.push({
      startTime: FULL_DAY_START_TIME,
      endTime: FULL_DAY_START_TIME.add(durationToHaveWorkedOnNonFullDay),
    })
  }

  const appointments = appointmentsWithoutDate.map((appointmentWithoutDate, index) => ({
    ...appointmentWithoutDate,
    date: startingOn.add({ days: index }),
  }))

  return { appointments, dayAfter: startingOn.add({ days: appointments.length }) }
}

/**
 * Returns the date that it is in the UK right now.
 */
function todayInUK() {
  return Temporal.Now.plainDateISO('Europe/London')
}
