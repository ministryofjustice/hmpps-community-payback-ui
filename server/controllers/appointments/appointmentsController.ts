import type { Request, RequestHandler, Response } from 'express'
import ProviderService from '../../services/providerService'
import AppointmentFormService, { CreateAppointmentForm } from '../../services/forms/appointmentFormService'
import paths from '../../paths'
import { originalPathOr, pathWithOriginalPath, pathWithQuery, pluralise } from '../../utils/utils'
import ProjectService from '../../services/projectService'
import OffenderService from '../../services/offenderService'
import Offender from '../../models/offender'
import AppointmentService from '../../services/appointmentService'
import { ViewAppointmentsPage } from '../../pages/appointments/viewAppointmentsPage'
import {
  AppointmentsSortField,
  AdjustmentsSortField,
  ViewAppointmentsNavigationTabValues,
} from '../../@types/user-defined'
import { GetAppointmentsRequest } from '../../data/appointmentClient'
import DateTimeFormats from '../../utils/dateTimeUtils'
import { PagedModelAdjustmentDto, PagedModelAppointmentSummaryDto, ProjectTypeDto } from '../../@types/shared'
import config from '../../config'
import { getPaginationRequestParams } from '../../utils/paginationUtils'
import AdjustmentService from '../../services/adjustmentService'
import UnpaidWorkUtils, { OtherUnpaidWorkRequirementsSummary } from '../../utils/unpaidWorkUtils'
import IncentivesSchemeService from '../../services/incentivesSchemeService'

export const appointmentsSortFields = ['date'] as const
export const adjustmentsSortFields = ['date', 'reason', 'minutes'] as const

export default class AppointmentsController {
  constructor(
    private readonly formService: AppointmentFormService,
    private readonly projectService: ProjectService,
    private readonly offenderService: OffenderService,
    private readonly appointmentService: AppointmentService,
    private readonly providerService: ProviderService,
    private readonly adjustmentService: AdjustmentService,
    private readonly incentivesSchemeService: IncentivesSchemeService,
  ) {}

  createForProject(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, deliusEventNumber, projectCode, date } = req.params
      const { username } = res.locals.user

      const project = await this.projectService.getProject({ username, projectCode })

      const form = req.query?.form?.toString()

      let id = form

      if (form) {
        const formData = (await this.formService.getForm(form, username)) as CreateAppointmentForm
        await this.formService.saveForm(form, username, {
          ...formData,
          deliusEventNumber,
          crn,
        })
      } else {
        const newForm = await this.formService.createNewAppointmentForm({
          username,
          query: req.query as Record<string, string>,
          crn,
          deliusEventNumber,
          project,
          date,
          originalParams: { projectCode, date },
          projectTypeGroup: project.projectType.group,
          options: {
            showPersonQuestions: true,
          },
        })
        id = newForm.key.id
      }

