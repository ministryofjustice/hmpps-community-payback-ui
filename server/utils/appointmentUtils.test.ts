import { ProjectTypeDto } from '../@types/shared'
import config from '../config'
import Offender from '../models/offender'
import adjustmentFactory from '../testutils/factories/adjustmentFactory'
import appointmentSummaryFactory from '../testutils/factories/appointmentSummaryFactory'
import { contactOutcomeFactory } from '../testutils/factories/contactOutcomeFactory'
import offenderFullFactory from '../testutils/factories/offenderFullFactory'
import AdjustmentUtils from './adjustmentUtils'
import AppointmentUtils from './appointmentUtils'
import DateTimeFormats from './dateTimeUtils'
import HtmlUtils from './htmlUtils'

describe('AppointmentUtils', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })
  describe('appointmentCard', () => {
    it.each([0, 300])('returns formatted appointment properties', (minutesCredited: number) => {
      const date = '12 January 2026'
      const timeCreditedParts = { hours: 3, minutes: 54 }
      const timeCredited = '3 hours 54 minutes'
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)
      jest.spyOn(DateTimeFormats, 'totalMinutesToHoursAndMinutesNumberParts').mockReturnValue(timeCreditedParts)
      jest.spyOn(DateTimeFormats, 'hoursAndMinutesToHumanReadable').mockReturnValue(timeCredited)

      const appointment = appointmentSummaryFactory.build({ minutesCredited })

      const result = AppointmentUtils.appointmentCard(appointment)

      expect(result).toEqual({
        title: '12 January 2026',
        rows: [
          { key: { text: 'Project type' }, value: { text: appointment.projectTypeName } },
          { key: { text: 'Project' }, value: { text: appointment.projectName } },
          { key: { text: 'Time credited' }, value: { text: '3 hours 54 minutes' } },
          // strictNullChecks-todo -- From initial strictNullChecks audit
          { key: { text: 'Outcome' }, value: { text: appointment.contactOutcome.name } },
          // strictNullChecks-todo -- From initial strictNullChecks audit
          { key: { text: 'Notes' }, value: { html: AppointmentUtils.formatNotesAsHtml(appointment.notes) } },
        ],
      })

      expect(DateTimeFormats.isoDateToUIDate).toHaveBeenCalledWith(appointment.date)
      expect(DateTimeFormats.totalMinutesToHoursAndMinutesNumberParts).toHaveBeenCalledWith(minutesCredited)
      expect(DateTimeFormats.hoursAndMinutesToHumanReadable).toHaveBeenCalledWith(
        timeCreditedParts.hours,
        timeCreditedParts.minutes,
      )
    })

    it('returns fallback title date if date is undefined', () => {
      jest.spyOn(DateTimeFormats, 'totalMinutesToHoursAndMinutesNumberParts').mockReturnValue({ hours: 3, minutes: 2 })
      const appointment = appointmentSummaryFactory.build({ date: undefined })

      const result = AppointmentUtils.appointmentCard(appointment)

      expect(result.title).toBe('Appointment details')
    })

    it('returns fallback outcome value if contact outcome is undefined', () => {
      jest.spyOn(DateTimeFormats, 'totalMinutesToHoursAndMinutesNumberParts').mockReturnValue({ hours: 3, minutes: 2 })
      const appointment = appointmentSummaryFactory.build({ contactOutcome: undefined })

      const result = AppointmentUtils.appointmentCard(appointment)

      expect(result.rows[3].value).toEqual({ text: 'Not entered' })
    })

    it.each([null, undefined])(
      'returns empty text if minutesCredited is null or undefined',
      // strictNullChecks-todo -- From initial strictNullChecks audit
      (minutesCredited?: number) => {
        const appointment = appointmentSummaryFactory.build({ minutesCredited })
        const result = AppointmentUtils.appointmentCard(appointment)

        expect(result.rows[2].value).toEqual({ text: '' })
      },
    )

    it('returns notes with line breaks', () => {
      jest.spyOn(DateTimeFormats, 'totalMinutesToHoursAndMinutesNumberParts').mockReturnValue({ hours: 3, minutes: 2 })
      const appointment = appointmentSummaryFactory.build({ notes: 'note 1\nnote 2\nnote 3' })

      const result = AppointmentUtils.appointmentCard(appointment)

      expect(result.rows[4].value).toEqual({ html: 'note 1<br/>note 2<br/>note 3' })
    })
  })

  describe('formatNotesAsHtml', () => {
    it('converts newline characters to <br/> tags', () => {
      const notes = 'Line 1\nLine 2\nLine 3'
      const result = AppointmentUtils.formatNotesAsHtml(notes)
      expect(result).toBe('Line 1<br/>Line 2<br/>Line 3')
    })

    it('returns undefined if notes is undefined', () => {
      const result = AppointmentUtils.formatNotesAsHtml(undefined)
      expect(result).toBeUndefined()
    })

    it('returns empty string if notes is empty', () => {
      const result = AppointmentUtils.formatNotesAsHtml('')
      expect(result).toBe('')
    })

    it('returns the same string if there are no newlines', () => {
      const notes = 'Single line note'
      const result = AppointmentUtils.formatNotesAsHtml(notes)
      expect(result).toBe('Single line note')
    })
  })

  describe('formatComplianceRatings', () => {
    it.each([
      ['EXCELLENT', 'Excellent'],
      ['GOOD', 'Good'],
      ['POOR', 'Poor'],
      ['SATISFACTORY', 'Satisfactory'],
      ['UNSATISFACTORY', 'Unsatisfactory'],
      ['NOT_APPLICABLE', 'Not applicable'],
    ])('formats %s rating as %s', (input, expected) => {
      const result = AppointmentUtils.formatComplianceRatings(
        input as 'EXCELLENT' | 'GOOD' | 'NOT_APPLICABLE' | 'POOR' | 'SATISFACTORY' | 'UNSATISFACTORY',
      )
      expect(result).toBe(expected)
    })

    it('returns undefined if rating is undefined', () => {
      const result = AppointmentUtils.formatComplianceRatings(undefined)
      expect(result).toBeUndefined()
    })
  })

  describe('getStatusColour', () => {
    it('returns teal colour when outcome is not enforceable', () => {
      const contactOutcome = contactOutcomeFactory.build({ enforceable: false, attended: true })

      const result = AppointmentUtils.getStatusColour(contactOutcome)

      expect(result).toBe('teal')
    })

    it('returns yellow colour when attended and enforceable', () => {
      const contactOutcome = contactOutcomeFactory.build({ attended: true, enforceable: true })

      const result = AppointmentUtils.getStatusColour(contactOutcome)

      expect(result).toBe('yellow')
    })

    it('returns red colour when not attended and enforceable', () => {
      const contactOutcome = contactOutcomeFactory.build({ attended: false, enforceable: true })

      const result = AppointmentUtils.getStatusColour(contactOutcome)

      expect(result).toBe('red')
    })
  })

  describe('buildTime', () => {
    describe('when travel time new feature flag is enabled', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          travelTimeNewEnabled: true,
        })
      })

      it('returns just time if there are no adjustments', () => {
        jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue('a')
        const appointmentSummary = appointmentSummaryFactory.build({
          adjustments: [],
        })
        expect(AppointmentUtils.buildTime(appointmentSummary)).toEqual('a - a')
      })
      it('returns just time if there are no travel time adjustments', () => {
        jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue('a')
        const appointmentSummary = appointmentSummaryFactory.build({
          adjustments: [adjustmentFactory.build({ reasonCode: 'ABC' })],
        })
        expect(AppointmentUtils.buildTime(appointmentSummary)).toEqual('a - a')
      })
      it('returns time and 1 hour adjustment if there is a 1 hour travel time adjustment', () => {
        jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue('a')
        const appointmentSummary = appointmentSummaryFactory.build({
          adjustments: [
            adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-1H'].duration,
            }),
          ],
        })
        expect(AppointmentUtils.buildTime(appointmentSummary)).toEqual('a - a<br>+1 hour total travel time')
      })
      it('returns time and 2 hour adjustment if there is a 2 hour travel time adjustment', () => {
        jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue('a')
        const appointmentSummary = appointmentSummaryFactory.build({
          adjustments: [
            adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-2H'].duration,
            }),
          ],
        })
        expect(AppointmentUtils.buildTime(appointmentSummary)).toEqual('a - a<br>+2 hours total travel time')
      })
    })

    describe('when travel time new feature flag is disabled', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          travelTimeNewEnabled: false,
        })
      })

      it('returns just time if there are no adjustments', () => {
        jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue('a')
        const appointmentSummary = appointmentSummaryFactory.build({
          adjustments: [],
        })
        expect(AppointmentUtils.buildTime(appointmentSummary)).toEqual('a - a')
      })
      it('returns just time if there are no travel time adjustments', () => {
        jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue('a')
        const appointmentSummary = appointmentSummaryFactory.build({
          adjustments: [adjustmentFactory.build({ reasonCode: 'ABC' })],
        })
        expect(AppointmentUtils.buildTime(appointmentSummary)).toEqual('a - a')
      })
      it('returns just time even if there are travel time adjustments', () => {
        jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue('a')
        const appointmentSummary = appointmentSummaryFactory.build({
          adjustments: [
            adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-1H'].duration,
            }),
          ],
        })
        expect(AppointmentUtils.buildTime(appointmentSummary)).toEqual('a - a')
      })
    })
  })

  describe('getStatusTag', () => {
    it('returns a tag with the given status', () => {
      const mockTag = '<span>Tag</span>'
      jest.spyOn(HtmlUtils, 'getStatusTag').mockReturnValue(mockTag)

      const contactOutcome = contactOutcomeFactory.build({ attended: true, enforceable: false })

      const result = AppointmentUtils.getStatusTag(contactOutcome)
      expect(result).toEqual(mockTag)
      expect(HtmlUtils.getStatusTag).toHaveBeenCalledWith(contactOutcome.name, 'teal', true)
    })

    it("returns a tag with a grey 'Not entered' if there is no attendance outcome", () => {
      const statusTagHtml = '<span>Not entered</span>'
      jest.spyOn(HtmlUtils, 'getStatusTag').mockReturnValue(statusTagHtml)

      const result = AppointmentUtils.getStatusTag(undefined)

      expect(HtmlUtils.getStatusTag).toHaveBeenCalledWith('Not entered', 'grey', true)
      expect(result).toEqual(statusTagHtml)
    })
  })

  describe('appointmentTypeDescriptions', () => {
    it.each([
      ['GROUP', 'Group session'],
      ['INDIVIDUAL', 'Individual placement'],
      ['INDUCTION', 'Induction'],
      ['ETE', 'Course completion'],
      ['OTHER_ETE', 'Education, training and employment (ETE) outside Community Campus'],
    ])('maps %s to its description', (group, description) => {
      expect(
        AppointmentUtils.appointmentTypeDescriptions[
          // strictNullChecks-todo -- From initial strictNullChecks audit
          group as keyof typeof AppointmentUtils.appointmentTypeDescriptions
        ],
      ).toEqual(description)
    })
  })

  describe('appointmentHeading', () => {
    it.each([
      ['GROUP', 'Group session'],
      ['INDIVIDUAL', 'Individual placement'],
      ['INDUCTION', 'Induction'],
    ])('returns a page header with the description for %s', (group, description) => {
      const heading = { title: 'John Smith', caption: 'CRN12345' }
      jest.spyOn(Offender, 'buildHeading').mockReturnValue(heading)
      const offender = offenderFullFactory.build()

      const result = AppointmentUtils.appointmentHeading(offender, group as ProjectTypeDto['group'])

      expect(Offender.buildHeading).toHaveBeenCalledWith(offender)
      expect(result).toEqual({
        ...heading,
        description: `Appointment type: ${description}`,
      })
    })

    it('returns only the offender heading when appointmentGroupType is undefined', () => {
      const heading = { title: 'John Smith', caption: 'CRN12345' }
      jest.spyOn(Offender, 'buildHeading').mockReturnValue(heading)
      const offender = offenderFullFactory.build()

      const result = AppointmentUtils.appointmentHeading(offender, undefined)

      expect(Offender.buildHeading).toHaveBeenCalledWith(offender)
      expect(result).toEqual(heading)
    })
  })

  describe('minutesRemainingOnRequirement', () => {
    it.each([
      [60, -1, 4, 55],
      [180, 30, 30, 180],
      [30, -30, 4, -4],
    ])(
      'Calculates time remaining correctly',
      (requirementMinutes: number, adjustmentMinutes: number, completedMinutes: number, expected: number) => {
        const appointmentSummary = appointmentSummaryFactory.build({
          requirementMinutes,
          adjustmentMinutes,
          completedMinutes,
        })
        expect(AppointmentUtils.minutesRemainingOnRequirement(appointmentSummary)).toBe(expected)
      },
    )
  })
})
