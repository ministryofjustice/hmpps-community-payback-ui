import config from '../config'

// Messages for validation issue codes returned by the API. A {placeholder} is replaced with the value of the same key
// in the issue's data, formatted by apiIssueMessages.ts
export const apiIssueMessageTemplates: Record<string, string> = {
  // A getter so the flag is read when the message is built. Without the flag this is shown as an error the user can't
  // continue past
  get CREDITED_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME() {
    return config.featureFlags.creditExcessHoursEnabled
      ? 'You have entered more hours than this person has left. Check this is correct before continuing.'
      : 'You have entered more hours than this person has left'
  },
  CREDITED_ETE_TIME_EXCEEDS_REMAINING_ETE_TIME:
    'Credited time of {timeToCredit} exceeds the remaining allowed ETE time of {remainingEteTime}',
  // Returned with a successful update, because the appointment is saved even when travel time can't be added
  TRAVEL_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME:
    'Travel time was not added because it is more than the hours left on the requirement',
  AUTOMATED_TRAVEL_TIME_FAILED:
    'Travel time could not be updated. Check the travel time adjustment and correct it manually if needed',
  UNKNOWN_PROJECT_CODE: "Project not found for ID '{code}'",
  COULD_NOT_FIND_UNPAID_WORK_DETAILS:
    'Cannot find unpaid work details for CRN {crn} and event number {deliusEventNumber}',
  APPOINTMENT_DATE_IS_NOT_BEFORE_END_OF_PROJECT:
    'Appointment date of {date} must be before project end date {projectEndDateExclusive}',
  APPOINTMENT_DATE_IS_BEFORE_SENTENCE_DATE:
    'Appointment date of {date} must be on or after sentence date of {sentenceDate}',
  PROJECT_NOT_AVAILABLE_ON_REQUESTED_DAY_OF_WEEK:
    'Project is not available on {requestedDayOfWeek}. Available days are {availableDays}',
  UNKNOWN_CONTACT_OUTCOME: "Contact outcome not found for code '{code}'",
  PAST_APPOINTMENT_REQUIRES_CONTACT_OUTCOME: 'As the appointment is now complete a contact outcome is required',
  FUTURE_APPOINTMENT_ONLY_ALLOWS_ACCEPTABLE_ABSENCE_OUTCOMES:
    'As the appointment is in the future only acceptable absence outcomes can be recorded',
  ATTENDED_CONTACT_OUTCOME_REQUIRES_ATTENDANCE_DATA:
    'Attendance data is required for contact outcomes that indicate attendance',
  END_TIME_NOT_AFTER_START_TIME: 'End time {endTime} must be after start time {startTime}',
  PENALTY_DURATION_EXCEEDS_APPOINTMENT_DURATION:
    'Penalty duration of {penaltyDuration} is greater than appointment duration of {appointmentDuration}',
  NOTES_TOO_LONG: 'Notes must be fewer than 4000 characters',
  UNKNOWN_PICKUP_LOCATION: "Pick up location not found for team '{projectTeamCode}' and code '{locationCode}'",
  APPOINTMENT_IS_SENSITIVE: 'This appointment has previously been marked as sensitive so this cannot be changed',
  EXCEEDS_REMAINING_REQUIREMENT_TIME: 'You have entered more hours than are remaining',
  UNKNOWN_ADJUSTMENT_REASON: "Adjustment reason not found for ID '{id}'",
  ADJUSTMENT_REASON_NEEDS_APPOINTMENT_ID: "Adjustment reason '{reasonName}' needs an appointment ID",
  UNKNOWN_APPOINTMENT: "Appointment not found for ID '{id}'",
  ADJUSTMENT_REASON_DOES_NOT_SUPPORT_APPOINTMENTS:
    "Adjustment reason '{reasonName}' does not support linking to appointments",
  EXCEEDS_MAXIMUM_ALLOWED_TIME:
    "Requested adjustment of {requestedMinutes} exceeds the maximum allowed time of {maxMinutesAllowed} for adjustment reason '{reasonName}'",
  ADJUSTMENT_DATE_IS_IN_FUTURE: 'Adjustment date must not be in the future',
  ADJUSTMENT_DATE_IS_BEFORE_SENTENCE_DATE: 'Adjustment date must not be before the sentence date',
}

export const unknownApiIssueMessageTemplate = "An unknown validation error with code '{issueCode}' occurred"
