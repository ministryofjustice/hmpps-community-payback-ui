import type { Request, RequestHandler, Response } from 'express'
import { NotFound } from 'http-errors'
import AppointmentService from '../../services/appointmentService'
import AppointmentFormService, {
  AppointmentOutcomeForm,
  CreateAppointmentForm,
} from '../../services/forms/appointmentFormService'
import ConfirmPage from '../../pages/appointments/confirmPage'
import { AppointmentDto, UpdateAppointmentDto } from '../../@types/shared'
import {
  AppointmentOrSession,
  AppointmentOrSessionParams,
  IAppointmentFormPageController,
} from '../../@types/user-defined'
import ProjectService from '../../services/projectService'
import { catchApiValidationErrorOrPropagate, flashPostSaveWarnings, hasConfirmedWarnings } from '../../utils/errorUtils'
import NotesUtils from '../../utils/components/notesUtils'
import getAppointmentOrSession from '../shared/getAppointmentOrSession'
import SessionService from '../../services/sessionService'
import paths from '../../paths'
import HtmlUtils from '../../utils/htmlUtils'
import AuditService, { Page } from '../../services/auditService'
import OffenderService from '../../services/offenderService'
import AppointmentUtils from '../../utils/appointmentUtils'
import AlertPractitionerQuestion from '../../utils/components/alertPractitionerQuestion'
import config from '../../config'

export default class ConfirmController implements IAppointmentFormPageController {
  constructor(
    private readonly appointmentService: AppointmentService,
    private readonly appointmentFormService: AppointmentFormService,
    private readonly projectService: ProjectService,
    private readonly sessionService: SessionService,
    private readonly auditService: AuditService,
    private readonly offenderService: OffenderService,
  ) {}

  create(): RequestHandler {
    return async (req: Request, res: Response) => {
      const formId = req.query.form?.toString()
      const form = (await this.appointmentFormService.getForm(
        // strictNullChecks-todo -- From initial strictNullChecks audit
        formId,
        res.locals.user.username,
      )) as CreateAppointmentForm
      const page = new ConfirmPage()

      const navigationPaths = page.paths({
        form,
        formId,
      })

      const offenderSummary = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn: (form as CreateAppointmentForm).crn,
      })

      const preventDoubleClick = true

      const personItems = form.options?.showPersonQuestions
        ? // strictNullChecks-todo -- From initial strictNullChecks audit
          page.personItems({ form, formId, offenderSummary, projectType: form.projectTypeGroup })
        : []

      const submittedItems = [
        ...personItems,
        ...page.formItems(form, undefined, undefined, formId, {
          includeDateItem: true,
          includeRegionItem: form.options?.showRegionQuestion,
        }),
      ]

