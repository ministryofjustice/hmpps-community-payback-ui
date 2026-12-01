import {
  AppointmentDocumentDto,
  AppointmentDto,
  ContactOutcomeDto,
  ProjectDto,
  ProjectTypeDto,
} from '../../@types/shared'
import {
  AppointmentOrSessionParams,
  GovUKActionItem,
  GovUkSummaryListItem,
  ValidationErrors,
} from '../../@types/user-defined'
import config from '../../config'
import paths from '../../paths'
import { AppointmentOutcomeForm } from '../../services/forms/appointmentFormService'
import AdjustmentUtils from '../../utils/adjustmentUtils'
import AppointmentUtils from '../../utils/appointmentUtils'
import DateTimeFormats from '../../utils/dateTimeUtils'
import GovUKComponentUtils from '../../utils/govUkComponentUtils'
import HtmlUtils from '../../utils/htmlUtils'
import LocationUtils from '../../utils/locationUtils'
import { pathWithOriginalPath, yesNoDisplayValue } from '../../utils/utils'
import BaseAppointmentUpdatePage from './baseAppointmentUpdatePage'
import { AppointmentPage } from './pathMap'

interface ViewData {
  backLink: string
  projectItems: Array<GovUkSummaryListItem>
  showMissingOutcomeMessage: boolean
  showMissingEvidenceMessage: boolean
  uploadFilePath: string
  appointmentItems: Array<GovUkSummaryListItem>
  complianceItems: Array<GovUkSummaryListItem>
  timeItems: Array<GovUkSummaryListItem>
  sharedItems: Array<GovUkSummaryListItem>
  fileItems: Array<GovUkSummaryListItem>
  contactOutcome?: {
    name: string
    tagClass: string
  }
  nextPath: string
  alert: string
  headerActionsMenuItems: Array<GovUKActionItem>
  showActionsAsMenu: boolean
}

const HOURS_ACTIONS_DISABLED_GROUPS: ProjectTypeDto['group'] = 'ETE'

export const APPOINTMENT_ALERT_MESSAGES: Record<'appointment' | 'travelTime', string> = {
  appointment: 'This appointment must be updated in nDelius.',
  travelTime: 'Travel time for this appointment must be added in nDelius.',
}

export default class CheckAppointmentDetailsPage extends BaseAppointmentUpdatePage {
  protected page: AppointmentPage = 'appointment-details'

  protected getForm(form: AppointmentOutcomeForm): AppointmentOutcomeForm {
    return form
  }

  protected getValidationErrors(_query: unknown, _additionalParams?: unknown): ValidationErrors<unknown> {
    return {}
  }

  viewData({
    appointment,
    project,
    contactOutcome,
    documents = [],
    formId,
    form,
    originalPath,
  }: {
    appointment: AppointmentDto
    project: ProjectDto
    contactOutcome?: ContactOutcomeDto
    documents?: Array<AppointmentDocumentDto>
    formId?: string
    form: AppointmentOutcomeForm
    originalPath: string
  }): ViewData {
    const nextPath = this.next({
      pathData: { projectCode: appointment.projectCode, appointmentId: appointment.id.toString() },
      formId,
    })
    const processTravelTimePath = this.processTravelTimePath(appointment, project, originalPath)
    const { documentUploadEnabled } = config.featureFlags
    const showActionsAsMenu = documentUploadEnabled
    const uploadFilePath = this.uploadFilePath(appointment, form)
    const hoursActionsEnabled = !HOURS_ACTIONS_DISABLED_GROUPS.includes(project.projectType.group)

    return {
      projectItems: this.buildProjectDetails(project, appointment, project.projectType.group),
      appointmentItems: this.buildAppointmentDetails(appointment),
      complianceItems: this.buildComplianceDetails(appointment),
      timeItems: this.buildTimeDetails(appointment, originalPath),
      sharedItems: this.buildSharedDetails(appointment),
      fileItems: this.buildFileDetails(appointment, documents, form),
      contactOutcome: this.buildContactOutcomeDetails(contactOutcome),
      showMissingOutcomeMessage: this.isMissingOutcome(appointment),
      showMissingEvidenceMessage: documentUploadEnabled && this.isMissingEvidence(project, documents),
      uploadFilePath,
      alert: this.buildAlertMessage(appointment, hoursActionsEnabled),
      nextPath,
      backLink: this.exitForm(
        { projectCode: appointment.projectCode, appointmentId: appointment.id.toString(), date: appointment.date },
        project.projectType.group,
        form,
      ),
      headerActionsMenuItems: this.buildHeaderActions(
        nextPath,
        processTravelTimePath,
        uploadFilePath,
        showActionsAsMenu,
        hoursActionsEnabled,
      ),
      showActionsAsMenu,
    }
  }

  buildAlertMessage(appointment: AppointmentDto, hoursActionsEnabled: boolean): string | undefined {
    if (appointment.contactOutcomeCode && !hoursActionsEnabled) {
      return APPOINTMENT_ALERT_MESSAGES.appointment
    }

    if (this.showProcessTravelTimeAlert(appointment)) {
      return APPOINTMENT_ALERT_MESSAGES.travelTime
    }

    return undefined
  }

