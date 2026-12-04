import { ProjectTypeDto } from '../../@types/shared'
import {
  AppointmentOrSession,
  AppointmentOrSessionParams,
  AppointmentUpdatePagePathData,
  GovUkSummaryList,
  PageHeader,
} from '../../@types/user-defined'
import { AppointmentOutcomeForm } from '../../services/forms/appointmentFormService'
import paths from '../../paths'
import SessionUtils from '../../utils/sessionUtils'
import { originalPathOr, pathWithQuery } from '../../utils/utils'
import { AppointmentPage } from './pathMap'
import PageWithValidation from '../pageWithValidation'
import DateTimeFormats from '../../utils/dateTimeUtils'
import AppointmentUtils from '../../utils/appointmentUtils'

type AppointmentUpdateViewData = AppointmentUpdatePagePathData & {
  selectedPeopleCard?: GovUkSummaryList
  heading: PageHeader
}

type PathData = {
  projectCode: string
  date: string
  appointmentId?: string
}

export default abstract class BaseAppointmentUpdatePage<TBody = unknown, TContext = unknown> extends PageWithValidation<
  TBody,
  TContext
> {
  protected abstract page: AppointmentPage

  protected abstract nextPage(form?: AppointmentOutcomeForm): AppointmentPage | undefined

  protected abstract backPage(
    pathData: AppointmentOrSessionParams,
    form?: AppointmentOutcomeForm,
  ): AppointmentPage | undefined

  protected abstract getForm(form: AppointmentOutcomeForm, query: TBody, context: TContext): AppointmentOutcomeForm

  exitForm(
    pathData: AppointmentOrSessionParams,
    projectTypeGroup: ProjectTypeDto['group'],
    form: AppointmentOutcomeForm,
  ): string {
    if (projectTypeGroup === 'INDIVIDUAL') {
      return originalPathOr(
        form,
        pathWithQuery(paths.projects.show({ projectCode: pathData.projectCode }), form.originalSearch),
      )
    }
    return originalPathOr(form, SessionUtils.getSessionPath(pathData, form.originalSearch))
  }

  next({
    pathData,
    formId,
    form,
  }: {
    pathData?: AppointmentOrSessionParams
    formId?: string
    form?: AppointmentOutcomeForm
  }) {
    const nextPage = this.nextPage(form)

    if (!nextPage) {
      throw new Error('No next page configured')
    }

    return this.buildPath(nextPage, pathData, formId)
  }

  updateForm(form: AppointmentOutcomeForm, query: TBody, context: TContext): AppointmentOutcomeForm {
    return this.getForm(form, query, context)
  }

  updatePath(pathData?: AppointmentOrSessionParams, formId?: string) {
    return this.buildPath(this.page, pathData, formId)
  }

  protected backPath(
    pathData?: AppointmentOrSessionParams,
    originalSearch?: Record<string, string>,
    formId?: string,
    form?: AppointmentOutcomeForm,
  ) {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    const backPage = this.backPage(pathData, form)

    if (!backPage) {
      return undefined
    }

    return this.buildPath(backPage, pathData, formId, originalSearch)
  }

  commonViewData({
    appointmentOrSession,
    originalSearch,
    form,
    formId,
    pathData,
  }: {
    appointmentOrSession: AppointmentOrSession
    originalSearch?: Record<string, string>
    form: AppointmentOutcomeForm
    formId?: string
    pathData: PathData
  }): AppointmentUpdateViewData {
    const viewData: AppointmentUpdateViewData = {
      ...this.paths({ pathData, originalSearch, form, formId }),
      heading: this.buildHeading(appointmentOrSession, form),
    }

    const { session } = appointmentOrSession
    if (session && this.page !== 'confirm-details') {
      viewData.selectedPeopleCard = SessionUtils.selectedPeopleCard(
        pathData,
        session.appointmentSummaries,
        form.appointments ?? [],
        // strictNullChecks-todo -- From initial strictNullChecks audit
        formId,
      )
    }

    return viewData
  }

  paths({
    pathData,
    originalSearch,
    form,
    formId,
  }: {
    pathData?: AppointmentOrSessionParams
    form: AppointmentOutcomeForm
    originalSearch?: Record<string, string>
    formId?: string
  }): AppointmentUpdatePagePathData {
    return {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      backLink: this.backPath(pathData, originalSearch, formId, form),
      updatePath: this.updatePath(pathData, formId),
      form: formId,
    }
  }

  private buildHeading({ appointment, session }: AppointmentOrSession, form: AppointmentOutcomeForm) {
    if (appointment) {
      return AppointmentUtils.appointmentHeading(appointment.offender, form.projectTypeGroup)
    }
    return {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      title: session.projectName,
      caption: 'Bulk update',
      // strictNullChecks-todo -- From initial strictNullChecks audit
      description: `Date: ${DateTimeFormats.isoDateToUIDate(session.date)}`,
    }
  }

  protected pathWithFormId(path: string, formId?: string): string {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    return pathWithQuery(path, { form: formId })
  }

  protected buildPath(
    page: AppointmentPage,
    pathData?: AppointmentOrSessionParams,
    formId?: string,
    originalSearch?: Record<string, string>,
  ): string {
    if (!pathData) {
      return this.pathWithFormId(paths.appointments.create({ page }), formId)
    }
    if (pathData.appointmentId) {
      return pathWithQuery(
        this.pathWithFormId(
          paths.appointments.update({
            projectCode: pathData.projectCode,
            appointmentId: pathData.appointmentId,
            page,
          }),
          formId,
        ),
        originalSearch,
      )
    }

    if (pathData.date) {
      return pathWithQuery(
        this.pathWithFormId(
          paths.sessions.update({
            projectCode: pathData.projectCode,
            date: pathData.date,
            page,
          }),
          formId,
        ),
        originalSearch,
      )
    }

    throw new Error('Path must have an appointment ID or session date')
  }
}
