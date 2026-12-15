import {
  AppointmentDto,
  CourseCompletionResolutionDto,
  ProjectOutcomeSummaryDto,
  ProviderTeamSummaryDto,
} from '../../../@types/shared'
import {
  GovUkSummaryListItem,
  UnpaidWorkDetailsDtoWithCount,
  ValidationErrors,
  YesOrNo,
} from '../../../@types/user-defined'
import GovukFrontendDateInput from '../../../forms/GovukFrontendDateInput'
import GovUkRadioGroup from '../../../forms/GovUkRadioGroup'
import paths from '../../../paths'
import { CourseCompletionForm } from '../../../services/forms/courseCompletionFormService'
import ReferenceDataService from '../../../services/referenceDataService'
import DateTimeFormats from '../../../utils/dateTimeUtils'
import NotesUtils from '../../../utils/components/notesUtils'
import BaseCourseCompletionFormPage from './baseCourseCompletionFormPage'
import { CourseCompletionPage } from './pathMap'
import UnpaidWorkUtils from '../../../utils/unpaidWorkUtils'

interface Body {
  alertPractitioner?: YesOrNo
}

interface PersonItems {
  courseCompletionId: string
  form: CourseCompletionForm
  formId?: string
  unpaidWorkDetails?: UnpaidWorkDetailsDtoWithCount
}

interface AppointmentItems {
  courseCompletionId: string
  form: CourseCompletionForm
  formId?: string
  teams?: ProviderTeamSummaryDto[]
  projects?: ProjectOutcomeSummaryDto[]
  canChangeAppointment: boolean
  appointment?: AppointmentDto
}

export default class ConfirmPage extends BaseCourseCompletionFormPage<Body> {
  protected page: CourseCompletionPage = 'confirm'

  protected getValidationErrors(body: Body) {
    const validationErrors: ValidationErrors<Body> = {}

    if (!body.alertPractitioner) {
      validationErrors.alertPractitioner = {
        text: 'Choose whether you want to send an alert',
      }
    }
    return validationErrors
  }

  getFormData(formData: CourseCompletionForm, _body: Body): CourseCompletionForm {
    // TODO: implement form data to save
    return formData
  }

  personItems({ courseCompletionId, form, formId, unpaidWorkDetails }: PersonItems): GovUkSummaryListItem[] {
    const rows = [
      {
        key: {
          text: 'CRN',
        },
        value: {
          text: form.crn,
        },
        actions: {
          items: [
            {
              href: this.pathWithFormId(
                paths.courseCompletions.process({ page: 'crn', id: courseCompletionId }),
                formId,
              ),
              text: 'Change',
              visuallyHiddenText: 'crn',
            },
          ],
        },
      },
    ] as GovUkSummaryListItem[]

    if (unpaidWorkDetails && unpaidWorkDetails.count !== 1) {
      rows.push(
        UnpaidWorkUtils.unpaidWorkSummaryItem(
          unpaidWorkDetails,
          this.pathWithFormId(paths.courseCompletions.process({ page: 'requirement', id: courseCompletionId }), formId),
        ),
      )
    }

    return rows
  }

  appointmentItems({
    courseCompletionId,
    form,
    formId,
    teams,
    projects,
    canChangeAppointment,
    appointment,
  }: AppointmentItems): GovUkSummaryListItem[] {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    return [
      this.teamRow(form, courseCompletionId, formId, teams),
      this.projectRow(form, courseCompletionId, formId, projects),
      canChangeAppointment ? this.appointmentTypeRow(form, courseCompletionId, canChangeAppointment, formId) : null,
      this.creditedTimeRow(form, courseCompletionId, formId),
      this.appointmentDateRow(form, courseCompletionId, formId),
      ...NotesUtils.checkYourAnswersRows(
        form,
        this.pathWithFormId(paths.courseCompletions.process({ page: 'outcome', id: courseCompletionId }), formId),
        appointment,
      ),
    ].filter(row => row)
  }