  buildHeaderActions(
    nextPath: string,
    processTravelTimePath: string,
    uploadFilePath: string,
    showActionsAsMenu: boolean,
    hoursActionsEnabled: boolean,
  ): GovUKActionItem[] {
    if (!hoursActionsEnabled) {
      return []
    }

    const actions: Array<GovUKActionItem> = [
      {
        text: 'Update appointment',
        href: nextPath,
      },
    ]

    const arrayMethod = showActionsAsMenu ? 'push' : 'unshift'
    const buttonClass = showActionsAsMenu ? undefined : 'govuk-button--secondary'

    if (processTravelTimePath && hoursActionsEnabled) {
      actions[arrayMethod]({
        text: 'Process travel time',
        href: processTravelTimePath,
        classes: buttonClass,
      })
    }

    if (showActionsAsMenu) {
      actions.push({
        text: 'Upload file',
        href: uploadFilePath,
      })
    }

    return actions
  }

  private isMissingOutcome(appointment: AppointmentDto): boolean {
    if (appointment.contactOutcomeCode) {
      return false
    }

    if (DateTimeFormats.dateTimeIsInFuture(appointment.date, appointment.startTime)) {
      return false
    }

    return true
  }

  private isMissingEvidence(project: ProjectDto, documents: Array<AppointmentDocumentDto>): boolean {
    return project.projectType.group === 'OTHER_ETE' && documents.length === 0
  }

  buildContactOutcomeDetails(contactOutcome?: ContactOutcomeDto): { name: string; tagClass: string } | undefined {
    if (!contactOutcome) {
      return undefined
    }

    return {
      name: contactOutcome.name,
      tagClass: HtmlUtils.getStatusTagClass(AppointmentUtils.getStatusColour(contactOutcome)),
    }
  }

  private buildAppointmentDetails(appointment: AppointmentDto): Array<GovUkSummaryListItem> {
    return GovUKComponentUtils.buildSummaryListItems(
      [
        { label: 'Notes detail', content: AppointmentUtils.formatNotesAsHtml(appointment.notes), contentIsHtml: true },
        { label: 'Sensitive', content: yesNoDisplayValue(appointment.sensitive) },
      ],
      true,
    )
  }

  private buildSharedDetails(appointment: AppointmentDto): Array<GovUkSummaryListItem> {
    return GovUKComponentUtils.buildSummaryListItems(
      [
        { label: 'Enforcement action', content: appointment.enforcementData?.enforcementActionName },
        {
          label: 'Respond by',
          content: appointment.enforcementData?.respondBy
            ? DateTimeFormats.isoDateToUIDate(appointment.enforcementData.respondBy)
            : undefined,
        },
        { label: 'Alert sent', content: yesNoDisplayValue(appointment.alertActive) },
      ],
      true,
    )
  }

  private buildFileDetails(
    appointment: AppointmentDto,
    documents: Array<AppointmentDocumentDto>,
    form: AppointmentOutcomeForm,
  ): Array<GovUkSummaryListItem> {
    return GovUKComponentUtils.buildSummaryListItems(
      documents.map((document, index) => ({
        label: `File ${index + 1}`,
        content: HtmlUtils.getAnchor(
          `${HtmlUtils.getHiddenText('Download ')}${HtmlUtils.escape(document.filename)}`,
          this.downloadFilePath(appointment, document),
        ),
        contentIsHtml: true,
        actions: {
          items: [
            {
              text: 'Delete',
              href: this.deleteFilePath(appointment, document, form),
              visuallyHiddenText: document.filename,
            },
          ],
        },
      })),
    )
  }

  private buildTimeDetails(appointment: AppointmentDto, originalPath: string): GovUkSummaryListItem[] {
    const penaltyMinutes = appointment.attendanceData?.penaltyMinutes ?? 0
    const minutesCredited = appointment.minutesCredited ?? 0
    const minutesWorked = minutesCredited + penaltyMinutes
    return GovUKComponentUtils.buildSummaryListItems(
      [
        {
          label: 'Hours worked',
          content:
            minutesWorked > 0 ? DateTimeFormats.totalMinutesToHumanReadableHoursAndMinutes(minutesWorked) : undefined,
        },
        {
          label: 'Penalty hours',
          content:
            penaltyMinutes > 0 ? DateTimeFormats.totalMinutesToHumanReadableHoursAndMinutes(penaltyMinutes) : undefined,
        },
        {
          label: 'Hours credited',
          content:
            minutesCredited > 0
              ? DateTimeFormats.totalMinutesToHumanReadableHoursAndMinutes(minutesCredited)
              : undefined,
        },
        {
          label: 'Total travel time',
          content: AdjustmentUtils.getTravelTimeAdjustmentText(
            AdjustmentUtils.getTravelTimeAdjustmentFromAppointment(appointment),
          ),
          actions: {
            items: [
              {
                href: pathWithOriginalPath(
                  paths.appointments.travelTime.delete({
                    projectCode: appointment.projectCode,
                    appointmentId: appointment.id.toString(),
                  }),
                  originalPath,
                ),
                text: 'Delete',
                visuallyHiddenText: 'travel time',
              },
            ],
          },
        },
      ],
      true,
    )
  }