      res.redirect(
        pathWithQuery(paths.appointments.create({ page: 'date' }), {
          form: id,
        }),
      )
    }
  }

  createForPerson(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, deliusEventNumber, projectTypeGroup } = req.params
      const { username } = res.locals.user

      res.locals.audit = {
        subjectType: 'CRN',
        subjectId: crn,
      }

      const providers = await this.providerService.getProviders(username)

      const form = await this.formService.createNewAppointmentForm({
        username,
        query: req.query as Record<string, string>,
        crn,
        deliusEventNumber,
        originalParams: { crn, deliusEventNumber },
        projectTypeGroup: projectTypeGroup as ProjectTypeDto['group'],
        provider: providers.length === 1 ? providers[0] : undefined,
        options: {
          showPersonQuestions: false,
        },
      })

      res.redirect(
        pathWithQuery(paths.appointments.create({ page: 'date' }), {
          form: form.key.id,
        }),
      )
    }
  }

  show(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, deliusEventNumber } = req.params

      if (!deliusEventNumber) {
        const { projectCode, appointmentId } = req.params
        const appointment = await this.appointmentService.getAppointment({
          username: res.locals.user.username,
          projectCode,
          appointmentId,
        })

        return res.redirect(
          pathWithQuery(
            paths.people.appointments({
              crn,
              deliusEventNumber: appointment.deliusEventNumber.toString(),
              appointmentSection: 'upcoming',
            }),
            req.query as Record<string, string>,
            { encode: true },
          ),
        )
      }

      const { unpaidWorkDetails, offender } = await this.offenderService.getOffenderSummary({
        username: res.locals.user.username,
        crn,
      })

      const projectTypeGroup = ['GROUP', 'INDIVIDUAL', 'INDUCTION']

      if (config.featureFlags.otherEteEnabled) {
        projectTypeGroup.push('OTHER_ETE')
      }

      const baseApointmentsFilterParams = {
        crn,
        eventNumber: deliusEventNumber,
        projectTypeGroup,
      } as GetAppointmentsRequest
      let appointmentsFilterParams = { ...baseApointmentsFilterParams }
      let notFoundText = 'This person has no '

      const date = new Date()
      const today = DateTimeFormats.dateObjToIsoString(date)
      const yesterday = DateTimeFormats.dateObjToIsoString(new Date(date.setDate(date.getDate() - 1)))

      const appointmentSection = req.params.appointmentSection as ViewAppointmentsNavigationTabValues['path']
      const missingOutcomesRequest: GetAppointmentsRequest = {
        ...baseApointmentsFilterParams,
        toDate: today,
        outcomeCodes: ['NO_OUTCOME'],
      }

      let isAdjustmentsTab = false

      if (appointmentSection === 'adjustments' && !config.featureFlags.adjustmentsEnabled) {
        const path = pathWithQuery(
          paths.people.appointments({
            crn,
            deliusEventNumber,
            appointmentSection: 'upcoming',
          }),
          req.query as Record<string, string>,
          { encode: true },
        )

        return res.redirect(path)
      }

      switch (appointmentSection) {
        case 'adjustments':
          notFoundText += 'adjustments'
          isAdjustmentsTab = true
          break
        case 'missing-outcomes':
          notFoundText += 'missing outcomes'

          appointmentsFilterParams = missingOutcomesRequest
          break
        case 'past':
          notFoundText += 'past appointments'
          appointmentsFilterParams = {
            ...appointmentsFilterParams,
            toDate: yesterday,
            outcomeCodes: ['WITH_OUTCOME'],
          }
          break
        default:
          notFoundText += 'upcoming appointments'
          appointmentsFilterParams = {
            ...appointmentsFilterParams,
            fromDate: today,
          }
      }

      const getParams = isAdjustmentsTab
        ? getPaginationRequestParams<AdjustmentsSortField>
        : getPaginationRequestParams<AppointmentsSortField>

      const direction = isAdjustmentsTab || appointmentSection === 'past' ? 'desc' : 'asc'

      const { page, hrefPrefix, sortBy, sortDirection, size, sort } = getParams(
        req,
        paths.people.appointments({
          deliusEventNumber,
          crn,
          appointmentSection,
        }),
        { by: 'date', direction },
        isAdjustmentsTab ? adjustmentsSortFields : appointmentsSortFields,
      )

      let items

      if (!isAdjustmentsTab) {
        items = (await this.appointmentService.getAppointments(res.locals.user.username, {
          ...appointmentsFilterParams,
          page,
          size,
          sort,
        })) as PagedModelAppointmentSummaryDto
      } else {
        items = (await this.adjustmentService.getAdjustments(res.locals.user.username, {
          crn,
          deliusEventNumber,
          page,
          size,
          sort,
        })) as PagedModelAdjustmentDto
      }

      let missingOutcomeCount = 0

      if (appointmentSection !== 'missing-outcomes') {
        missingOutcomeCount = (
          await this.appointmentService.getAppointments(res.locals.user.username, {
            ...missingOutcomesRequest,
            sort: ['date,asc'],
          })
        ).page.totalElements
      } else {
        missingOutcomeCount = items.page.totalElements
      }

      const person = new Offender(offender)

      const originalPath = originalPathOr(req.query, paths.people.find({}))

      const navItems = ViewAppointmentsPage.buildNavigation(
        req.params.appointmentSection,
        missingOutcomeCount,
        originalPath,
      )

      const itemsList = isAdjustmentsTab
        ? ViewAppointmentsPage.buildAdjustmentList((items as PagedModelAdjustmentDto).content, req.originalUrl, {
            crn,
            deliusEventNumber,
          })
        : ViewAppointmentsPage.buildAppointmentList((items as PagedModelAppointmentSummaryDto).content, req.originalUrl)

      const deliusEventNumberInt = parseInt(deliusEventNumber, 10)
      const unpaidWorkDetail = unpaidWorkDetails.find(detail => detail.eventNumber === deliusEventNumberInt)

      const withChangeLink = unpaidWorkDetails.length > 1
      const changeLink = paths.people.requirement({ crn })

      const inductionProjectType: ProjectTypeDto['group'] = 'INDUCTION'

      const createAppointmentTargetPath = config.featureFlags.chooseAppointmentTypeEnabled
        ? paths.people.createAppointment({ crn, deliusEventNumber })
        : paths.people.createAppointmentForProjectType({
            crn,
            deliusEventNumber,
            projectTypeGroup: inductionProjectType,
          })

      const createAppointmentPath =
        config.featureFlags.findAPersonEnabled && config.featureFlags.createAppointmentEnabled
          ? pathWithOriginalPath(createAppointmentTargetPath, req.originalUrl)
          : undefined
      const createAppointmentButtonText = config.featureFlags.chooseAppointmentTypeEnabled
        ? 'Add an appointment'
        : 'Add an induction'

      const adjustHoursPath = config.featureFlags.adjustmentsEnabled
        ? pathWithOriginalPath(
            paths.people.adjustHours.update({
              crn,
              deliusEventNumber,
            }),
            req.originalUrl,
          )
        : undefined

      const tableHeaders = ViewAppointmentsPage.tableHeaders(
        sortBy,
        sortDirection ?? 'asc',
        hrefPrefix,
        isAdjustmentsTab,
      )

      const unpaidWorkHoursItems =
        config.featureFlags.displayHoursDetailsEnabled && unpaidWorkDetail
          ? UnpaidWorkUtils.unpaidWorkHoursCardList(unpaidWorkDetail, {
              includeDescription: true,
            })
          : undefined

      const otherRequirementsSummary = UnpaidWorkUtils.otherRequirementsSummary(unpaidWorkDetails, deliusEventNumberInt)
      const otherRequirementsText = config.featureFlags.displayHoursDetailsEnabled
        ? this.otherRequirementsText(otherRequirementsSummary)
        : undefined

      const incentivesScheme = config.featureFlags.incentivesSchemeEnabled
        ? await (async () => {
            const [details, metadata] = await Promise.all([
              this.incentivesSchemeService.getDetails({
                username: res.locals.user.username,
                crn,
                deliusEventNumber,
              }),
              this.incentivesSchemeService.getMetadata({
                username: res.locals.user.username,
              }),
            ])

            return {
              consolidatedSummaryListArgs: ViewAppointmentsPage.incentivesSchemeConsolidatedSummaryListArgs(
                details,
                metadata,
              ),
              sections: ViewAppointmentsPage.incentivesSchemeSections(details),
            }
          })()
        : undefined

      return res.render('appointments/show', {
        person,
        unpaidWorkDetail,
        withChangeLink,
        changeLink,
        navItems,
        itemsList,
        tableHeaders,
        notFoundText,
        pageNumber: items.page.number,
        totalPages: items.page.totalPages,
        totalElements: items.page.totalElements,
        pageSize: items.page.size,
        hrefPrefix,
        backPath: withChangeLink && !req.query?.originalPath ? changeLink : originalPath,
        createAppointmentPath,
        createAppointmentButtonText,
        adjustHoursPath,
        unpaidWorkHoursItems,
        otherRequirementsText,
        incentivesSchemeConsolidatedSummaryListArgs: incentivesScheme?.consolidatedSummaryListArgs,
        incentivesSchemeSections: incentivesScheme?.sections,
      })
    }
  }

  private otherRequirementsText(otherRequirementsSummary: OtherUnpaidWorkRequirementsSummary) {
    if (otherRequirementsSummary.count === 0) {
      return undefined
    }

    const countText = `There ${pluralise('is', otherRequirementsSummary.count)} ${otherRequirementsSummary.count} other ${pluralise('requirement', otherRequirementsSummary.count)} remaining`
    return `${countText} (${otherRequirementsSummary.humanReadableTotalHours}).`
  }
}
