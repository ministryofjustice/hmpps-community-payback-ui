import type { Response, RequestHandler } from 'express'
import type { Readable } from 'stream'
import {
  AppointmentDto,
  ProjectTypeDto,
  AppointmentSummaryDto,
  ProjectDto,
  CommonUnpaidWorkDetailsDto,
} from '../shared'
import ReferenceDataService from '../../services/referenceDataService'

type PageHeader = { title: string; caption: string; description?: string }

export type AppointmentUpdatePagePathData = {
  backLink: string
  updatePath: string
  form?: string
}

export type AppointmentUpdateQuery = {
  form?: string
}

export interface AuditParams {
  action: string
  username: string
  details: Record<string, string>
  correlationId: string
  subjectType?: string
  subjectId?: string
}

export interface BaseRequest {
  username: string
}

export type UploadedFile = { buffer: Buffer; originalname: string }

export type DocumentDownload = {
  stream: Readable
  contentType?: string
  contentDisposition?: string
  contentLength?: string
}

export type PagedRequest = {
  page?: number
  size?: number
  sort?: Array<string>
}

export interface GetProjectsRequest extends BaseRequest, PagedRequest {
  providerCode: string
  teamCode: string
  projectTypeGroup: ProjectTypeDto['group']
  overdueDays?: number
}

export interface GetSessionsRequest extends BaseRequest, PagedRequest {
  providerCode: string
  teamCode: string
  projectType?: string[]
  startDate: string
  endDate: string
}

export interface GetProjectRequest extends BaseRequest {
  projectCode: string
}

export interface GetSessionRequest extends GetProjectRequest {
  date: string
}

export interface GetForTeamRequest extends BaseRequest {
  providerCode: string
  teamCode: string
}

export interface GetCourseCompletionRequest extends BaseRequest {
  id: string
}

export type CourseCompletionResolutionStatus = 'Resolved' | 'Unresolved'

export type CourseCompletionShowCourseFailures = 'No' | 'Yes' | 'OnlyWhenMaxAttemptsReached'

export interface GetCourseCompletionsRequest extends BaseRequest, PagedRequest {
  providerCode: string
  pduId?: string
  dateFrom?: string
  dateTo?: string
  resolutionStatus?: CourseCompletionResolutionStatus
  showCourseFailures?: CourseCompletionShowCourseFailures
  externalReference?: string
}

export interface GetCourseCompletionHistoryParams extends GetCourseCompletionRequest {
  blockSize?: number
}

export interface AppointmentRequest extends BaseRequest {
  appointmentId: string
  projectCode: string
}

export type GetAdjustmentsRequest = {
  crn: string
  deliusEventNumber: string
} & PagedRequest

export interface GetAppointmentTasksRequest extends BaseRequest, PagedRequest {
  providerCode: string
}

export interface AppointmentParams {
  appointmentId: string
  projectCode: string
}

export interface AppointmentOrSessionParams {
  appointmentId?: string
  date?: string
  projectCode: string
}

export interface Session extends ProjectDto {
  appointmentSummaries: Array<AppointmentSummaryDto>
  date: string
}

export type AppointmentOrSession = {
  appointment?: AppointmentDto
  session?: Session
}

export interface GovUkSelectOption {
  text: string
  value: string
  selected?: boolean
}

export interface GovUkRadioOrCheckboxOption {
  text: string
  value: string
  checked?: boolean
}

export type GovUkStatusTagColour = 'grey' | 'red' | 'yellow' | 'green' | 'teal'

export type GovUKValue = { text?: string; html?: string }
export type GovUkTitleValue = GovUKValue & { headingLevel?: number }

export type GovUKActionItem = {
  href: string
  text: string
  visuallyHiddenText?: string
  attributes?: Record<string, string>
  classes?: string
}

export type GovUkSummaryList = {
  card?: {
    title: GovUkTitleValue
    actions?: {
      items: Array<GovUKActionItem>
    }
  }
  classes?: string
  rows: Array<GovUkSummaryListItem>
}