  private buildComplianceDetails(appointment: AppointmentDto): Array<GovUkSummaryListItem> {
    if (appointment.attendanceData) {
      return GovUKComponentUtils.buildSummaryListItems(
        [
          { label: 'Wore hi-vis', content: yesNoDisplayValue(appointment.attendanceData?.hiVisWorn) },
          { label: 'Working intensively', content: yesNoDisplayValue(appointment.attendanceData?.workedIntensively) },
          {
            label: 'Work quality',
            content: AppointmentUtils.formatComplianceRatings(appointment.attendanceData?.workQuality),
          },
          {
            label: 'Behaviour',
            content: AppointmentUtils.formatComplianceRatings(appointment.attendanceData?.behaviour),
          },
        ],
        true,
      )
    }

    return []
  }

  private buildProjectDetails(
    project: ProjectDto,
    appointment: AppointmentDto,
    projectTypeGroup: ProjectTypeDto['group'],
  ): Array<GovUkSummaryListItem> {
    const items = [
      { label: 'Region', content: project.providerName },
      { label: 'Team', content: project.teamName },
      { label: 'Project', content: project.projectName },
      { label: 'Project type', content: project.projectType.name },
      // TODO: Check on location for ETE appointments
      { label: 'Location', content: LocationUtils.locationToString(project.location, { withLineBreaks: false }) },
      { label: 'Date', content: DateTimeFormats.isoDateToUIDate(appointment.date) },
    ]

    if (projectTypeGroup !== 'ETE') {
      items.push(
        ...[
          {
            label: 'Start time',
            content: `${DateTimeFormats.stripTime(appointment.startTime)}`,
          },
          {
            label: 'End time',
            content: `${DateTimeFormats.stripTime(appointment.endTime)}`,
          },
          {
            label: 'Pick up place',
            content: appointment.pickUpData?.pickupLocation
              ? LocationUtils.locationToString(appointment.pickUpData?.pickupLocation, { withLineBreaks: false })
              : undefined,
          },
          {
            label: 'Pick up time',
            content: appointment.pickUpData?.time ? DateTimeFormats.stripTime(appointment.pickUpData?.time) : undefined,
          },
          { label: 'Supervising team', content: appointment.supervisingTeam },
          { label: 'Supervising officer', content: appointment.supervisorOfficerName },
        ],
      )
    }

    return GovUKComponentUtils.buildSummaryListItems(items, true)
  }

  // Passes on the details page's own originalPath (not its URL) so the user can still get back to where they started
  private uploadFilePath(appointment: AppointmentDto, form: AppointmentOutcomeForm): string {
    return pathWithOriginalPath(
      paths.appointments.uploadFile({
        projectCode: appointment.projectCode,
        appointmentId: appointment.id.toString(),
      }),
      form.originalPath,
    )
  }

  private downloadFilePath(appointment: AppointmentDto, document: AppointmentDocumentDto): string {
    return paths.appointments.downloadFile({
      projectCode: appointment.projectCode,
      appointmentId: appointment.id.toString(),
      documentId: document.documentId.toString(),
    })
  }

  private deleteFilePath(
    appointment: AppointmentDto,
    document: AppointmentDocumentDto,
    form: AppointmentOutcomeForm,
  ): string {
    return pathWithOriginalPath(
      paths.appointments.deleteFile({
        projectCode: appointment.projectCode,
        appointmentId: appointment.id.toString(),
        documentId: document.documentId.toString(),
      }),
      form.originalPath,
    )
  }

  private processTravelTimePath(appointment: AppointmentDto, project: ProjectDto, originalPath: string): string | null {
    if (
      config.featureFlags.travelTimeNewEnabled &&
      Boolean(appointment.contactOutcomeCode) &&
      Boolean(appointment.communityPaybackId) &&
      !AdjustmentUtils.getTravelTimeAdjustmentFromAppointment(appointment)
    ) {
      return pathWithOriginalPath(
        paths.appointments.travelTime.create({
          projectCode: project.projectCode,
          appointmentId: appointment.id.toString(),
        }),
        originalPath,
      )
    }
    return null
  }

  private showProcessTravelTimeAlert(appointment: AppointmentDto): boolean {
    return (
      config.featureFlags.travelTimeNewEnabled &&
      Boolean(appointment.contactOutcomeCode) &&
      !appointment.communityPaybackId &&
      !AdjustmentUtils.getTravelTimeAdjustmentFromAppointment(appointment)
    )
  }

  protected backPage(_params: AppointmentOrSessionParams): AppointmentPage | undefined {
    return undefined
  }

  protected nextPage(): AppointmentPage {
    return 'choose-supervisor'
  }
}
