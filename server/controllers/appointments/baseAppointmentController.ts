import type { Request, RequestHandler, Response } from 'express'
import BaseAppointmentUpdatePage from '../../pages/appointments/baseAppointmentUpdatePage'
import AppointmentService from '../../services/appointmentService'
import AppointmentFormService, {
  AppointmentOutcomeForm,
  CreateAppointmentForm,
} from '../../services/forms/appointmentFormService'
import SessionService from '../../services/sessionService'
import {
  AppointmentOrSessionParams,
  AppointmentOrSession,
  ValidationErrors,
  IAppointmentFormPageController,
} from '../../@types/user-defined'
import AppointmentUtils from '../../utils/appointmentUtils'
import getAppointmentOrSession from '../shared/getAppointmentOrSession'
import OffenderService from '../../services/offenderService'
import { CommonCaseDetailsSummaryDto } from '../../@types/shared'

export type AppointmentStepViewDataParams = {
  req: Request
  res: Response
  appointmentOrSession: AppointmentOrSession | undefined
  form: AppointmentOutcomeForm
  formId?: string
  errors: ValidationErrors<unknown>
  contextData?: unknown
  isSingleAppointment: boolean
  offenderSummary?: CommonCaseDetailsSummaryDto
}

export type ContextDataParams = {
  req: Request
  res: Response
  form: AppointmentOutcomeForm
  appointmentOrSession?: AppointmentOrSession
  excludeNonAttendedOutcomes?: boolean
}

export default abstract class BaseAppointmentController<
  TPage extends BaseAppointmentUpdatePage<unknown>,
> implements IAppointmentFormPageController {
  constructor(
    protected readonly page: TPage,
    protected readonly appointmentService: AppointmentService,
    protected readonly appointmentFormService: AppointmentFormService,
    protected readonly sessionService: SessionService,
    protected readonly offenderService: OffenderService,
  ) {}

  create(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { formId, form } = await this.getForm(req, res)
      const contextData = await this.getContextData({ req, res, form, excludeNonAttendedOutcomes: true })

      const paths = this.page.paths({
        form,
        formId,
      })

      const offenderSummary = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn: (form as CreateAppointmentForm).crn,
      })

      const heading = AppointmentUtils.appointmentHeading(offenderSummary.offender, form.projectTypeGroup)

      const stepViewData = await this.getStepViewData({
        req,
        res,
        appointmentOrSession: undefined,
        form,
        formId,
        errors: {},
        contextData,
        isSingleAppointment: true,
        offenderSummary,
      })

      res.render(this.getTemplatePath(), { ...paths, heading, ...stepViewData })
    }
  }

  show(): RequestHandler {
    return async (req: Request, res: Response) => {
      const appointmentOrSessionParams = req.params as unknown as AppointmentOrSessionParams

      const appointmentOrSession = await getAppointmentOrSession({
        appointmentOrSessionParams,
        res,
        appointmentService: this.appointmentService,
        sessionService: this.sessionService,
      })

      const { formId, form } = await this.getForm(req, res)
      const contextData = await this.getContextData({ req, res, form, appointmentOrSession })
      const pathData = { ...appointmentOrSessionParams, date: this.getDate(appointmentOrSession) }

      const viewData = {
        // strictNullChecks-todo -- From initial strictNullChecks audit
        ...this.page.commonViewData({ pathData, appointmentOrSession, form, formId }),
        ...(await this.getStepViewData({
          req,
          res,
          appointmentOrSession,
          form,
          formId,
          errors: {},
          contextData,
          isSingleAppointment: this.isSingleAppointment(appointmentOrSessionParams),
        })),
      }

      res.render(this.getTemplatePath(), viewData)
    }
  }

  submitCreate(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { formId, form } = await this.getForm(req, res)
      const paths = this.page.paths({
        form,
        formId,
      })

      const offenderSummary = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn: (form as CreateAppointmentForm).crn,
      })

      const contextData = await this.getContextData({ req, res, form, excludeNonAttendedOutcomes: true })
      const { errors, hasErrors, errorSummary } = this.page.validationErrors(req.body, contextData)

      if (hasErrors) {
        const viewData = {
          heading: AppointmentUtils.appointmentHeading(offenderSummary.offender, form.projectTypeGroup),
          ...paths,
          ...(await this.getStepViewData({
            req,
            res,
            appointmentOrSession: undefined,
            form,
            formId,
            errors,
            contextData,
            isSingleAppointment: true,
            offenderSummary,
          })),
          errorSummary,
          errors,
        }

        return res.render(this.getTemplatePath(), viewData)
      }

      const updatedForm = await this.page.updateForm(form, req.body, contextData)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      await this.appointmentFormService.saveForm(formId, res.locals.user.username, updatedForm)

      return res.redirect(
        this.page.next({
          form: updatedForm,
          formId,
        }),
      )
    }
  }

  submitUpdate(): RequestHandler {
    return async (req: Request, res: Response) => {
      const appointmentOrSessionParams = req.params as unknown as AppointmentOrSessionParams

      const { formId, form } = await this.getForm(req, res)

      const appointmentOrSession = await getAppointmentOrSession({
        appointmentOrSessionParams,
        res,
        appointmentService: this.appointmentService,
        sessionService: this.sessionService,
      })

      const contextData = await this.getContextData({ req, res, form, appointmentOrSession })
      const { errors, hasErrors, errorSummary } = this.page.validationErrors(req.body, contextData)
      const pathData = { ...appointmentOrSessionParams, date: this.getDate(appointmentOrSession) }

      if (hasErrors) {
        const viewData = {
          // strictNullChecks-todo -- From initial strictNullChecks audit
          ...this.page.commonViewData({ pathData, appointmentOrSession, form, formId }),
          ...(await this.getStepViewData({
            req,
            res,
            appointmentOrSession,
            form,
            formId,
            errors,
            contextData,
            isSingleAppointment: this.isSingleAppointment(appointmentOrSessionParams),
          })),
          errorSummary,
          errors,
        }

        return res.render(this.getTemplatePath(), viewData)
      }

      const updatedForm = await this.page.updateForm(form, req.body, contextData)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      await this.appointmentFormService.saveForm(formId, res.locals.user.username, updatedForm)

      return res.redirect(
        this.page.next({
          pathData: appointmentOrSessionParams,
          form: updatedForm,
          formId,
        }),
      )
    }
  }

  protected abstract getStepViewData(args: AppointmentStepViewDataParams): Promise<object>

  protected async getContextData(_args: ContextDataParams): Promise<unknown> {
    return {}
  }

  protected async getForm(req: Request, res: Response): Promise<{ formId?: string; form: AppointmentOutcomeForm }> {
    const formId = (req.query?.form || req.body?.form)?.toString()

    if (!formId) {
      throw new Error('Form ID is required')
    }

    const form = await this.appointmentFormService.getForm(formId, res.locals.user.username)

    return { formId, form }
  }

  protected abstract getTemplatePath(): string

  private isSingleAppointment(params: AppointmentOrSessionParams): boolean {
    return !params.date
  }

  private getDate(appointmentOrSession?: AppointmentOrSession) {
    return appointmentOrSession?.appointment?.date || appointmentOrSession?.session?.date
  }
}
