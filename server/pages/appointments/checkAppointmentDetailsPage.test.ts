import { AppointmentDocumentDto, AppointmentDto, ProjectTypeDto } from '../../@types/shared'
import paths from '../../paths'
import appointmentFactory from '../../testutils/factories/appointmentFactory'
import DateTimeFormats from '../../utils/dateTimeUtils'
import SessionUtils from '../../utils/sessionUtils'
import CheckAppointmentDetailsPage from './checkAppointmentDetailsPage'
import * as Utils from '../../utils/utils'
import appointmentOutcomeFormFactory from '../../testutils/factories/appointmentOutcomeFormFactory'
import projectFactory from '../../testutils/factories/projectFactory'
import appointmentDocumentFactory from '../../testutils/factories/appointmentDocumentFactory'
import LocationUtils from '../../utils/locationUtils'
import AdjustmentUtils from '../../utils/adjustmentUtils'
import AppointmentUtils from '../../utils/appointmentUtils'
import attendanceDataFactory from '../../testutils/factories/attendanceDataFactory'
import enforcementDataFactory from '../../testutils/factories/enforcementDataFactory'
import { contactOutcomeFactory } from '../../testutils/factories/contactOutcomeFactory'
import HtmlUtils from '../../utils/htmlUtils'
import { AppointmentOutcomeForm } from '../../services/forms/appointmentFormService'
import adjustmentFactory from '../../testutils/factories/adjustmentFactory'
import config from '../../config'
import projectTypeFactory from '../../testutils/factories/projectTypeFactory'

