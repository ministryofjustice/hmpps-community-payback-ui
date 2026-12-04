import {
  AppointmentSummaryDto,
  AttendanceDataDto,
  ContactOutcomeDto,
  OffenderDto,
  ProjectTypeDto,
} from '../@types/shared'
import { GovUkStatusTagColour, PageHeader, SummaryCard } from '../@types/user-defined'
import config from '../config'
import Offender from '../models/offender'
import AdjustmentUtils from './adjustmentUtils'
import DateTimeFormats from './dateTimeUtils'
import HtmlUtils from './htmlUtils'
import { properCase } from './utils'

export default class AppointmentUtils {
  static appointmentCard(appointment: AppointmentSummaryDto): SummaryCard {
    const timeCreditedText = AppointmentUtils.timeCreditedText(appointment)

    return {
      title: appointment.date ? DateTimeFormats.isoDateToUIDate(appointment.date) : 'Appointment details',
      rows: [
        {
          key: {
            text: 'Project type',
          },
          value: {
            text: appointment.projectTypeName,
          },
        },
        {
          key: {
            text: 'Project',
          },
          value: {
            text: appointment.projectName,
          },
        },
        {
          key: {
            text: 'Time credited',
          },
          value: {
            text: timeCreditedText,
          },
        },
        {
          key: {
            text: 'Outcome',
          },
          value: {
            text: appointment.contactOutcome?.name || 'Not entered',
          },
        },
        {
          key: {
            text: 'Notes',
          },
          value: {
            // strictNullChecks-todo -- From initial strictNullChecks audit
            html: AppointmentUtils.formatNotesAsHtml(appointment.notes),
          },
        },
      ],
    }
  }

  static formatNotesAsHtml(notes?: string): string | undefined {
    return notes?.split('\n').join('<br/>')
  }

  static formatComplianceRatings(
    rating?: AttendanceDataDto['workQuality'] | AttendanceDataDto['behaviour'],
  ): string | undefined {
    if (!rating) {
      return undefined
    }
    const ratingWithProperCasing = properCase(rating)
    const ratingSubstrings = ratingWithProperCasing.split('_')
    return ratingSubstrings.length > 1 ? `${ratingSubstrings[0]} ${ratingSubstrings[1]}` : ratingSubstrings[0]
  }

  static getStatusColour(contactOutcome?: ContactOutcomeDto): GovUkStatusTagColour {
    if (!contactOutcome) {
      return 'grey'
    }
    // Attended & complied or acceptable absence
    if (!contactOutcome.enforceable) {
      return 'teal'
    }

    // Attended & did not comply
    if (contactOutcome.attended) {
      return 'yellow'
    }

    // Unexpected absence
    return 'red'
  }

  private static timeCreditedText(appointment: AppointmentSummaryDto): string {
    if (appointment.minutesCredited === null || appointment.minutesCredited === undefined) {
      return ''
    }

    const timeCreditedObj = DateTimeFormats.totalMinutesToHoursAndMinutesNumberParts(appointment.minutesCredited)
    const timeCreditedText = DateTimeFormats.hoursAndMinutesToHumanReadable(
      timeCreditedObj.hours,
      timeCreditedObj.minutes,
    )
    return timeCreditedText
  }

  static buildTime(appointment: AppointmentSummaryDto) {
    const time = DateTimeFormats.timePeriod(appointment.startTime, appointment.endTime)

    if (!config.featureFlags.travelTimeNewEnabled) {
      return time
    }

    const travelTimeAdjustment = AdjustmentUtils.getTravelTimeAdjustmentFromAppointment(appointment)
    let adjustmentText = ''
    if (travelTimeAdjustment) {
      adjustmentText += `<br>+${AdjustmentUtils.getTravelTimeAdjustmentText(travelTimeAdjustment)} total travel time`
    }

    return time + adjustmentText
  }

  static getStatusTag(contactOutcome?: ContactOutcomeDto) {
    const text = contactOutcome?.name || 'Not entered'
    return HtmlUtils.getStatusTag(text, AppointmentUtils.getStatusColour(contactOutcome), true)
  }

  // strictNullChecks-todo -- From initial strictNullChecks audit
  static appointmentTypeDescriptions: Record<ProjectTypeDto['group'], string> = {
    GROUP: 'Group session',
    INDIVIDUAL: 'Individual placement',
    INDUCTION: 'Induction',
    ETE: 'Course completion',
    OTHER_ETE: 'Education, training and employment (ETE) outside Community Campus',
  }

  static appointmentHeading(
    offender: OffenderDto,
    appointmentGroupType: ProjectTypeDto['group'] | undefined,
  ): PageHeader {
    if (!appointmentGroupType) {
      return Offender.buildHeading(offender)
    }

    return {
      ...Offender.buildHeading(offender),
      description: `Appointment type: ${AppointmentUtils.appointmentTypeDescriptions[appointmentGroupType]}`,
    }
  }

  static minutesRemainingOnRequirement(appointment: AppointmentSummaryDto) {
    const currentTimeOnOrder = appointment.requirementMinutes + appointment.adjustmentMinutes
    return currentTimeOnOrder - appointment.completedMinutes
  }
}