export type GovUkSummaryListItem = {
  key: GovUKValue
  value: GovUKValue
  actions?: { items: Array<GovUKActionItem> }
  classes?: string
}

export type GovUkTab = { html: string; href: string; active: boolean }

export type StructuredDate = { year: string; month: string; day: string; formattedDate: string }

export type YesOrNo = 'yes' | 'no'

export type ValidationErrors<T> = Partial<Record<keyof T, Record<'text', string>>>

export type ValidatedDataOrValidationErrors<TBody, TValidated> =
  { hasErrors: false; data: TValidated } | { hasErrors: true; errors: ValidationErrors<TBody> }

// A utility type that allows us to define an object with a date attribute split into
// date, month, year (and optionally, time) attributes. Designed for use with the GOV.UK
// date input
export type ObjectWithDateParts<K extends string | number> = { [P in `${K}-${'year' | 'month' | 'day'}`]?: string } & {
  [P in `${K}-time`]?: string
} & {
  [P in K]?: string
}

export type GetProvidersAndTeamsParams = {
  providerCode?: string
  teamCode?: string
  response: Response
  providerService: ProviderService
}

export type GetProvidersAndPdusParams = {
  providerCode?: string
  pduId?: string
  response: Response
  providerService: ProviderService
  referenceDataService: ReferenceDataService
}

export type GetProjectsParams = {
  projectTypeGroup: ProjectTypeDto['group']
  projectService: ProjectService
  projectCode?: string
  providerCode?: string
  teamCode?: string
  response: Response
  username: string
}

export type SortDirection = 'asc' | 'desc'

export type TableCell = (TextItem | HtmlItem) & {
  attributes?: HtmlAttributes
  classes?: string
  format?: 'numeric'
  colspan?: number
  rowspan?: number
}

export type AriaSortDirection = 'none' | 'ascending' | 'descending'

export type CourseCompletionSortField = 'firstName' | 'lastName' | 'courseName' | 'completionDateTime' | 'status'

export type TravelTimeSortField = 'appointment.crn' | 'appointment.date' | 'createdAt'

export type SessionsSortField = 'date' | 'projectName' | 'allocatedCount' | 'outcomeCount'

export type ProjectsSortField = 'name' | 'overdueOutcomesCount' | 'oldestOverdueInDays'

export type AppointmentsSortField = 'date'

export type AdjustmentsSortField = 'date' | 'reason' | 'minutes'

export interface SummaryCard {
  title: string
  rows: Array<GovUkSummaryListItem>
}

export type ViewDataWithNotes = {
  notes?: string
  sensitiveInfoContent?: string
  isSensitiveItem?: Array<GovUkRadioOrCheckboxOption>
}

export type ViewDataWithTimeToCredit = {
  timeToCredit: { hours: string; minutes: string }
}

export type BodyWithNotes = {
  notes?: string
  isSensitive?: 'yes'
}

export interface IFormPageController {
  show(): RequestHandler
  submitUpdate(): RequestHandler
}

export interface IAppointmentFormPageController extends IFormPageController {
  create(): RequestHandler
  submitCreate(): RequestHandler
}

export type FormPageHandlerMethod = 'show' | 'submit' | 'create' | 'submitCreate'

export type ViewAppointmentsNavigationTabValues = {
  name: 'Upcoming appointments' | 'Missing outcomes' | 'Past appointments' | 'Adjustments'
  path: 'upcoming' | 'missing-outcomes' | 'past' | 'adjustments'
}

export type UnpaidWorkDetailsDtoWithCount = {
  details: CommonUnpaidWorkDetailsDto
  count: number
}

declare const brand: unique symbol

/**
 * Helper to create a branded type.
 */
export type Brand<T, TBrand> = T & { readonly [brand]: TBrand }

/**
 * A string containing a date in the ISO 8601 format "YYYY-MM-DD".
 *
 * Long-term, we'd like to replace this with Temporal.PlainDate.
 */
export type IsoDate = Brand<string, 'IsoDate'>
