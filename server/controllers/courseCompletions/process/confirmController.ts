import { type Request, type RequestHandler, type Response } from 'express'

import ConfirmPage from '../../../pages/courseCompletions/process/confirmPage'
import CourseCompletionFormService, { CourseCompletionForm } from '../../../services/forms/courseCompletionFormService'
import CourseCompletionService from '../../../services/courseCompletionService'
import BaseController, { StepViewDataParams } from './baseController'
import ProviderService from '../../../services/providerService'
import ProjectService from '../../../services/projectService'
import OffenderService from '../../../services/offenderService'
import GovUkRadioGroup from '../../../forms/GovUkRadioGroup'
import { catchApiValidationErrorOrPropagate } from '../../../utils/errorUtils'
import AppointmentService from '../../../services/appointmentService'
import DateTimeFormats from '../../../utils/dateTimeUtils'
import { pathWithQuery } from '../../../utils/utils'
import paths from '../../../paths'
import AuditService, { Page } from '../../../services/auditService'
import { UnpaidWorkDetailsDtoWithCount } from '../../../@types/user-defined'
import UnpaidWorkUtils from '../../../utils/unpaidWorkUtils'

export default class ConfirmController extends BaseController<ConfirmPage> {
  constructor(
    page: ConfirmPage,
    courseCompletionService: CourseCompletionService,
    formService: CourseCompletionFormService,
    private readonly providerService: ProviderService,
    private readonly projectService: ProjectService,
    private readonly offenderService: OffenderService,
    private readonly appointmentService: AppointmentService,
    private readonly auditService: AuditService,
  ) {
    super(page, courseCompletionService, formService)
  }

  override submit(): RequestHandler {
    return async (req: Request, res: Response) => {
      const courseCompletionId = req.params.id.toString()

      const { formData, formId } = await this.getForm(req, res, true)
      const { offender } = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        crn: formData.crn,
      })

      const appointment = formData.appointmentIdToUpdate
        ? await this.appointmentService.getAppointment({
            appointmentId: formData.appointmentIdToUpdate?.toString(),
            // strictNullChecks-todo -- From initial strictNullChecks audit
            projectCode: formData.project,
            username: res.locals.user.username,
          })
        : undefined

      this.auditService.sendAuditMessage({
        action: appointment ? Page.EDIT_COURSE_COMPLETION_APPOINTMENT : Page.CREATE_COURSE_COMPLETION_APPOINTMENT,
        username: res.locals.user.username,
        details: req.params,
        correlationId: req.id,
        subjectType: 'CRN',
        subjectId: formData.crn,
      })

      // strictNullChecks-todo -- From initial strictNullChecks audit
      const payload = this.page.requestBody(formData, req.body, appointment?.sensitive)
      const { errors, hasErrors, errorSummary } = this.page.validationErrors(req.body)
      const preventDoubleClick = true

      const courseCompletion = await this.courseCompletionService.getCourseCompletion({
        username: res.locals.user.username,
        id: courseCompletionId,
      })

      if (hasErrors) {
        return res.render(this.page.templatePath, {
          ...this.page.viewData(courseCompletion, formId, this.getOriginalSearch(req, formData)),
          ...(await this.getStepViewData({ req, res, courseCompletion, formData, formId, errors })),
          errorSummary,
          errors,
          preventDoubleClick,
        })
      }

      try {
        await this.courseCompletionService.saveResolution(
          { id: courseCompletionId, username: res.locals.user.username },
          payload,
        )
        const successMessage = this.page.successMessage(offender)

        req.flash('success', successMessage)

        return res.redirect(this.buildNextPath(formData))
      } catch (error) {
        return catchApiValidationErrorOrPropagate(req, res, error, this.page.updatePath({ courseCompletionId, formId }))
      }
    }
  }

  private buildNextPath(formData: CourseCompletionForm) {
    const { originalSearch } = formData

    if (!originalSearch || Object.keys(originalSearch).length === 0) {
      return paths.courseCompletions.index({})
    }
    return pathWithQuery(paths.courseCompletions.search({}), formData.originalSearch)
  }

  protected override async getStepViewData({ req, formData, formId, courseCompletion, res }: StepViewDataParams) {
    const { providerCode } = courseCompletion.pdu
    const { username } = res.locals.user
    const teams = await this.providerService.getTeams(providerCode, username)
    const projects = formData.team
      ? (
          await this.projectService.getProjects({
            projectTypeGroup: 'ETE',
            username,
            providerCode,
            teamCode: formData.team,
          })
        ).content
      : []
    const unpaidWorkDetails = await this.getUnpaidWorkDetails({ username, formData })

    const appointments = await this.appointmentService.getAppointments(res.locals.user.username, {
      crn: formData.crn,
      projectTypeGroup: 'ETE',
      outcomeCodes: ['NO_OUTCOME'],
      // strictNullChecks-todo -- From initial strictNullChecks audit
      projectCodes: [formData.project],
      fromDate: DateTimeFormats.dateObjToIsoString(new Date()),
    })

    const appointment = formData.appointmentIdToUpdate
      ? await this.appointmentService.getAppointment({
          appointmentId: formData.appointmentIdToUpdate?.toString(),
          // strictNullChecks-todo -- From initial strictNullChecks audit
          projectCode: formData.project,
          username: res.locals.user.username,
        })
      : undefined

    const personItems = this.page.personItems({
      courseCompletionId: req.params.id,
      form: formData,
      formId,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      unpaidWorkDetails,
    })

    const appointmentItems = this.page.appointmentItems({
      courseCompletionId: req.params.id,
      form: formData,
      formId,
      teams: teams.providers,
      projects,
      canChangeAppointment: appointments.content.length > 0,
      appointment,
    })

    const alertPractitionerItems = GovUkRadioGroup.yesNoItems({})

    const viewData = {
      personItems,
      appointmentItems,
      alertPractitionerItems,
    }

    // strictNullChecks-todo -- From initial strictNullChecks audit
    const hoursRemaining = UnpaidWorkUtils.getRemainingEteHoursAndMinutes(formData, unpaidWorkDetails?.details)

    if (hoursRemaining) {
      return {
        ...viewData,
        hoursRemaining,
      }
    }

    return viewData
  }

  private async getUnpaidWorkDetails({
    username,
    formData,
  }: {
    username: string
    formData: CourseCompletionForm
  }): Promise<UnpaidWorkDetailsDtoWithCount | null> {
    if (!formData.crn || !formData.deliusEventNumber) {
      return null
    }

    const caseDetails = await this.offenderService.getOffenderSummary({ username, crn: formData.crn })

    const filteredCaseDetails = caseDetails.unpaidWorkDetails.filter(
      upwDetail => upwDetail.eventNumber === formData.deliusEventNumber,
    )

    if (filteredCaseDetails.length === 1) {
      return {
        details: filteredCaseDetails[0],
        count: caseDetails.unpaidWorkDetails.length,
      }
    }

    return null
  }
}
