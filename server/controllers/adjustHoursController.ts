import type { Request, RequestHandler, Response } from 'express'
import OffenderService from '../services/offenderService'
import Offender from '../models/offender'
import AdjustHoursPage from '../pages/adjustHoursPage'
import ReferenceDataService from '../services/referenceDataService'
import paths from '../paths'
import AdjustmentFormService from '../services/forms/adjustmentFormService'
import { CreateAdjustmentDto } from '../@types/shared'
import DateTimeFormats from '../utils/dateTimeUtils'
import MojDateInput from '../forms/mojDateInput'
import { pathWithQuery } from '../utils/utils'
import AdjustHoursConfirmPage from '../pages/adjustHoursConfirmPage'
import { catchApiValidationErrorOrPropagate, generateErrorTextList } from '../utils/errorUtils'

export default class AdjustHoursController {
  constructor(
    private readonly offenderService: OffenderService,
    private readonly referenceDataService: ReferenceDataService,
    private readonly adjustmentFormService: AdjustmentFormService,
  ) {}

  update(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, deliusEventNumber } = req.params

      const existingFormId = req.query.form?.toString()
      const form = existingFormId
        ? await this.adjustmentFormService.getForm(existingFormId, res.locals.user.username)
        : await this.adjustmentFormService.createAdjustmentForm(
            res.locals.user.username,
            req.query as Record<string, string>,
          )

      const formData = 'data' in form ? form.data : form
      const formKey = 'key' in form ? form.key.id : existingFormId

      res.locals.audit = {
        subjectType: 'CRN',
        subjectId: crn,
      }

      const offenderSummary = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn,
      })

      const adjustmentReasons = await this.referenceDataService.getAdjustmentReasons(res.locals.user.username)
      const offender = new Offender(offenderSummary.offender)

      const adjustHoursPage = new AdjustHoursPage()

      const viewData = {
        ...adjustHoursPage.viewData({
          offender,
          body: req.body,
          adjustmentReasons,
          deliusEventNumber,
          formData,
        }),
        form: formKey,
        preventDoubleClick: true,
      }

      return res.render('people/adjustHours/update', viewData)
    }
  }

  submitUpdate(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, deliusEventNumber } = req.params

      const formId = req.body.form
      const form = await this.adjustmentFormService.getForm(formId, res.locals.user.username)

      res.locals.audit = {
        subjectType: 'CRN',
        subjectId: crn,
      }

      const offenderSummary = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn,
      })

      const adjustHoursPage = new AdjustHoursPage()

      const { hasErrors, errors, errorSummary } = adjustHoursPage.validationErrors(req.body)

      if (hasErrors) {
        const adjustmentReasons = await this.referenceDataService.getAdjustmentReasons(res.locals.user.username)
        const offender = new Offender(offenderSummary.offender)

        const viewData = {
          ...adjustHoursPage.viewData({
            offender,
            body: req.body,
            adjustmentReasons,
            deliusEventNumber,
          }),
          errorSummary,
          errors,
          preventDoubleClick: true,
          form: formId,
        }

        return res.render('people/adjustHours/update', viewData)
      }

      const data: CreateAdjustmentDto = {
        ...form,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        type: form.type,
        minutes: DateTimeFormats.hoursAndMinutesToMinutes(req.body.hours, req.body.minutes),
        adjustmentReasonId: req.body.reasonCode,
        adjustmentDate: MojDateInput.toIsoDate(req.body.date),
      }

      await this.adjustmentFormService.saveForm(formId, res.locals.user.username, data)

      return res.redirect(
        pathWithQuery(
          paths.people.adjustHours.confirm({ crn, deliusEventNumber }),
          // strictNullChecks-todo -- From initial strictNullChecks audit
          { form: formId, originalPath: form.originalPath },
          { encode: true },
        ),
      )
    }
  }

  confirm(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, deliusEventNumber } = req.params

      const formId = req.query.form?.toString()
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const form = await this.adjustmentFormService.getForm(formId, res.locals.user.username)

      res.locals.audit = {
        subjectType: 'CRN',
        subjectId: crn,
      }

      const offenderSummary = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn,
      })

      const adjustmentReasons = await this.referenceDataService.getAdjustmentReasons(res.locals.user.username)
      const offender = new Offender(offenderSummary.offender)

      const adjustHoursConfirmPage = new AdjustHoursConfirmPage()

      const errorList = generateErrorTextList(res.locals.errorMessages)

      const viewData = {
        ...adjustHoursConfirmPage.viewData({
          offender,
          deliusEventNumber,
          form,
          formId,
          adjustmentReasons,
          upwDetails: offenderSummary.unpaidWorkDetails,
        }),
        preventDoubleClick: true,
        errorList,
      }

      return res.render('people/adjustHours/confirm', viewData)
    }
  }

  submitConfirm(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, deliusEventNumber } = req.params

      const formId = req.query.form?.toString()
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const form = await this.adjustmentFormService.getForm(formId, res.locals.user.username)

      res.locals.audit = {
        subjectType: 'CRN',
        subjectId: crn,
      }

      const adjustHoursConfirmPage = new AdjustHoursConfirmPage()

      const payload = adjustHoursConfirmPage.requestBody(form)

      try {
        await this.offenderService.createAdjustment(
          { username: res.locals.user.username, deliusEventNumber: Number(deliusEventNumber), crn },
          payload,
        )

        req.flash('success', 'Adjustment recorded')
        return res.redirect(paths.people.appointments({ crn, deliusEventNumber, appointmentSection: 'adjustments' }))
      } catch (error) {
        return catchApiValidationErrorOrPropagate(
          req,
          res,
          error,
          // strictNullChecks-todo -- From initial strictNullChecks audit
          adjustHoursConfirmPage.updatePath(crn, deliusEventNumber, formId),
        )
      }
    }
  }
}
