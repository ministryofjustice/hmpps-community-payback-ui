import { GovUkSummaryListItem, ValidationErrors, YesOrNo } from '../../../@types/user-defined'
import { CreateAppointmentForm } from '../../../services/forms/appointmentFormService'
import DateTimeFormats from '../../../utils/dateTimeUtils'
import NotesUtils from '../../../utils/components/notesUtils'
import ComplianceQuestions from '../../../utils/components/complianceQuestions'
import StartAndEndTimeQuestion from '../../../utils/components/startAndEndTimeQuestion'
import AlertPractitionerQuestion, {
  AlertPractitionerQuestionViewData,
} from '../../../utils/components/alertPractitionerQuestion'
import { buildOtherEtePath, OtherEteFormPage } from './pathMap'

export type ConfirmPageBody = {
  alertPractitioner?: YesOrNo
}

export default class ConfirmPage {
  static formItems(form: CreateAppointmentForm, formId?: string): GovUkSummaryListItem[] {
    const items: GovUkSummaryListItem[] = []

    if (form.options?.showRegionQuestion) {
      items.push({
        key: { text: 'Region' },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        value: { text: form.provider.name },
        actions: ConfirmPage.changeLink('region', 'region', formId),
      })
    }

    return [
      ...items,
      {
        key: { text: 'Project team' },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        value: { text: form.projectTeam.name },
        actions: ConfirmPage.changeLink('project', 'project team', formId),
      },
      {
        key: { text: 'Project' },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        value: { text: form.project.name },
        actions: ConfirmPage.changeLink('project', 'project', formId),
      },
      {
        key: { text: 'Date' },
        value: { text: DateTimeFormats.isoDateToUIDate(form.date) },
        actions: ConfirmPage.changeLink('outcome', 'date', formId),
      },
      {
        key: { text: 'Outcome' },
        value: { text: form.contactOutcome?.name },
        actions: ConfirmPage.changeLink('outcome', 'attendance outcome', formId),
      },
      {
        key: { text: 'Start and end time' },
        value: { html: StartAndEndTimeQuestion.getAnswerSummary(form) },
        actions: ConfirmPage.changeLink('outcome', 'start and end time', formId),
      },
      {
        key: { text: 'Compliance' },
        value: { html: ComplianceQuestions.getAnswerSummary(form) },
        actions: ConfirmPage.changeLink('compliance', 'compliance', formId),
      },
      ...NotesUtils.checkYourAnswersRows(form, buildOtherEtePath('outcome', formId)),
    ]
  }

  static alertQuestionDetails(form: CreateAppointmentForm): AlertPractitionerQuestionViewData {
    return AlertPractitionerQuestion.viewData(form, form.alertActive)
  }

  static isAlertSelected(body: ConfirmPageBody): boolean | null {
    return AlertPractitionerQuestion.isAlertSelected(body)
  }

  static validate(body: ConfirmPageBody): ValidationErrors<ConfirmPageBody> {
    return AlertPractitionerQuestion.validate(body)
  }

  private static changeLink(page: OtherEteFormPage, visuallyHiddenText: string, formId?: string) {
    return {
      items: [
        {
          href: buildOtherEtePath(page, formId),
          text: 'Change',
          visuallyHiddenText,
        },
      ],
    }
  }
}