  requestBody(
    formData: CourseCompletionForm,
    body: Body,
    appointmentIsSensitive?: boolean,
  ): CourseCompletionResolutionDto {
    return {
      type: 'CREDIT_TIME',
      crn: formData.crn,
      creditTimeDetails: {
        ...NotesUtils.requestBody(formData, appointmentIsSensitive),
        appointmentIdToUpdate: formData.appointmentIdToUpdate,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        deliusEventNumber: formData.deliusEventNumber,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        date: DateTimeFormats.dateAndTimeInputsToIsoString(formData, 'date').date,
        minutesToCredit: DateTimeFormats.hoursAndMinutesToMinutes(
          // strictNullChecks-todo -- From initial strictNullChecks audit
          formData.timeToCredit.hours,
          // strictNullChecks-todo -- From initial strictNullChecks audit
          formData.timeToCredit.minutes,
        ),
        contactOutcomeCode: ReferenceDataService.attendedCompliedOutcome,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        projectCode: formData.project,
        alertActive: GovUkRadioGroup.nullableValueFromYesOrNoItem(body.alertPractitioner),
      },
    }
  }

  private appointmentDateRow(
    form: CourseCompletionForm,
    courseCompletionId: string,
    formId?: string,
  ): GovUkSummaryListItem {
    const dateIsComplete = GovukFrontendDateInput.dateIsComplete(form, 'date')
    const formattedDate = dateIsComplete
      ? GovukFrontendDateInput.getStructuredDate(form, 'date', true).formattedDate
      : undefined
    return {
      key: {
        text: 'Appointment date',
      },
      value: {
        text: formattedDate,
      },
      actions: {
        items: [
          {
            href: this.pathWithFormId(
              paths.courseCompletions.process({ page: 'outcome', id: courseCompletionId }),
              formId,
            ),
            text: 'Change',
            visuallyHiddenText: 'appointment date',
          },
        ],
      },
    }
  }

  private creditedTimeRow(
    form: CourseCompletionForm,
    courseCompletionId: string,
    formId?: string,
  ): GovUkSummaryListItem {
    const creditedTime = form.timeToCredit
      ? DateTimeFormats.hoursAndMinutesToHumanReadable(
          Number(form.timeToCredit.hours ?? 0),
          Number(form.timeToCredit.minutes ?? 0),
        )
      : undefined

    return {
      key: {
        text: 'Credited time',
      },
      value: {
        text: creditedTime,
      },
      actions: {
        items: [
          {
            href: this.pathWithFormId(
              paths.courseCompletions.process({ page: 'outcome', id: courseCompletionId }),
              formId,
            ),
            text: 'Change',
            visuallyHiddenText: 'credited time',
          },
        ],
      },
    }
  }

  private projectRow(
    form: CourseCompletionForm,
    courseCompletionId: string,
    formId?: string,
    projects?: ProjectOutcomeSummaryDto[],
  ): GovUkSummaryListItem {
    const selectedProject = projects?.find(project => project.projectCode === form.project)
    return {
      key: {
        text: 'Project',
      },
      value: {
        text: selectedProject?.projectName,
      },
      actions: {
        items: [
          {
            href: this.pathWithFormId(
              paths.courseCompletions.process({ page: 'project', id: courseCompletionId }),
              formId,
            ),
            text: 'Change',
            visuallyHiddenText: 'project',
          },
        ],
      },
    }
  }

  private appointmentTypeRow(
    form: CourseCompletionForm,
    courseCompletionId: string,
    canChangeAppointment: boolean,
    formId?: string,
  ): GovUkSummaryListItem {
    return {
      key: {
        text: 'Appointment type',
      },
      value: {
        text: form.appointmentIdToUpdate ? 'Existing appointment' : 'New appointment',
      },
      actions: {
        items: canChangeAppointment
          ? [
              {
                href: this.pathWithFormId(
                  paths.courseCompletions.process({ page: 'appointments', id: courseCompletionId }),
                  formId,
                ),
                text: 'Change',
                visuallyHiddenText: 'appointment type',
              },
            ]
          : [],
      },
    }
  }

  private teamRow(
    form: CourseCompletionForm,
    courseCompletionId: string,
    formId?: string,
    teams?: Array<ProviderTeamSummaryDto>,
  ): GovUkSummaryListItem {
    const selectedTeam = teams?.find(team => team.code === form.team)
    return {
      key: {
        text: 'Project team',
      },
      value: {
        text: selectedTeam?.name,
      },
      actions: {
        items: [
          {
            href: this.pathWithFormId(
              paths.courseCompletions.process({ page: 'project', id: courseCompletionId }),
              formId,
            ),
            text: 'Change',
            visuallyHiddenText: 'project team',
          },
        ],
      },
    }
  }
}
