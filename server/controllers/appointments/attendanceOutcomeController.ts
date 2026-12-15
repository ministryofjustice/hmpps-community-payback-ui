import type { Request, Response } from 'express'
import AppointmentService from '../../services/appointmentService'
import ReferenceDataService from '../../services/referenceDataService'
import AttendanceOutcomePage, {
  AttendanceOutcomeBody,
  AttendanceOutcomeContext,
} from '../../pages/appointments/attendanceOutcomePage'
import AppointmentFormService, { AppointmentOutcomeForm } from '../../services/forms/appointmentFormService'
import SessionService from '../../services/sessionService'
import OffenderService from '../../services/offenderService'
import BaseAppointmentController, {
  AppointmentStepViewDataParams,
  ContextDataParams,
} from './baseAppointmentController'

export default class AttendanceOutcomeController extends BaseAppointmentController<AttendanceOutcomePage> {
  constructor(
    appointmentService: AppointmentService,
    private readonly referenceDataService: ReferenceDataService,
    appointmentFormService: AppointmentFormService,
    sessionService: SessionService,
    offenderService: OffenderService,
  ) {
    super(new AttendanceOutcomePage(), appointmentService, appointmentFormService, sessionService, offenderService)
  }

  protected getTemplatePath(): string {
    return 'appointments/update/attendanceOutcome'
  }

  protected async getContextData({
    res,
    form,
    excludeNonAttendedOutcomes,
  }: ContextDataParams): Promise<AttendanceOutcomeContext> {
    const outcomes = await this.referenceDataService.getAvailableContactOutcomes(res.locals.user.username)
    let { contactOutcomes } = outcomes

    if (excludeNonAttendedOutcomes) {
      contactOutcomes = outcomes.contactOutcomes.filter(outcome => outcome.attended)
    }

    return { contactOutcomes, form }
  }

  protected async getStepViewData({
    appointmentOrSession,
    form,
    req,
    contextData,
    isSingleAppointment,
  }: AppointmentStepViewDataParams): Promise<object> {
    const { contactOutcomes } = contextData as AttendanceOutcomeContext
    const query = req.body as Record<string, unknown>
    const { appointment } = appointmentOrSession ?? {}
    return this.page.viewData(appointment, form, contactOutcomes, query as AttendanceOutcomeBody, isSingleAppointment)
  }

  protected async getUpdatedForm(
    req: Request,
    _res: Response,
    form: AppointmentOutcomeForm,
    contextData?: AttendanceOutcomeContext,
  ): Promise<AppointmentOutcomeForm> {
    const query = (req.method === 'GET' ? req.query : req.body) as AttendanceOutcomeBody

    // strictNullChecks-todo -- From initial strictNullChecks audit
    return this.page.updateForm(form, query, contextData)
  }
}
