import { randomUUID } from 'crypto'
import {
  AppointmentDto,
  AttendanceDataDto,
  ContactOutcomeDto,
  ProjectDto,
  ProjectTypeDto,
  ProviderSummaryDto,
  ProviderTeamSummaryDto,
  SupervisorSummaryDto,
} from '../../@types/shared'
import { BodyWithNotes } from '../../@types/user-defined'
import FormClient, { FormKey } from '../../data/formClient'
import BaseFormService from './baseFormService'

export const APPOINTMENT_UPDATE_FORM_TYPE = 'APPOINTMENT_UPDATE_ADMIN'

export type AppointmentOutcomeForm = {
  /**
   * The appointment version from Delius
   */
  deliusVersion?: string
  /**
   * The start local time of the appointment
   */
  startTime?: string
  /**
   * The end local time of the appointment
   */
  endTime?: string
  contactOutcome?: ContactOutcomeDto
  supervisor?: SupervisorSummaryDto
  supervisingTeam?: ProviderTeamSummaryDto
  attendanceData?: AttendanceDataDto
  originalSearch: Record<string, string>
  appointments?: Array<{ id: number; deliusVersion: string }>
  projectTeam?: ProviderTeamSummaryDto
  project?: {
    code: string
    name: string
  }
  provider?: {
    code: string
    name: string
  }
  projectTypeGroup: ProjectTypeDto['group']
  date: string
  options?: {
    showRegionQuestion?: boolean
    showPersonQuestions?: boolean
  }
  originalPath?: string
  alertActive?: boolean | null
} & BodyWithNotes

export type CreateAppointmentForm = Omit<AppointmentOutcomeForm, 'deliusVersion'> & {
  crn: string
  deliusEventNumber: string
  originalParams: { projectCode?: string; date?: string; crn?: string; deliusEventNumber?: string }
}

export interface Form<T extends AppointmentOutcomeForm> {
  key: FormKey
  data: T
}

export default class AppointmentFormService extends BaseFormService<AppointmentOutcomeForm> {
  constructor(formClient: FormClient) {
    super(formClient, APPOINTMENT_UPDATE_FORM_TYPE)
  }

  async createBulkForm(
    project: ProjectDto,
    date: string,
    username: string,
    query: Record<string, string>,
  ): Promise<Form<AppointmentOutcomeForm>> {
    const { originalPath, ...originalSearch } = query
    const form = {
      key: this.getFormKey(randomUUID()),
      data: {
        ...this.projectData(project),
        projectTypeGroup: project.projectType.group,
        originalSearch,
        date,
        originalPath,
      },
    }

    await this.saveForm(form.key.id, username, form.data)

    return form
  }

  async createUpdateAppointmentForm(
    appointment: AppointmentDto,
    project: ProjectDto,
    username: string,
    query: Record<string, string>,
  ): Promise<Form<AppointmentOutcomeForm>> {
    const { originalPath, ...originalSearch } = query
    const form = {
      key: this.getFormKey(randomUUID()),
      data: {
        ...this.projectData(project),
        deliusVersion: appointment.version,
        startTime: appointment.startTime,
        endTime: appointment.endTime,
        contactOutcome: {
          code: appointment.contactOutcomeCode,
        } as ContactOutcomeDto,
        attendanceData: appointment.attendanceData,
        supervisingTeam: {
          code: appointment.supervisingTeamCode,
        } as ProviderTeamSummaryDto,
        supervisor: {
          code: appointment.supervisorOfficerCode,
        } as SupervisorSummaryDto,
        sensitive: appointment.sensitive,
        originalSearch,
        date: appointment.date,
        projectTypeGroup: project.projectType.group,
        originalPath,
      },
    }

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await this.saveForm(form.key.id, username, form.data)

    // strictNullChecks-todo -- From initial strictNullChecks audit
    return form
  }

  async createNewAppointmentForm({
    username,
    query,
    crn,
    deliusEventNumber,
    project,
    date,
    originalParams,
    projectTypeGroup,
    options,
    provider,
  }: {
    username: string
    query: Record<string, string>
    crn: string
    deliusEventNumber: string
    project?: ProjectDto
    date?: string
    originalParams: CreateAppointmentForm['originalParams']
    projectTypeGroup: ProjectTypeDto['group']
    options?: AppointmentOutcomeForm['options']
    provider?: ProviderSummaryDto
  }): Promise<Form<CreateAppointmentForm>> {
    const { originalPath, ...originalSearch } = query
    const form = {
      key: this.getFormKey(randomUUID()),
      data: {
        ...this.projectData(project, provider),
        projectTypeGroup,
        originalSearch,
        crn,
        deliusEventNumber,
        date,
        originalParams,
        options: {
          showRegionQuestion: !project && !provider,
          ...options,
        },
        originalPath,
      },
    }

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await this.saveForm(form.key.id, username, form.data)

    // strictNullChecks-todo -- From initial strictNullChecks audit
    return form
  }

  private projectData(
    project?: ProjectDto,
    provider?: ProviderSummaryDto,
  ): Pick<AppointmentOutcomeForm, 'project' | 'projectTeam' | 'provider'> {
    if (!project) {
      return { provider }
    }

    return {
      projectTeam: { code: project.teamCode, name: project.teamName },
      project: { code: project.projectCode, name: project.projectName },
      provider: provider ?? { code: project.providerCode, name: project.providerName },
    }
  }
}
