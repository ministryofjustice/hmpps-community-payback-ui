import OutcomePage, { OutcomePageBody } from '../../../pages/courseCompletions/process/outcomePage'
import CourseCompletionFormService from '../../../services/forms/courseCompletionFormService'
import CourseCompletionService from '../../../services/courseCompletionService'
import BaseController, { StepViewDataParams } from './baseController'
import GovukFrontendDateInput, { GovUkFrontendDateInputItem } from '../../../forms/GovukFrontendDateInput'
import {
  GovUkSummaryListItem,
  ValidationErrors,
  ViewDataWithNotes,
  ViewDataWithTimeToCredit,
} from '../../../@types/user-defined'
import CourseCompletionUtils, { CourseDetails } from '../../../utils/courseCompletionUtils'
import { UnpaidWorkHoursDetails } from '../../../utils/unpaidWorkUtils'
import OffenderService from '../../../services/offenderService'
import NotesUtils from '../../../utils/components/notesUtils'
import AppointmentService from '../../../services/appointmentService'
import { EteCourseCompletionEventDto } from '../../../@types/shared'
import DateTimeFormats from '../../../utils/dateTimeUtils'

type ViewData = {
  dateItems: Array<GovUkFrontendDateInputItem>
  courseDetailsItems: CourseDetails
  requirementDetailsItems?: UnpaidWorkHoursDetails
  completionDetailsRows: GovUkSummaryListItem[]
  courseCompletion: EteCourseCompletionEventDto
} & ViewDataWithNotes &
  ViewDataWithTimeToCredit

export default class OutcomeController extends BaseController<OutcomePage> {
  constructor(
    page: OutcomePage,
    courseCompletionService: CourseCompletionService,
    formService: CourseCompletionFormService,
    private readonly offenderService: OffenderService,
    private readonly appointmentService: AppointmentService,
  ) {
    super(page, courseCompletionService, formService)
  }

  protected override async getStepViewData({
    req,
    res,
    formData,
    errors,
    courseCompletion,
  }: StepViewDataParams): Promise<ViewData> {
    const appointment = formData.appointmentIdToUpdate
      ? await this.appointmentService.getAppointment({
          // strictNullChecks-todo -- From initial strictNullChecks audit
          projectCode: formData.project,
          appointmentId: formData.appointmentIdToUpdate?.toString(),
          username: res.locals.user.username,
        })
      : undefined
    const timeToCredit = {
      hours: this.getPropertyValue({ propertyName: 'hours', req, formData: formData.timeToCredit ?? {} }),
      minutes: this.getPropertyValue({ propertyName: 'minutes', req, formData: formData.timeToCredit ?? {} }),
    }

    const completionDate = DateTimeFormats.isoToDateObj(courseCompletion.completionDateTime)
    const completionDay = completionDate.getDate()
    const completionMonth = completionDate.getMonth() + 1
    const completionYear = completionDate.getFullYear()

    const date = {
      day: this.getPropertyValue({ propertyName: 'date-day', req, formData }) || completionDay,
      month: this.getPropertyValue({ propertyName: 'date-month', req, formData }) || completionMonth,
      year: this.getPropertyValue({ propertyName: 'date-year', req, formData }) || completionYear,
    }
    const hasDateError = (errors as ValidationErrors<OutcomePageBody>)['date-day'] !== undefined
    const dateItems = GovukFrontendDateInput.getDateItemsFromStructuredDate(date, hasDateError)

    const courseDetailsItems = CourseCompletionUtils.formattedCourseDetails(courseCompletion)

    const { unpaidWorkDetails } = await this.offenderService.getOffenderSummary({
      username: res.locals.user.username,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      crn: formData.crn,
    })

    const courseCompletions = await this.courseCompletionService.getHistory({
      username: res.locals.user.username,
      id: courseCompletion.id,
    })

    const requirementDetailsItems = this.page.requirementDetailsItems(unpaidWorkDetails, formData.deliusEventNumber)

    return {
      ...NotesUtils.questionItems(req.body ?? {}, formData, appointment),
      timeToCredit,
      dateItems,
      courseDetailsItems,
      requirementDetailsItems,
      completionDetailsRows: CourseCompletionUtils.completionDetailsRows({
        courseCompletion,
        allCourseCompletions: courseCompletions,
      }),
      courseCompletion,
    }
  }
}