describe('CheckAppointmentDetailsPage', () => {
  const pathWithQuery = '/path?'
  const originalPath = 'original-path'
  beforeEach(() => {
    jest.resetAllMocks()
    jest.spyOn(Utils, 'pathWithQuery').mockReturnValue(pathWithQuery)
  })

  describe('viewData', () => {
    let page: CheckAppointmentDetailsPage
    let appointment: AppointmentDto
    const updatePath = '/update'
    let form: AppointmentOutcomeForm

    beforeEach(() => {
      page = new CheckAppointmentDetailsPage()
      appointment = appointmentFactory.build({ sensitive: false })
      form = appointmentOutcomeFormFactory.build()
      jest.spyOn(paths.appointments, 'update').mockReturnValue(updatePath)
    })

    it('should return a back link to the session page for GROUP projects', async () => {
      const backLink = '/session/1'
      jest.spyOn(SessionUtils, 'getSessionPath').mockReturnValue(backLink)
      jest.spyOn(Utils, 'originalPathOr').mockReturnValue(originalPath)

      const result = page.viewData({
        appointment,
        form,
        formId: 'formId',
        project: projectFactory.build({ projectType: { group: 'GROUP' } }),
        originalPath,
      })
      expect(SessionUtils.getSessionPath).toHaveBeenCalledWith(
        { appointmentId: appointment.id.toString(), projectCode: appointment.projectCode, date: appointment.date },
        form.originalSearch,
      )
      expect(result.backLink).toBe(originalPath)
      expect(Utils.originalPathOr).toHaveBeenCalledWith(form, backLink)
    })

    it('should return a back link to the project page for INDIVIDUAL projects', async () => {
      const backLink = '/project/1'
      jest.spyOn(Utils, 'originalPathOr').mockReturnValue(originalPath)
      jest.spyOn(paths.projects, 'show').mockReturnValue(backLink)
      const project = projectFactory.build({ projectType: { group: 'INDIVIDUAL' } })
      page = new CheckAppointmentDetailsPage()

      const result = page.viewData({
        project,
        appointment,
        formId: 'formId',
        form,
        originalPath,
      })
      expect(result.backLink).toBe(originalPath)
      expect(paths.projects.show).toHaveBeenCalledWith({ projectCode: appointment.projectCode })
      expect(Utils.originalPathOr).toHaveBeenCalledWith(form, pathWithQuery)
    })

    it('should return an object containing project details', () => {
      const projectDto = projectFactory.build()
      const date = '1 January 2025'
      const location = '1001, 14B Office Street, City, Shireshire, ZY98XW'
      const pickUpTime = '09:00'
      const startTime = '09:00'
      const endTime = '17:00'

      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)

      jest.spyOn(LocationUtils, 'locationToString').mockReturnValue(location)
      jest.spyOn(DateTimeFormats, 'stripTime').mockImplementation(timeVal => {
        if (timeVal === appointment.endTime) {
          return endTime
        }
        if (timeVal === appointment.startTime) {
          return startTime
        }
        return pickUpTime
      })

      const result = page.viewData({
        appointment,
        project: projectDto,
        form,
        originalPath,
      })

      expect(result.projectItems).toEqual([
        { key: { text: 'Region' }, value: { text: projectDto.providerName } },
        { key: { text: 'Team' }, value: { text: projectDto.teamName } },
        { key: { text: 'Project' }, value: { text: projectDto.projectName } },
        { key: { text: 'Project type' }, value: { text: projectDto.projectType.name } },
        { key: { text: 'Location' }, value: { text: location } },
        { key: { text: 'Date' }, value: { text: date } },
        { key: { text: 'Start time' }, value: { text: startTime } },
        { key: { text: 'End time' }, value: { text: endTime } },
        { key: { text: 'Pick up place' }, value: { text: location } },
        { key: { text: 'Pick up time' }, value: { text: pickUpTime } },
        { key: { text: 'Supervising team' }, value: { text: appointment.supervisingTeam } },
        { key: { text: 'Supervising officer' }, value: { text: appointment.supervisorOfficerName } },
      ])
    })

    it('should exclude pick up place and time if they are undefined', () => {
      const projectDto = projectFactory.build()
      const date = '1 January 2025'
      const location = '1001, 14B Office Street, City, Shireshire, ZY98XW'
      const startTime = '09:00'
      const endTime = '17:00'
      const appointmentWithoutPickUp = appointmentFactory.build({ pickUpData: undefined })

      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)
      jest.spyOn(LocationUtils, 'locationToString').mockImplementation(val => (val ? location : undefined))
      jest.spyOn(DateTimeFormats, 'stripTime').mockImplementation(timeVal => {
        if (timeVal === appointmentWithoutPickUp.endTime) {
          return endTime
        }
        if (timeVal === appointmentWithoutPickUp.startTime) {
          return startTime
        }
        return ''
      })

      const result = page.viewData({
        appointment: appointmentWithoutPickUp,
        project: projectDto,
        form,
        originalPath,
      })

      expect(result.projectItems).toEqual([
        { key: { text: 'Region' }, value: { text: projectDto.providerName } },
        { key: { text: 'Team' }, value: { text: projectDto.teamName } },
        { key: { text: 'Project' }, value: { text: projectDto.projectName } },
        { key: { text: 'Project type' }, value: { text: projectDto.projectType.name } },
        { key: { text: 'Location' }, value: { text: location } },
        { key: { text: 'Date' }, value: { text: date } },
        { key: { text: 'Start time' }, value: { text: startTime } },
        { key: { text: 'End time' }, value: { text: endTime } },
        { key: { text: 'Supervising team' }, value: { text: appointmentWithoutPickUp.supervisingTeam } },
        { key: { text: 'Supervising officer' }, value: { text: appointmentWithoutPickUp.supervisorOfficerName } },
      ])
    })

    it('should exclude items if projectTypeGroup is ETE', () => {
      const projectDto = projectFactory.build({ projectType: projectTypeFactory.build({ group: 'ETE' }) })
      const date = '1 January 2025'
      const location = '1001, 14B Office Street, City, Shireshire, ZY98XW'

      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)

      jest.spyOn(LocationUtils, 'locationToString').mockReturnValue(location)

      const result = page.viewData({
        appointment,
        project: projectDto,
        form,
        originalPath,
      })

      expect(result.projectItems).toEqual([
        { key: { text: 'Region' }, value: { text: projectDto.providerName } },
        { key: { text: 'Team' }, value: { text: projectDto.teamName } },
        { key: { text: 'Project' }, value: { text: projectDto.projectName } },
        { key: { text: 'Project type' }, value: { text: projectDto.projectType.name } },
        { key: { text: 'Location' }, value: { text: location } },
        { key: { text: 'Date' }, value: { text: date } },
      ])
    })

    it('should include total travel time if present', () => {
      const projectDto = projectFactory.build()
      const travelTimeAdjustment = adjustmentFactory.build({
        reasonCode: AdjustmentUtils.travelTimeReasonCode,
        amount: AdjustmentUtils.intervals['PT-1H'].duration,
      })
      const appointmentWithTravelTime = appointmentFactory.build({ adjustments: [travelTimeAdjustment] })

      const result = page.viewData({
        appointment: appointmentWithTravelTime,
        project: projectDto,
        form,
        originalPath,
      })

      expect(result.timeItems).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            key: { text: 'Total travel time' },
            value: { text: '1 hour' },
          }),
        ]),
      )
    })

    describe('appointmentItems', () => {
      it('should return appointment items with formatted notes and sensitive values', () => {
        jest.spyOn(AppointmentUtils, 'formatNotesAsHtml').mockReturnValue(appointment.notes)

        const result = page.viewData({
          appointment,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.appointmentItems).toEqual([
          { key: { text: 'Notes detail' }, value: { html: appointment.notes } },
          { key: { text: 'Sensitive' }, value: { text: 'No' } },
        ])
        expect(AppointmentUtils.formatNotesAsHtml).toHaveBeenCalledWith(appointment.notes)
      })
    })

    it('should include contact outcome name in view data when contact outcome provided', () => {
      const statusColour = 'teal'
      jest.spyOn(AppointmentUtils, 'getStatusColour').mockReturnValue(statusColour)
      const className = 'govuk-tag--teal'
      jest.spyOn(HtmlUtils, 'getStatusTagClass').mockReturnValue(className)

      const contactOutcome = contactOutcomeFactory.build()

      const result = page.viewData({
        appointment,
        project: projectFactory.build(),
        contactOutcome,
        form,
        originalPath,
      })

      expect(result.contactOutcome).toEqual({
        name: contactOutcome.name,
        tagClass: className,
      })
      expect(AppointmentUtils.getStatusColour).toHaveBeenCalledWith(contactOutcome)
      expect(HtmlUtils.getStatusTagClass).toHaveBeenCalledWith(statusColour)
    })

    it('should return an object containing the next path', () => {
      const nextPath = '/appointments/choose-supervisor'
      jest.spyOn(paths.appointments, 'update').mockReturnValue(nextPath)

      const result = page.viewData({
        appointment,
        project: projectFactory.build(),
        form,
        originalPath,
      })

      expect(paths.appointments.update).toHaveBeenCalledWith({
        projectCode: appointment.projectCode,
        appointmentId: appointment.id.toString(),
        page: 'choose-supervisor',
      })
      expect(result.nextPath).toBe(pathWithQuery)
    })

    describe('complianceItems', () => {
      it('should return compliance items when attendance data is defined', () => {
        const attendanceData = attendanceDataFactory.build({
          hiVisWorn: true,
          workedIntensively: false,
          workQuality: 'GOOD',
          behaviour: 'EXCELLENT',
        })
        const appointmentWithAttendance = appointmentFactory.build({ attendanceData })

        jest.spyOn(Utils, 'yesNoDisplayValue').mockReturnValue('Yes')
        jest.spyOn(AppointmentUtils, 'formatComplianceRatings').mockImplementation(rating => {
          const ratingMap: { [key: string]: string } = {
            GOOD: 'Good',
            EXCELLENT: 'Excellent',
          }
          return ratingMap[rating]
        })

        const result = page.viewData({
          appointment: appointmentWithAttendance,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.complianceItems).toEqual([
          { key: { text: 'Wore hi-vis' }, value: { text: 'Yes' } },
          { key: { text: 'Working intensively' }, value: { text: 'Yes' } },
          { key: { text: 'Work quality' }, value: { text: 'Good' } },
          { key: { text: 'Behaviour' }, value: { text: 'Excellent' } },
        ])
      })

      it('should return empty array when attendance data is undefined', () => {
        const appointmentWithoutAttendance = appointmentFactory.build({ attendanceData: undefined })

        const result = page.viewData({
          appointment: appointmentWithoutAttendance,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.complianceItems).toEqual([])
      })
    })

    describe('timeItems', () => {
      it('should return all time items with values when all values are above 0', () => {
        const appointmentWithAllTimeValues = appointmentFactory.build({
          minutesCredited: 240,
          attendanceData: { penaltyMinutes: 60 },
        })

        jest.spyOn(DateTimeFormats, 'totalMinutesToHumanReadableHoursAndMinutes').mockImplementation(minutes => {
          if (minutes === 240) return '4 hours'
          if (minutes === 60) return '1 hour'
          if (minutes === 300) return '5 hours'
          return ''
        })

        const result = page.viewData({
          appointment: appointmentWithAllTimeValues,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.timeItems).toEqual([
          { key: { text: 'Hours worked' }, value: { text: '5 hours' } },
          { key: { text: 'Penalty hours' }, value: { text: '1 hour' } },
          { key: { text: 'Hours credited' }, value: { text: '4 hours' } },
        ])
      })

      it('should only show hours credited when penaltyMinutes is 0', () => {
        const appointmentWithOnlyCredited = appointmentFactory.build({
          minutesCredited: 240,
          attendanceData: { penaltyMinutes: 0 },
        })

        jest.spyOn(DateTimeFormats, 'totalMinutesToHumanReadableHoursAndMinutes').mockImplementation(minutes => {
          if (minutes === 240) return '4 hours'
          return ''
        })

        const result = page.viewData({
          appointment: appointmentWithOnlyCredited,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.timeItems).toEqual([
          { key: { text: 'Hours worked' }, value: { text: '4 hours' } },
          { key: { text: 'Hours credited' }, value: { text: '4 hours' } },
        ])
      })

      it('should only show hours worked and penalty hours when minutesCredited is 0', () => {
        const appointmentWithOnlyPenalty = appointmentFactory.build({
          minutesCredited: 0,
          attendanceData: { penaltyMinutes: 120 },
        })

        jest.spyOn(DateTimeFormats, 'totalMinutesToHumanReadableHoursAndMinutes').mockImplementation(minutes => {
          if (minutes === 120) return '2 hours'
          return ''
        })

        const result = page.viewData({
          appointment: appointmentWithOnlyPenalty,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.timeItems).toEqual([
          { key: { text: 'Hours worked' }, value: { text: '2 hours' } },
          { key: { text: 'Penalty hours' }, value: { text: '2 hours' } },
        ])
      })

      it('should return empty values for all time items when both minutesCredited and penaltyMinutes are 0', () => {
        const appointmentWithNoTime = appointmentFactory.build({
          minutesCredited: 0,
          attendanceData: { penaltyMinutes: 0 },
        })

        const result = page.viewData({
          appointment: appointmentWithNoTime,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.timeItems).toEqual([])
      })

      it('should default penaltyMinutes to 0 when attendanceData is undefined', () => {
        const appointmentWithoutAttendance = appointmentFactory.build({
          minutesCredited: 180,
          attendanceData: undefined,
        })

        jest.spyOn(DateTimeFormats, 'totalMinutesToHumanReadableHoursAndMinutes').mockImplementation(minutes => {
          if (minutes === 180) return '3 hours'
          return ''
        })

        const result = page.viewData({
          appointment: appointmentWithoutAttendance,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.timeItems).toEqual([
          { key: { text: 'Hours worked' }, value: { text: '3 hours' } },
          { key: { text: 'Hours credited' }, value: { text: '3 hours' } },
        ])
      })
    })

    describe('sharedItems', () => {
      it('should return all shared items with values when all properties are defined', () => {
        const enforcementData = enforcementDataFactory.build()
        const appointmentWithEnforcement = appointmentFactory.build({
          enforcementData,
          alertActive: true,
        })

        jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue('15 February 2025')
        jest.spyOn(Utils, 'yesNoDisplayValue').mockReturnValue('Yes')

        const result = page.viewData({
          appointment: appointmentWithEnforcement,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.sharedItems).toEqual([
          { key: { text: 'Enforcement action' }, value: { text: enforcementData.enforcementActionName } },
          { key: { text: 'Respond by' }, value: { text: '15 February 2025' } },
          { key: { text: 'Alert sent' }, value: { text: 'Yes' } },
        ])
      })

      it('should omit enforcement action when enforcementData is undefined', () => {
        const appointmentWithoutEnforcement = appointmentFactory.build({
          enforcementData: undefined,
          alertActive: true,
        })

        jest.spyOn(Utils, 'yesNoDisplayValue').mockReturnValue('Yes')

        const result = page.viewData({
          appointment: appointmentWithoutEnforcement,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.sharedItems).toEqual([{ key: { text: 'Alert sent' }, value: { text: 'Yes' } }])
      })

      it('should omit respond by when respondBy is undefined but enforcementActionName is defined', () => {
        const enforcementData = enforcementDataFactory.build({
          enforcementActionName: 'Warning Letter',
          respondBy: undefined,
        })
        const appointmentWithPartialEnforcement = appointmentFactory.build({
          enforcementData,
          alertActive: false,
        })

        jest.spyOn(Utils, 'yesNoDisplayValue').mockReturnValue('No')

        const result = page.viewData({
          appointment: appointmentWithPartialEnforcement,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.sharedItems).toEqual([
          { key: { text: 'Enforcement action' }, value: { text: 'Warning Letter' } },
          { key: { text: 'Alert sent' }, value: { text: 'No' } },
        ])
      })

      it('should handle alertActive being undefined', () => {
        const enforcementData = enforcementDataFactory.build()
        const appointmentWithNoAlert = appointmentFactory.build({
          enforcementData,
          alertActive: undefined,
        })

        jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue('1 April 2025')

        const result = page.viewData({
          appointment: appointmentWithNoAlert,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.sharedItems).toEqual([
          { key: { text: 'Enforcement action' }, value: { text: enforcementData.enforcementActionName } },
          { key: { text: 'Respond by' }, value: { text: '1 April 2025' } },
        ])
      })
    })

    describe('fileItems', () => {
      beforeEach(() => {
        jest.restoreAllMocks()
      })

      const downloadFilePath = (document: AppointmentDocumentDto) =>
        paths.appointments.downloadFile({
          projectCode: appointment.projectCode,
          appointmentId: appointment.id.toString(),
          documentId: document.documentId.toString(),
        })

      const deleteFilePath = (document: AppointmentDocumentDto) =>
        paths.appointments.deleteFile({
          projectCode: appointment.projectCode,
          appointmentId: appointment.id.toString(),
          documentId: document.documentId.toString(),
        })

      it('should return a numbered download link with a delete action for each document', () => {
        form = appointmentOutcomeFormFactory.build({ originalPath: undefined })
        const documents = [
          appointmentDocumentFactory.build(),
          appointmentDocumentFactory.build({ filename: '<b>file22</b>.jpeg' }),
        ]

        const result = page.viewData({
          appointment,
          project: projectFactory.build(),
          documents,
          form,
          originalPath,
        })

        expect(result.fileItems).toEqual([
          {
            key: { text: 'File 1' },
            value: {
              html: `<a href="${downloadFilePath(documents[0])}"><span class="govuk-visually-hidden">Download </span>${documents[0].filename}</a>`,
            },
            actions: {
              items: [
                { text: 'Delete', href: deleteFilePath(documents[0]), visuallyHiddenText: documents[0].filename },
              ],
            },
          },
          {
            key: { text: 'File 2' },
            value: {
              html: `<a href="${downloadFilePath(documents[1])}"><span class="govuk-visually-hidden">Download </span>&lt;b&gt;file22&lt;/b&gt;.jpeg</a>`,
            },
            actions: {
              items: [{ text: 'Delete', href: deleteFilePath(documents[1]), visuallyHiddenText: '<b>file22</b>.jpeg' }],
            },
          },
        ])
      })

      it('should pass on the original path from the form in the delete action', () => {
        form = appointmentOutcomeFormFactory.build({ originalPath: '/sessions/ABC/2026-10-15?page=2' })
        const document = appointmentDocumentFactory.build()

        const result = page.viewData({
          appointment,
          project: projectFactory.build(),
          documents: [document],
          form,
          originalPath,
        })

        expect(result.fileItems[0].actions.items[0].href).toEqual(
          `${deleteFilePath(document)}?originalPath=${encodeURIComponent('/sessions/ABC/2026-10-15?page=2')}`,
        )
      })

      it('should return no items when there are no documents', () => {
        const result = page.viewData({
          appointment,
          project: projectFactory.build(),
          documents: [],
          form,
          originalPath,
        })

        expect(result.fileItems).toEqual([])
      })

      it('should return no items when documents are not provided', () => {
        const result = page.viewData({
          appointment,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.fileItems).toEqual([])
      })
    })

    describe('showMissingOutcomeMessage', () => {
      it('should return false when an outcome is associated with the appointment', () => {
        const appointmentWithOutcome = appointmentFactory.build({ contactOutcomeCode: 'OUTC' })

        const result = page.viewData({
          appointment: appointmentWithOutcome,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.showMissingOutcomeMessage).toBe(false)
      })

      it('should return false when no outcome exists and appointment is in the future', () => {
        const appointmentWithNoOutcome = appointmentFactory.build({ contactOutcomeCode: undefined })
        jest.spyOn(DateTimeFormats, 'dateTimeIsInFuture').mockReturnValue(true)

        const result = page.viewData({
          appointment: appointmentWithNoOutcome,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(DateTimeFormats.dateTimeIsInFuture).toHaveBeenCalledWith(
          appointmentWithNoOutcome.date,
          appointmentWithNoOutcome.startTime,
        )
        expect(result.showMissingOutcomeMessage).toBe(false)
      })

      it('should return true when no outcome exists and appointment is in the past', () => {
        const appointmentWithNoOutcome = appointmentFactory.build({ contactOutcomeCode: undefined })
        jest.spyOn(DateTimeFormats, 'dateTimeIsInFuture').mockReturnValue(false)

        const result = page.viewData({
          appointment: appointmentWithNoOutcome,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(DateTimeFormats.dateTimeIsInFuture).toHaveBeenCalledWith(
          appointmentWithNoOutcome.date,
          appointmentWithNoOutcome.startTime,
        )
        expect(result.showMissingOutcomeMessage).toBe(true)
      })
    })

    describe('showMissingEvidenceMessage', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, documentUploadEnabled: true })
      })

      const showMissingEvidenceMessage = ({
        group = 'OTHER_ETE',
        documents = [],
      }: {
        group?: ProjectTypeDto['group']
        documents?: Array<AppointmentDocumentDto>
      } = {}) =>
        page.viewData({
          appointment,
          project: projectFactory.build({ projectType: { group } }),
          documents,
          form,
          originalPath,
        }).showMissingEvidenceMessage

      it('should return true for an Other ETE appointment with no documents', () => {
        expect(showMissingEvidenceMessage()).toBe(true)
      })

      it('should return false when the appointment has documents', () => {
        expect(showMissingEvidenceMessage({ documents: [appointmentDocumentFactory.build()] })).toBe(false)
      })

      it('should return false when the document upload feature flag is disabled', () => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, documentUploadEnabled: false })

        expect(showMissingEvidenceMessage()).toBe(false)
      })

      it.each(['ETE', 'GROUP', 'INDIVIDUAL', 'INDUCTION'] as const)(
        'should return false for %s appointments',
        group => {
          expect(showMissingEvidenceMessage({ group })).toBe(false)
        },
      )
    })

    describe('showProcessTravelTimeAlert', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          travelTimeNewEnabled: true,
        })
      })

      it('should return true when appointment has outcome, but no communityPaybackId and no travel time adjustments', () => {
        appointment = appointmentFactory.build({
          contactOutcomeCode: 'AAA',
          communityPaybackId: undefined,
          adjustments: [],
        })

        const project = projectFactory.build()

        const result = page.viewData({
          appointment,
          project,
          form,
          originalPath,
        })

        expect(result.showProcessTravelTimeAlert).toBe(true)
      })

      describe('when the feature flag is not enabled', () => {
        beforeEach(() => {
          jest.replaceProperty(config, 'featureFlags', {
            ...config.featureFlags,
            travelTimeNewEnabled: false,
          })
        })

        it('should return false', () => {
          appointment = appointmentFactory.build({ contactOutcomeCode: undefined })

          const result = page.viewData({
            appointment,
            project: projectFactory.build(),
            form,
            originalPath,
          })

          expect(result.showProcessTravelTimeAlert).toBe(false)
        })
      })

      describe('when the feature flag is enabled', () => {
        describe('when the appointment has no outcome', () => {
          it('should return false', () => {
            appointment = appointmentFactory.build({ contactOutcomeCode: undefined })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })

          it('should return false when communityPaybackId is present', () => {
            appointment = appointmentFactory.build({ contactOutcomeCode: undefined, communityPaybackId: '1' })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })

          it('should return false when communityPaybackId and travel time adjustment are present', () => {
            const adjustment = adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-1H'].duration,
            })
            appointment = appointmentFactory.build({
              contactOutcomeCode: undefined,
              communityPaybackId: '1',
              adjustments: [adjustment],
            })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })
        })

        describe('when the appointment has communityPaybackId present', () => {
          it('should return false', () => {
            appointment = appointmentFactory.build({ communityPaybackId: '1' })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })

          it('should return false when outcome is present', () => {
            appointment = appointmentFactory.build({ communityPaybackId: '1', contactOutcomeCode: 'AAA' })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })

          it('should return false when outcome and travel time adjustment are present', () => {
            const adjustment = adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-1H'].duration,
            })
            appointment = appointmentFactory.build({
              communityPaybackId: '1',
              contactOutcomeCode: 'AAA',
              adjustments: [adjustment],
            })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })
        })

        describe('when the appointment has a travel time adjustment', () => {
          it('should return false', () => {
            const adjustment = adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-1H'].duration,
            })
            appointment = appointmentFactory.build({ adjustments: [adjustment] })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })

          it('should return false when outcome is present', () => {
            const adjustment = adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-1H'].duration,
            })
            appointment = appointmentFactory.build({ adjustments: [adjustment], contactOutcomeCode: 'AAA' })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })

          it('should return false when outcome and communityPaybackId are present', () => {
            const adjustment = adjustmentFactory.build({
              reasonCode: AdjustmentUtils.travelTimeReasonCode,
              amount: AdjustmentUtils.intervals['PT-1H'].duration,
            })
            appointment = appointmentFactory.build({
              adjustments: [adjustment],
              contactOutcomeCode: 'AAA',
              communityPaybackId: '1',
            })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.showProcessTravelTimeAlert).toBe(false)
          })
        })
      })
    })

    describe('headerActionsMenuItems', () => {
      describe('given the document upload feature flag is disabled', () => {
        it('includes process travel time as the first action if it is to be shown', () => {
          jest.replaceProperty(config, 'featureFlags', {
            ...config.featureFlags,
            documentUploadEnabled: false,
            travelTimeNewEnabled: true,
          })

          const result = page.viewData({
            appointment: appointmentFactory.build({ contactOutcomeCode: 'some-code' }),
            project: projectFactory.build(),
            form,
            originalPath,
          })

          expect(result.headerActionsMenuItems).toEqual([
            {
              text: 'Process travel time',
              href: pathWithQuery,
              classes: 'govuk-button--secondary',
            },
            {
              text: 'Update appointment',
              href: pathWithQuery,
            },
          ])
        })

        it('includes update appointment action only if process travel time is not to be shown', () => {
          jest.replaceProperty(config, 'featureFlags', {
            ...config.featureFlags,
            documentUploadEnabled: false,
            travelTimeNewEnabled: false,
          })

          const result = page.viewData({
            appointment: appointmentFactory.build({ contactOutcomeCode: 'some-code' }),
            project: projectFactory.build(),
            form,
            originalPath,
          })

          expect(result.headerActionsMenuItems).toEqual([
            {
              text: 'Update appointment',
              href: pathWithQuery,
            },
          ])
        })
      })

      describe('process travel time action', () => {
        const uploadFileAction = (appointmentDto: AppointmentDto) => ({
          text: 'Upload file',
          href: Utils.pathWithOriginalPath(
            paths.appointments.uploadFile({
              projectCode: appointmentDto.projectCode,
              appointmentId: appointmentDto.id.toString(),
            }),
            form.originalPath,
          ),
        })

        describe('given the process travel time feature flag is disabled', () => {
          it('includes update appointment and upload file actions only', () => {
            jest.replaceProperty(config, 'featureFlags', {
              ...config.featureFlags,
              documentUploadEnabled: true,
              travelTimeNewEnabled: false,
            })

            const result = page.viewData({
              appointment,
              project: projectFactory.build(),
              form,
              originalPath,
            })

            expect(result.headerActionsMenuItems).toEqual([
              {
                text: 'Update appointment',
                href: pathWithQuery,
              },
              uploadFileAction(appointment),
            ])
          })
        })

        describe('given the process travel time feature flag is enabled', () => {
          beforeEach(() => {
            jest.replaceProperty(config, 'featureFlags', {
              ...config.featureFlags,
              documentUploadEnabled: true,
              travelTimeNewEnabled: true,
            })
          })

          it('should include process travel time path when appointment has outcome, communityPaybackId and no travel time adjustment', () => {
            appointment = appointmentFactory.build({
              contactOutcomeCode: 'AAA',
              communityPaybackId: '1',
              adjustments: [],
            })
            const path = 'pathWithOriginalPath'

            jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue(path)

            const project = projectFactory.build()

            const result = page.viewData({
              appointment,
              project,
              form,
              originalPath,
            })

            expect(result.headerActionsMenuItems).toEqual([
              {
                text: 'Update appointment',
                href: pathWithQuery,
              },
              {
                text: 'Process travel time',
                href: path,
              },
              uploadFileAction(appointment),
            ])
            expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
              paths.appointments.travelTime.create({
                projectCode: project.projectCode,
                appointmentId: appointment.id.toString(),
              }),
              originalPath,
            )
          })
          describe('when the appointment has no outcome', () => {
            it('includes update appointment and upload file actions only', () => {
              appointment = appointmentFactory.build({ contactOutcomeCode: undefined })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })

            it('includes update appointment and upload file actions only when communityPaybackId is present', () => {
              appointment = appointmentFactory.build({ contactOutcomeCode: undefined, communityPaybackId: '1' })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })

            it('includes update appointment and upload file actions only when communityPaybackId and travel time adjustment are present', () => {
              const adjustment = adjustmentFactory.build({
                reasonCode: AdjustmentUtils.travelTimeReasonCode,
                amount: AdjustmentUtils.intervals['PT-1H'].duration,
              })
              appointment = appointmentFactory.build({
                contactOutcomeCode: undefined,
                communityPaybackId: '1',
                adjustments: [adjustment],
              })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })
          })

          describe('when the appointment has no communityPaybackId', () => {
            it('includes the update appointment and upload file actions only', () => {
              appointment = appointmentFactory.build({ communityPaybackId: undefined })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })

            it('includes the update appointment and upload file actions only when outcome is present', () => {
              appointment = appointmentFactory.build({ communityPaybackId: undefined, contactOutcomeCode: 'AAA' })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })

            it('includes the update appointment and upload file actions only when outcome and travel time adjustment are present', () => {
              const adjustment = adjustmentFactory.build({
                reasonCode: AdjustmentUtils.travelTimeReasonCode,
                amount: AdjustmentUtils.intervals['PT-1H'].duration,
              })
              appointment = appointmentFactory.build({
                communityPaybackId: undefined,
                contactOutcomeCode: 'AAA',
                adjustments: [adjustment],
              })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })
          })

          describe('when the appointment has a travel time adjustment', () => {
            it('includes the update appointment and upload file actions only', () => {
              const adjustment = adjustmentFactory.build({
                reasonCode: AdjustmentUtils.travelTimeReasonCode,
                amount: AdjustmentUtils.intervals['PT-1H'].duration,
              })
              appointment = appointmentFactory.build({ adjustments: [adjustment] })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })

            it('includes the update appointment and upload file actions only when outcome is present', () => {
              const adjustment = adjustmentFactory.build({
                reasonCode: AdjustmentUtils.travelTimeReasonCode,
                amount: AdjustmentUtils.intervals['PT-1H'].duration,
              })
              appointment = appointmentFactory.build({ adjustments: [adjustment], contactOutcomeCode: 'AAA' })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })

            it('includes the update appointment and upload file actions only when outcome and communityPaybackId are present', () => {
              const adjustment = adjustmentFactory.build({
                reasonCode: AdjustmentUtils.travelTimeReasonCode,
                amount: AdjustmentUtils.intervals['PT-1H'].duration,
              })
              appointment = appointmentFactory.build({
                adjustments: [adjustment],
                contactOutcomeCode: 'AAA',
                communityPaybackId: '1',
              })

              const result = page.viewData({
                appointment,
                project: projectFactory.build(),
                form,
                originalPath,
              })

              expect(result.headerActionsMenuItems).toEqual([
                {
                  text: 'Update appointment',
                  href: pathWithQuery,
                },
                uploadFileAction(appointment),
              ])
            })
          })
        })
      })
    })

    describe('upload file action', () => {
      beforeEach(() => {
        // Use the real path utils so the generated link can be checked
        jest.restoreAllMocks()
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, documentUploadEnabled: true })
      })

      const uploadFileHref = (result: ReturnType<CheckAppointmentDetailsPage['viewData']>) =>
        result.headerActionsMenuItems.find(item => item.text === 'Upload file')?.href

      it('passes on the original path from the form', () => {
        form = appointmentOutcomeFormFactory.build({ originalPath: '/sessions/ABC/2026-10-15?page=2' })

        const result = page.viewData({ appointment, project: projectFactory.build(), form, originalPath })

        expect(uploadFileHref(result)).toEqual(
          `${paths.appointments.uploadFile({ projectCode: appointment.projectCode, appointmentId: appointment.id.toString() })}?originalPath=${encodeURIComponent('/sessions/ABC/2026-10-15?page=2')}`,
        )
      })

      it('links to the upload file page without an original path when the form has none', () => {
        form = appointmentOutcomeFormFactory.build({ originalPath: undefined })

        const result = page.viewData({ appointment, project: projectFactory.build(), form, originalPath })

        expect(uploadFileHref(result)).toEqual(
          paths.appointments.uploadFile({
            projectCode: appointment.projectCode,
            appointmentId: appointment.id.toString(),
          }),
        )
      })

      it('returns the upload file path for the missing evidence message', () => {
        form = appointmentOutcomeFormFactory.build({ originalPath: '/sessions/ABC/2026-10-15?page=2' })

        const result = page.viewData({ appointment, project: projectFactory.build(), form, originalPath })

        expect(result.uploadFilePath).toEqual(uploadFileHref(result))
      })

      it('is not included when the document upload feature flag is disabled', () => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, documentUploadEnabled: false })

        const result = page.viewData({ appointment, project: projectFactory.build(), form, originalPath })

        expect(uploadFileHref(result)).toBeUndefined()
      })
    })

    describe('showActionsAsMenu', () => {
      it('is true if upload document feature flag is enabled', () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          documentUploadEnabled: true,
        })

        const result = page.viewData({
          appointment,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.showActionsAsMenu).toBe(true)
      })

      it('is false if upload document feature flag is disabled', () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          documentUploadEnabled: false,
        })

        const result = page.viewData({
          appointment,
          project: projectFactory.build(),
          form,
          originalPath,
        })

        expect(result.showActionsAsMenu).toBe(false)
      })
    })

    describe('given the appointment type is ETE', () => {
      it('returns no actions', () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          documentUploadEnabled: true,
          travelTimeNewEnabled: true,
        })

        const result = page.viewData({
          appointment: appointmentFactory.build({ contactOutcomeCode: 'some-code' }),
          project: projectFactory.build({ projectType: projectTypeFactory.build({ group: 'ETE' }) }),
          form,
          originalPath,
        })

        expect(result.headerActionsMenuItems).toEqual([])
      })
    })
  })

  describe('commonViewData', () => {
    let page: CheckAppointmentDetailsPage
    let appointment: AppointmentDto
    const updatePath = '/update'

    beforeEach(() => {
      page = new CheckAppointmentDetailsPage()
      appointment = appointmentFactory.build({ sensitive: false })
      jest.spyOn(paths.appointments, 'update').mockReturnValue(updatePath)
    })

    it('should include undefined backLink as this is the first page in the flow', () => {
      const result = page.commonViewData({
        pathData: {
          appointmentId: appointment.id.toString(),
          projectCode: appointment.projectCode,
          date: '2026-01-20',
        },
        appointmentOrSession: { appointment },
        originalSearch: {},
        form: {} as AppointmentOutcomeForm,
        formId: 'formId',
      })
      expect(result.backLink).toBe(undefined)
    })

    it('should return an update path for the appointment details page', async () => {
      const result = page.commonViewData({
        pathData: {
          appointmentId: appointment.id.toString(),
          projectCode: appointment.projectCode,
          date: '2026-01-20',
        },
        appointmentOrSession: { appointment },
        originalSearch: {},
        form: {} as AppointmentOutcomeForm,
        formId: 'formId',
      })
      expect(paths.appointments.update).toHaveBeenCalledWith({
        projectCode: appointment.projectCode,
        appointmentId: appointment.id.toString(),
        page: 'appointment-details',
      })
      expect(result.updatePath).toBe(pathWithQuery)
    })
  })

  describe('next', () => {
    it('should return supervisor link with given appointmentId', () => {
      const appointmentId = '1'
      const projectCode = '2'
      const path = '/path'
      const page = new CheckAppointmentDetailsPage()

      jest.spyOn(paths.appointments, 'update').mockReturnValue(path)

      expect(page.next({ pathData: { projectCode, appointmentId } })).toBe(pathWithQuery)
      expect(paths.appointments.update).toHaveBeenCalledWith({
        projectCode,
        appointmentId,
        page: 'choose-supervisor',
      })
    })
  })

  describe('form', () => {
    it('returns data from query given object with existing data', () => {
      const form = appointmentOutcomeFormFactory.build()
      const page = new CheckAppointmentDetailsPage()

      const result = page.updateForm(form, {}, {})
      expect(result).toEqual(form)
    })
  })
})