      res.render('appointments/update/confirm', {
        heading: AppointmentUtils.appointmentHeading(offenderSummary.offender, form.projectTypeGroup),
        ...navigationPaths,
        ...page.alertQuestionDetails(undefined, form),
        submittedItems,
        preventDoubleClick,
        canConfirmWarnings: true,
      })
    }
  }

  show(): RequestHandler {
    return async (_req: Request, res: Response) => {
      const appointmentOrSessionParams = _req.params as unknown as AppointmentOrSessionParams
      const appointmentOrSession = await getAppointmentOrSession({
        appointmentOrSessionParams,
        res,
        appointmentService: this.appointmentService,
        sessionService: this.sessionService,
      })

      const page = new ConfirmPage()
      const formId = _req.query.form?.toString()
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const form = await this.appointmentFormService.getForm(formId, res.locals.user.username)
      const preventDoubleClick = true
      const pathData = { ...appointmentOrSessionParams, date: this.getDate(appointmentOrSession) }

      res.render('appointments/update/confirm', {
        // strictNullChecks-todo -- From initial strictNullChecks audit
        ...page.commonViewData({ pathData, appointmentOrSession, form, formId }),
        ...page.alertQuestionDetails(appointmentOrSession, form),
        submittedItems: page.formItems(form, pathData, appointmentOrSession, formId),
        preventDoubleClick,
        canConfirmWarnings: true,
      })
    }
  }

  submitCreate(): RequestHandler {
    return async (req: Request, res: Response) => {
      const formId = req.query.form?.toString()

      if (!formId) {
        throw new NotFound()
      }

      const form = (await this.appointmentFormService.getForm(
        formId,
        res.locals.user.username,
      )) as CreateAppointmentForm

      const page = new ConfirmPage()

      const navigationPaths = page.paths({
        form,
        formId,
      })

      const offenderSummary = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn: (form as CreateAppointmentForm).crn,
      })

      const { errors, hasErrors, errorSummary } = page.validationErrors(req.body, {
        form,
        outcomeShouldBeAttended: true,
      })
      const preventDoubleClick = true

      const personItems = form.options?.showPersonQuestions
        ? page.personItems({
            form,
            formId,
            offenderSummary,
            projectType: form.projectTypeGroup,
          })
        : []

      if (hasErrors) {
        const submittedItems = [
          ...personItems,
          ...page.formItems(form, undefined, undefined, formId, {
            includeDateItem: true,
            includeRegionItem: form.options?.showRegionQuestion,
          }),
        ]
        return res.render('appointments/update/confirm', {
          heading: AppointmentUtils.appointmentHeading(offenderSummary.offender, form.projectTypeGroup),
          ...navigationPaths,
          ...page.alertQuestionDetails(undefined, form),
          submittedItems,
          errorSummary,
          errors,
          preventDoubleClick,
        })
      }

      const alertActive = AlertPractitionerQuestion.isAlertSelected(req.body)
      await this.appointmentFormService.saveForm(formId, res.locals.user.username, { ...form, alertActive })

      // strictNullChecks-todo -- From initial strictNullChecks audit
      const didAttend = form.contactOutcome.attended

      const payload = {
        ...NotesUtils.requestBody(form, undefined, true),
        alertActive,
        startTime: didAttend ? form.startTime : undefined,
        endTime: didAttend ? form.endTime : undefined,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        contactOutcomeCode: form.contactOutcome.code,
        attendanceData: didAttend ? form.attendanceData : undefined,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        supervisorOfficerCode: form.supervisor.code,
        date: form.date,
        crn: form.crn,
        deliusEventNumber: Number(form.deliusEventNumber),
        // strictNullChecks-todo -- From initial strictNullChecks audit
        projectCode: form.project.code,
      }

      const { confirmWarnings, warningCodesAsErrors } = this.excessHoursWarningHandling(req)

      try {
        // strictNullChecks-todo -- From initial strictNullChecks audit
        await this.appointmentService.createAppointment(payload, res.locals.user.username, confirmWarnings)

        res.locals.audit = {
          subjectType: 'CRN',
          subjectId: form.crn,
        }

        req.flash('success', 'Attendance recorded')
        return res.redirect(
          // strictNullChecks-todo -- From initial strictNullChecks audit
          page.exitForm({ projectCode: form.project.code, date: form.date }, form.projectTypeGroup, form),
        )
      } catch (error) {
        return catchApiValidationErrorOrPropagate(req, res, error, page.updatePath(undefined, formId), {
          warningCodesAsErrors,
        })
      }
    }
  }

  submitUpdate(): RequestHandler {
    return async (_req: Request, res: Response) => {
      const appointmentOrSessionParams = _req.params as unknown as AppointmentOrSessionParams

      const appointmentOrSession = await getAppointmentOrSession({
        appointmentOrSessionParams,
        res,
        appointmentService: this.appointmentService,
        sessionService: this.sessionService,
      })

      const project = appointmentOrSession?.session
        ? appointmentOrSession?.session
        : await this.projectService.getProject({
            username: res.locals.user.username,
            projectCode: appointmentOrSessionParams.projectCode,
          })

      const page = new ConfirmPage()
      const formId = _req.body.form?.toString()
      const form = await this.appointmentFormService.getForm(formId, res.locals.user.username)

      const { errors, hasErrors, errorSummary } = page.validationErrors(_req.body, {
        form,
        outcomeShouldBeAttended: false,
      })
      const preventDoubleClick = true
      const pathData = { ...appointmentOrSessionParams, date: this.getDate(appointmentOrSession) }

      if (hasErrors) {
        return res.render('appointments/update/confirm', {
          // strictNullChecks-todo -- From initial strictNullChecks audit
          ...page.commonViewData({ pathData, appointmentOrSession, form, formId }),
          ...page.alertQuestionDetails(appointmentOrSession, form),
          submittedItems: page.formItems(form, pathData, appointmentOrSession, formId),
          errorSummary,
          errors,
          preventDoubleClick,
        })
      }

      // strictNullChecks-todo -- From initial strictNullChecks audit
      const didAttend = form.contactOutcome.attended
      const isAlertSelected = AlertPractitionerQuestion.isAlertSelected(_req.body)
      await this.appointmentFormService.saveForm(formId, res.locals.user.username, {
        ...form,
        alertActive: isAlertSelected,
      })

      if (appointmentOrSession.appointment) {
        const { appointment } = appointmentOrSession
        // strictNullChecks-todo -- From initial strictNullChecks audit
        if (this.appointmentHasChangedSinceLoaded(form.deliusVersion, appointment)) {
          _req.flash('error', 'The arrival time has already been updated in the database, try again.')
          return res.redirect(page.exitForm(appointment, project.projectType.group, form))
        }

        const payload = this.buildAppointmentUpdate(
          // strictNullChecks-todo -- From initial strictNullChecks audit
          form.deliusVersion,
          form,
          appointment,
          isAlertSelected,
          didAttend,
          false,
        )

        res.locals.audit = {
          subjectType: 'CRN',
          subjectId: appointment.offender.crn,
        }

        const { confirmWarnings, warningCodesAsErrors } = this.excessHoursWarningHandling(_req)

        try {
          const saved = await this.appointmentService.saveAppointment(
            appointment.projectCode,
            payload,
            res.locals.user.username,
            confirmWarnings,
          )

          res.locals.audit = {
            subjectType: 'CRN',
            subjectId: appointment.offender.crn,
          }

          let message = 'Attendance recorded'

          // strictNullChecks-todo -- From initial strictNullChecks audit
          if (project.projectCode !== form.project.code) {
            message = this.changedProjectMessage(message, form.project, appointment.date)
          }

          _req.flash('success', message)
          flashPostSaveWarnings(_req, saved?.warnings)
          return res.redirect(page.exitForm(appointment, project.projectType.group, form))
        } catch (error) {
          return catchApiValidationErrorOrPropagate(
            _req,
            res,
            error,
            page.updatePath(appointmentOrSessionParams, formId),
            { warningCodesAsErrors },
          )
        }
      } else {
        const updates = await Promise.all(
          // strictNullChecks-todo -- From initial strictNullChecks audit
          form.appointments.map(async formAppointment => {
            const appointment = await this.appointmentService.getAppointment({
              projectCode: appointmentOrSessionParams.projectCode,
              appointmentId: formAppointment.id.toString(),
              username: res.locals.user.username,
            })

            this.auditService.sendAuditMessage({
              action: Page.EDIT_APPOINTMENT,
              username: res.locals.user.username,
              details: _req.params,
              correlationId: _req.id,
              subjectType: 'CRN',
              subjectId: appointment.offender.crn,
            })

            return this.buildAppointmentUpdate(
              formAppointment.deliusVersion,
              form,
              appointment,
              isAlertSelected,
              didAttend,
              true,
            )
          }),
        )

        try {
          const result = await this.appointmentService.saveAppointments(
            project.projectCode,
            { updates },
            res.locals.user.username,
          )

          result.results.forEach(async (appointmentResult, index) => {
            if (appointmentResult.result === 'SUCCESS') {
              const appointment = await this.appointmentService.getAppointment({
                projectCode: appointmentOrSessionParams.projectCode,
                appointmentId: updates[index].deliusId.toString(),
                username: res.locals.user.username,
              })

              this.auditService.sendAuditMessage({
                action: Page.EDIT_BULK_APPOINTMENT_SUCCESS,
                username: res.locals.user.username,
                details: _req.params,
                correlationId: _req.id,
                subjectType: 'CRN',
                subjectId: appointment.offender.crn,
              })
            }
          })

          if (result.results.every(appointmentResult => appointmentResult.result === 'SUCCESS')) {
            let message = 'Attendance recorded for all selected people'
            // strictNullChecks-todo -- From initial strictNullChecks audit
            if (project.projectCode !== form.project.code) {
              // strictNullChecks-todo -- From initial strictNullChecks audit
              message = this.changedProjectMessage(message, form.project, appointmentOrSessionParams.date)
            }

            _req.flash('success', message)
          } else {
            _req.flash(
              'error',
              'Some information could not be bulk updated. Update the missing attendance outcomes individually',
            )
          }

          flashPostSaveWarnings(
            _req,
            result.results.flatMap(({ warningCodes = [] }) =>
              warningCodes.map(code => ({ code, field: '', data: {} })),
            ),
          )

          return res.redirect(page.exitForm(appointmentOrSessionParams, project.projectType.group, form))
        } catch (error) {
          return catchApiValidationErrorOrPropagate(
            _req,
            res,
            error,
            page.updatePath(appointmentOrSessionParams, formId),
          )
        }
      }
    }
  }

  // Crediting more hours than remain is a warning the user can confirm only when the feature is enabled. Otherwise it is
  // shown as an error, and warnings are never confirmed, so the excess hours cannot be credited
  private excessHoursWarningHandling(req: Request) {
    const { creditExcessHoursEnabled } = config.featureFlags

    return {
      confirmWarnings: creditExcessHoursEnabled && hasConfirmedWarnings(req),
      warningCodesAsErrors: creditExcessHoursEnabled ? [] : ['CREDITED_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME'],
    }
  }

  private getDate(appointmentOrSession?: AppointmentOrSession) {
    return appointmentOrSession?.appointment?.date || appointmentOrSession?.session?.date
  }

  private changedProjectMessage(message: string, project: AppointmentOutcomeForm['project'], date: string) {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    const path = paths.sessions.show({ projectCode: project.code, date })
    return `${message} on a different session. ${HtmlUtils.getAnchor('View session', path)}`
  }

  private buildAppointmentUpdate(
    deliusVersionToUpdate: string,
    form: AppointmentOutcomeForm,
    appointment: AppointmentDto,
    isAlertSelected: boolean | null,
    didAttend: boolean,
    isBulk: boolean,
  ): UpdateAppointmentDto {
    const allowSensitiveUpdate = !isBulk
    const { startTime, endTime } = this.resolveAppointmentTimes(form, appointment, didAttend)
    return {
      ...NotesUtils.requestBody(form, appointment.sensitive, allowSensitiveUpdate),
      deliusId: appointment.id,
      deliusVersionToUpdate,
      alertActive: isAlertSelected ?? appointment.alertActive,
      startTime,
      endTime,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      contactOutcomeCode: form.contactOutcome.code,
      attendanceData: didAttend ? form.attendanceData : undefined,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      supervisorOfficerCode: form.supervisor.code,
      supervisorTeamCode: form.supervisingTeam?.code,
      date: appointment.date,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      projectCode: form.project.code,
    }
  }

  private resolveAppointmentTimes(
    form: AppointmentOutcomeForm,
    appointment: AppointmentDto,
    didAttend: boolean,
  ): Pick<UpdateAppointmentDto, 'startTime' | 'endTime'> {
    if (!didAttend) {
      return { startTime: appointment.startTime, endTime: appointment.endTime }
    }

    return {
      startTime: form.startTime || appointment.startTime,
      endTime: form.endTime || appointment.endTime,
    }
  }

  private appointmentHasChangedSinceLoaded(formDeliusVersion: string, appointment: AppointmentDto): boolean {
    return formDeliusVersion !== appointment.version
  }
}
