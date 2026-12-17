import type { Request, RequestHandler, Response, NextFunction } from 'express'
import { NotFound } from 'http-errors'
import { CreateAppointmentDto } from '../../../@types/shared'
import { IFormPageController } from '../../../@types/user-defined'
import config from '../../../config'
import paths from '../../../paths'
import PageWithValidation from '../../../pages/pageWithValidation'
import { buildOtherEtePath } from '../../../pages/appointments/otherEte/pathMap'
import ConfirmPage, { ConfirmPageBody } from '../../../pages/appointments/otherEte/confirmPage'
import AppointmentFormService, { CreateAppointmentForm } from '../../../services/forms/appointmentFormService'
import OffenderService from '../../../services/offenderService'
import AppointmentService from '../../../services/appointmentService'
import AppointmentUtils from '../../../utils/appointmentUtils'
import NotesUtils from '../../../utils/components/notesUtils'
import { catchApiValidationErrorOrPropagate, ErrorViewData } from '../../../utils/errorUtils'
import { pathWithOriginalPath } from '../../../utils/utils'

export default class ConfirmController implements IFormPageController {
  constructor(
    private readonly formService: AppointmentFormService,
    private readonly offenderService: OffenderService,
    private readonly appointmentService: AppointmentService,
  ) {}

  show(validationResults?: ErrorViewData<ConfirmPageBody>): RequestHandler {
    return async (req: Request, res: Response) => {
      const formId = req.query.form?.toString()
      const { username } = res.locals.user

      // strictNullChecks-todo -- From initial strictNullChecks audit
      const form = (await this.formService.getForm(formId, username)) as CreateAppointmentForm
      const offenderSummary = await this.offenderService.getOffenderSummary({ username, crn: form.crn })

      res.locals.audit = { subjectType: 'CRN', subjectId: form.crn }

      return res.render('appointments/update/confirm', {
        heading: AppointmentUtils.appointmentHeading(offenderSummary.offender, form.projectTypeGroup),
        backLink: buildOtherEtePath('compliance', formId),
        updatePath: buildOtherEtePath('confirm', formId),
        form: formId,
        submittedItems: ConfirmPage.formItems(form, formId),
        ...ConfirmPage.alertQuestionDetails(form),
        showAddEvidenceMessage: config.featureFlags.documentUploadEnabled,
        errors: validationResults?.errors ?? {},
        errorSummary: validationResults?.errorSummary,
      })
    }
  }

  submitUpdate(): RequestHandler {
    return async (req: Request, res: Response, next: NextFunction) => {
      const formId = req.query.form?.toString()
      const { username } = res.locals.user

      if (!formId) {
        throw new NotFound()
      }

      const validationResults = PageWithValidation.validate<ConfirmPageBody, unknown>(req.body, ConfirmPage.validate)

      if (validationResults.hasErrors) {
        return this.show(validationResults)(req, res, next)
      }

      const form = (await this.formService.getForm(formId, username)) as CreateAppointmentForm
      const alertActive = ConfirmPage.isAlertSelected(req.body)
      await this.formService.saveForm(formId, username, { ...form, alertActive })

      const payload: CreateAppointmentDto = {
        crn: form.crn,
        deliusEventNumber: Number(form.deliusEventNumber),
        // strictNullChecks-todo -- From initial strictNullChecks audit
        projectCode: form.project.code,
        date: form.date,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        startTime: form.startTime,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        endTime: form.endTime,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        contactOutcomeCode: form.contactOutcome.code,
        attendanceData: form.attendanceData,
        alertActive,
        ...NotesUtils.requestBody(form),
      }

      try {
        const newAppointment = await this.appointmentService.createAppointment(payload, username)

        res.locals.audit = {
          subjectType: 'CRN',
          subjectId: form.crn,
        }

        req.flash('success', 'Attendance recorded')

        return res.redirect(
          pathWithOriginalPath(
            paths.appointments.details({
              // strictNullChecks-todo -- From initial strictNullChecks audit
              projectCode: form.project.code,
              appointmentId: newAppointment.deliusId.toString(),
            }),
            form.originalPath,
          ),
        )
      } catch (error) {
        return catchApiValidationErrorOrPropagate(req, res, error, buildOtherEtePath('confirm', formId))
      }
    }
  }
}
