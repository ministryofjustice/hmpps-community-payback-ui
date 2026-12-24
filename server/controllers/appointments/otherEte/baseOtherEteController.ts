import type { Request, RequestHandler, Response } from 'express'
import { NotFound } from 'http-errors'
import PageWithValidatedData from '../../../pages/pageWithValidatedData'
import { buildOtherEtePath, OtherEteFormPage } from '../../../pages/appointments/otherEte/pathMap'
import AppointmentFormService, { CreateAppointmentForm } from '../../../services/forms/appointmentFormService'
import OffenderService from '../../../services/offenderService'
import AppointmentUtils from '../../../utils/appointmentUtils'
import paths from '../../../paths'
import { IFormPageController, ValidatedDataOrValidationErrors } from '../../../@types/user-defined'
import { pathWithOriginalPath } from '../../../utils/utils'

export type OtherEteStepViewDataParams<TContext> = {
  req: Request
  res: Response
  form: CreateAppointmentForm
  contextData: TContext
}

export default abstract class BaseOtherEteController<
  TBody,
  TValidated,
  TContext = unknown,
> implements IFormPageController {
  constructor(
    protected readonly formService: AppointmentFormService,
    protected readonly offenderService: OffenderService,
  ) {}

  protected abstract pageName: OtherEteFormPage

  protected abstract nextPage(form: CreateAppointmentForm): OtherEteFormPage

  protected abstract backPage(form: CreateAppointmentForm): OtherEteFormPage | undefined

  protected abstract templatePath: string

  protected abstract getContextData(params: {
    req: Request
    res: Response
    form: CreateAppointmentForm
  }): Promise<TContext>

  protected abstract getStepViewData(params: OtherEteStepViewDataParams<TContext>): Promise<object>

  protected abstract validate(query: TBody, contextData: TContext): ValidatedDataOrValidationErrors<TBody, TValidated>

  protected abstract updateForm(
    form: CreateAppointmentForm,
    data: TValidated,
    contextData: TContext,
  ): CreateAppointmentForm

  show(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { username } = res.locals.user
      const formId = req.query.form?.toString()

      if (!formId) {
        throw new NotFound()
      }

      const form = (await this.formService.getForm(formId, username)) as CreateAppointmentForm

      const contextData = await this.getContextData({ req, res, form })

      res.locals.audit = { subjectType: 'CRN', subjectId: form.crn }

      const viewData = {
        ...(await this.commonViewData({ res, form, formId })),
        ...(await this.getStepViewData({ req, res, form, contextData })),
        errors: {},
      }

      return res.render(this.templatePath, viewData)
    }
  }

  submitUpdate(): RequestHandler {
    return async (req: Request, res: Response, next) => {
      const formId = req.query.form?.toString()

      if (!formId) {
        return this.show()(req, res, next)
      }

      const { username } = res.locals.user

      const form = (await this.formService.getForm(formId, username)) as CreateAppointmentForm
      const contextData = await this.getContextData({ req, res, form })
      const validationResult = PageWithValidatedData.validateUsing(
        req.body,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        (query, additionalParams) => this.validate(query, additionalParams),
        contextData,
      )

      res.locals.audit = { subjectType: 'CRN', subjectId: form.crn }

      if (validationResult.hasErrors === true) {
        const viewData = {
          ...(await this.commonViewData({ res, form, formId })),
          ...(await this.getStepViewData({ req, res, form, contextData })),
          errors: validationResult.errors,
          errorSummary: validationResult.errorSummary,
        }

        return res.render(this.templatePath, viewData)
      }

      const updatedForm = this.updateForm(form, validationResult.data, contextData)
      await this.formService.saveForm(formId, username, updatedForm)

      return res.redirect(buildOtherEtePath(this.nextPage(updatedForm), formId))
    }
  }

  private async commonViewData({ res, form, formId }: { res: Response; form: CreateAppointmentForm; formId: string }) {
    const offenderSummary = await this.offenderService.getOffenderSummary({
      username: res.locals.user.username,
      crn: form.crn,
    })

    const backPage = this.backPage(form)
    const backLink = backPage
      ? buildOtherEtePath(backPage, formId)
      : pathWithOriginalPath(
          paths.people.createAppointment({ crn: form.crn, deliusEventNumber: form.deliusEventNumber }),
          form.originalPath,
        )

    return {
      heading: AppointmentUtils.appointmentHeading(offenderSummary.offender, form.projectTypeGroup),
      backLink,
      updatePath: buildOtherEtePath(this.pageName, formId),
      form: formId,
    }
  }
}
