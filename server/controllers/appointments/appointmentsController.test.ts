import { DeepMocked, createMock } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'
import AppointmentsController, { adjustmentsSortFields, appointmentsSortFields } from './appointmentsController'
import AppointmentFormService, { APPOINTMENT_UPDATE_FORM_TYPE } from '../../services/forms/appointmentFormService'
import ProjectService from '../../services/projectService'
import projectFactory from '../../testutils/factories/projectFactory'
import appointmentOutcomeFormFactory from '../../testutils/factories/appointmentOutcomeFormFactory'
import paths from '../../paths'
import { pathWithQuery } from '../../utils/utils'
import AppointmentService from '../../services/appointmentService'
import OffenderService from '../../services/offenderService'
import caseDetailsSummaryFactory from '../../testutils/factories/caseDetailsSummaryFactory'
import Offender from '../../models/offender'
import unpaidWorkDetailsFactory from '../../testutils/factories/unpaidWorkDetailsFactory'
import { ViewAppointmentsPage } from '../../pages/appointments/viewAppointmentsPage'
import { getPaginationRequestParams } from '../../utils/paginationUtils'
import DateTimeFormats from '../../utils/dateTimeUtils'
import config from '../../config'
import appointmentFactory from '../../testutils/factories/appointmentFactory'
import offenderFullFactory from '../../testutils/factories/offenderFullFactory'
import * as Utils from '../../utils/utils'
import ProviderService from '../../services/providerService'
import providerSummaryFactory from '../../testutils/factories/providerSummaryFactory'
import pagedMetadataFactory from '../../testutils/factories/pagedMetadataFactory'
import AdjustmentService from '../../services/adjustmentService'
import UnpaidWorkUtils from '../../utils/unpaidWorkUtils'
import IncentivesSchemeService from '../../services/incentivesSchemeService'
import incentivesSchemeDetailsFactory from '../../testutils/factories/incentivesSchemeDetailsFactory'
import incentivesSchemeMetadataFactory from '../../testutils/factories/incentivesSchemeMetadataFactory'

jest.mock('../../utils/paginationUtils')

describe('AppointmentsController', () => {
  const username = 'user'
  const crn = 'X123456'
  const deliusEventNumber = '1'
  const projectCode = '2'
  const date = '2026-01-01'
  const formId = 'some-form-id'
  const projectTypeGroup = ['GROUP', 'INDIVIDUAL', 'INDUCTION']

  const tableHeaders = [
    {
      html: 'Date',
    },
    { text: 'Project' },
    { text: 'Project type' },
    { text: 'Time' },
    { text: 'Attendance' },
    { text: 'Action' },
  ]

  const pageMockValues = {
    number: 1,
    totalPages: 2,
    totalElements: 18,
    size: 10,
  }

  const paginationParamsMockValues: ReturnType<typeof getPaginationRequestParams> = {
    page: 0,
    hrefPrefix: 'someHrefPrefix',
    sortBy: undefined,
    sortDirection: undefined,
    sort: ['date,asc'],
    size: 10,
  }

  const request = createMock<Request>({
    params: { crn, deliusEventNumber, projectCode, date },
    query: { provider: 'provider-code' },
  })
  const response = createMock<Response>({ locals: { user: { username } } })
  const next: DeepMocked<NextFunction> = createMock<NextFunction>({})

  const formService = createMock<AppointmentFormService>()
  const projectService = createMock<ProjectService>()
  const offenderService = createMock<OffenderService>()
  const appointmentService = createMock<AppointmentService>()
  const providerService = createMock<ProviderService>()
  const adjustmentService = createMock<AdjustmentService>()
  const incentivesSchemeService = createMock<IncentivesSchemeService>()

  const getPaginationRequestParamsMock: jest.Mock = getPaginationRequestParams as unknown as jest.Mock<
    ReturnType<typeof getPaginationRequestParams>
  >

  let controller: AppointmentsController

  beforeEach(() => {
    jest.resetAllMocks()

    controller = new AppointmentsController(
      formService,
      projectService,
      offenderService,
      appointmentService,
      providerService,
      adjustmentService,
      incentivesSchemeService,
    )
    getPaginationRequestParamsMock.mockReturnValue(paginationParamsMockValues)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('create', () => {
    it('should create a new appointment form and redirect to the choose project page', async () => {
      const project = projectFactory.build({ projectCode })

      projectService.getProject.mockResolvedValue(project)
      formService.createNewAppointmentForm.mockResolvedValue({
        key: { id: formId, type: APPOINTMENT_UPDATE_FORM_TYPE },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        data: undefined,
      })

      const requestHandler = controller.createForProject()
      await requestHandler(request, response, next)

      expect(projectService.getProject).toHaveBeenCalledWith({ username, projectCode })

      expect(formService.createNewAppointmentForm).toHaveBeenCalledWith({
        username,
        query: request.query,
        crn,
        deliusEventNumber,
        project,
        date,
        originalParams: { projectCode, date },
        projectTypeGroup: project.projectType.group,
        options: { showPersonQuestions: true },
      })

      expect(response.redirect).toHaveBeenCalledWith(
        pathWithQuery(paths.appointments.create({ page: 'date' }), {
          form: formId,
        }),
      )
    })

    it('should update the existing form with the new crn and deliusEventNumber and redirect without creating a new form when form is present in query', async () => {
      const project = projectFactory.build({ projectCode })
      const existingFormData = appointmentOutcomeFormFactory.build()

      projectService.getProject.mockResolvedValue(project)
      formService.getForm.mockResolvedValue(existingFormData)

      const requestWithForm = createMock<Request>({
        params: { crn, deliusEventNumber, projectCode, date },
        query: { form: formId },
      })

      const requestHandler = controller.createForProject()
      await requestHandler(requestWithForm, response, next)

      expect(formService.createNewAppointmentForm).not.toHaveBeenCalled()
      expect(formService.getForm).toHaveBeenCalledWith(formId, username)
      expect(formService.saveForm).toHaveBeenCalledWith(formId, username, {
        ...existingFormData,
        deliusEventNumber,
        crn,
      })

      expect(response.redirect).toHaveBeenCalledWith(
        pathWithQuery(paths.appointments.create({ page: 'date' }), {
          form: formId,
        }),
      )
    })
  })

  describe('createForPerson', () => {
    it('should create a new appointment form and redirect to the choose project page', async () => {
      formService.createNewAppointmentForm.mockResolvedValue({
        key: { id: formId, type: APPOINTMENT_UPDATE_FORM_TYPE },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        data: undefined,
      })

      const req = createMock<Request>({
        params: { crn, deliusEventNumber, projectTypeGroup: 'GROUP' },
        query: {},
      })

      const requestHandler = controller.createForPerson()
      await requestHandler(req, response, next)

      expect(formService.createNewAppointmentForm).toHaveBeenCalledWith({
        username,
        query: req.query,
        crn,
        deliusEventNumber,
        originalParams: { crn, deliusEventNumber },
        projectTypeGroup: 'GROUP',
        options: { showPersonQuestions: false },
      })

      expect(response.redirect).toHaveBeenCalledWith(
        pathWithQuery(paths.appointments.create({ page: 'date' }), {
          form: formId,
        }),
      )
    })

    it('should set the audit subject to the crn', async () => {
      const req = createMock<Request>({
        params: { crn, deliusEventNumber, projectTypeGroup: 'GROUP' },
        query: { form: formId },
      })

      const requestHandler = controller.createForPerson()
      await requestHandler(req, response, next)

      expect(response.locals.audit).toEqual({ subjectType: 'CRN', subjectId: crn })
    })

    describe('region', () => {
      it('passes the region to the appointment form when only one region is returned', async () => {
        const region = providerSummaryFactory.build()
        providerService.getProviders.mockResolvedValue([region])

        formService.createNewAppointmentForm.mockResolvedValue({
          key: { id: formId, type: APPOINTMENT_UPDATE_FORM_TYPE },
          // strictNullChecks-todo -- From initial strictNullChecks audit
          data: undefined,
        })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, projectTypeGroup: 'GROUP' },
          query: {},
        })

        const requestHandler = controller.createForPerson()
        await requestHandler(req, response, next)

        expect(providerService.getProviders).toHaveBeenCalledWith(username)
        expect(formService.createNewAppointmentForm).toHaveBeenCalledWith(
          expect.objectContaining({
            provider: region,
          }),
        )
      })

      it('passes undefined to the appointment form when more than one region is returned', async () => {
        const regions = providerSummaryFactory.buildList(2)
        providerService.getProviders.mockResolvedValue(regions)

        formService.createNewAppointmentForm.mockResolvedValue({
          key: { id: formId, type: APPOINTMENT_UPDATE_FORM_TYPE },
          // strictNullChecks-todo -- From initial strictNullChecks audit
          data: undefined,
        })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, projectTypeGroup: 'GROUP' },
          query: {},
        })

        const requestHandler = controller.createForPerson()
        await requestHandler(req, response, next)

        expect(providerService.getProviders).toHaveBeenCalledWith(username)
        expect(formService.createNewAppointmentForm).toHaveBeenCalledWith(
          expect.objectContaining({
            provider: undefined,
          }),
        )
      })
    })
  })

  describe('show', () => {
    beforeEach(() => {
      const caseDetailsSummary = caseDetailsSummaryFactory.build({
        unpaidWorkDetails: [
          unpaidWorkDetailsFactory.build({
            eventNumber: parseInt(deliusEventNumber, 10),
          }),
        ],
      })

      offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)
    })

    describe('with no deliusEventNumber param', () => {
      it('redirects to the show page for the event from the appointment', async () => {
        const eventNumbers = ['15', '8', '12']

        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: unpaidWorkDetailsFactory.buildList(3).map((event, i) => {
            return unpaidWorkDetailsFactory.build({ ...event, eventNumber: parseInt(eventNumbers[i], 10) })
          }),
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)

        appointmentService.getAppointment.mockResolvedValue(
          appointmentFactory.build({
            offender: offenderFullFactory.build({ crn }),
            deliusEventNumber: 8,
          }),
        )

        const reqWithoutEventNumber = createMock<Request>({
          params: { crn, appointmentId: '1234', projectCode: 'ABCD' },
          query: {},
        })

        const requestHandler = controller.show()
        await requestHandler(reqWithoutEventNumber, response, next)

        expect(response.redirect).toHaveBeenCalledWith(
          paths.people.appointments({
            crn,
            deliusEventNumber: '8',
            appointmentSection: 'upcoming',
          }),
        )
      })
    })

    describe('with one requirement', () => {
      it('renders the page with correct data', async () => {
        const unpaidWorkDetail = unpaidWorkDetailsFactory.build({
          eventNumber: parseInt(deliusEventNumber, 10),
        })

        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [unpaidWorkDetail],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pageMockValues,
        })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })
        jest.spyOn(ViewAppointmentsPage, 'buildAppointmentList').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'buildNavigation').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'tableHeaders').mockReturnValue(tableHeaders)

        jest.spyOn(Utils, 'pathWithOriginalPath').mockImplementation((path, _otherPath) => {
          return path
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith('appointments/show', {
          pageTitle: 'Upcoming appointments',
          person: new Offender(caseDetailsSummary.offender),
          unpaidWorkDetail: caseDetailsSummary.unpaidWorkDetails[0],
          changeLink: paths.people.requirement({ crn }),
          withChangeLink: false,
          backPath: paths.people.find({}),
          notFoundText: 'This person has no upcoming appointments',
          itemsList: [],
          navItems: [],
          pageNumber: pageMockValues.number,
          totalPages: pageMockValues.totalPages,
          totalElements: pageMockValues.totalElements,
          pageSize: pageMockValues.size,
          hrefPrefix: 'someHrefPrefix',
          tableHeaders,
          createAppointmentPath: undefined,
          createAppointmentButtonText: 'Add an induction',
          adjustHoursPath: paths.people.adjustHours.update({ crn, deliusEventNumber }),
        })
      })
    })

    describe('when unpaid work details feature flag is enabled', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, displayHoursDetailsEnabled: true })
      })
      it('renders the page without unpaid work details or hours when no requirement matches the event number', async () => {
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [unpaidWorkDetailsFactory.build({ eventNumber: 2 })],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)
        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pageMockValues,
        })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })

        const unpaidWorkHoursCardListSpy = jest.spyOn(UnpaidWorkUtils, 'unpaidWorkHoursCardList')

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            unpaidWorkHoursItems: undefined,
          }),
        )
        expect(unpaidWorkHoursCardListSpy).not.toHaveBeenCalled()
      })

      it('renders the page with unpaid work hours when a requirement matches the event number', async () => {
        const unpaidWorkDetail = unpaidWorkDetailsFactory.build({ eventNumber: parseInt(deliusEventNumber, 10) })
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [unpaidWorkDetail],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)
        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pageMockValues,
        })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })

        const unpaidWorkHoursItems = [
          { key: 'Hours ordered', value: '3 hours' },
          { key: 'Hours completed', value: '1 hour 40 minutes' },
        ]

        jest.spyOn(UnpaidWorkUtils, 'unpaidWorkHoursCardList').mockReturnValue(unpaidWorkHoursItems)

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            unpaidWorkHoursItems,
          }),
        )
        expect(UnpaidWorkUtils.unpaidWorkHoursCardList).toHaveBeenCalledWith(unpaidWorkDetail, {
          includeDescription: true,
        })
      })

      describe('otherRequirementsText', () => {
        const unpaidWorkDetails = [
          unpaidWorkDetailsFactory.build({ eventNumber: parseInt(deliusEventNumber, 10) }),
          unpaidWorkDetailsFactory.build({ eventNumber: 2 }),
        ]

        const renderShowPage = async (otherRequirementsSummary: { count: number; humanReadableTotalHours: string }) => {
          offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummaryFactory.build({ unpaidWorkDetails }))
          appointmentService.getAppointments.mockResolvedValue({
            content: [],
            page: pageMockValues,
          })

          const otherRequirementsSummarySpy = jest
            .spyOn(UnpaidWorkUtils, 'otherRequirementsSummary')
            .mockReturnValue({ ...otherRequirementsSummary, totalMinutes: 0 })

          const req = createMock<Request>({
            params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
            query: {},
          })

          await controller.show()(req, response, next)

          return otherRequirementsSummarySpy
        }

        it('is undefined when there are no other requirements', async () => {
          const otherRequirementsSummarySpy = await renderShowPage({ count: 0, humanReadableTotalHours: '0 hours' })

          expect(otherRequirementsSummarySpy).toHaveBeenCalledWith(unpaidWorkDetails, parseInt(deliusEventNumber, 10))
          expect(response.render).toHaveBeenCalledWith(
            'appointments/show',
            expect.objectContaining({
              otherRequirementsText: undefined,
            }),
          )
        })

        it('uses the singular wording when there is one other requirement', async () => {
          const otherRequirementsSummarySpy = await renderShowPage({ count: 1, humanReadableTotalHours: '5 hours' })

          expect(otherRequirementsSummarySpy).toHaveBeenCalledWith(unpaidWorkDetails, parseInt(deliusEventNumber, 10))
          expect(response.render).toHaveBeenCalledWith(
            'appointments/show',
            expect.objectContaining({
              otherRequirementsText: 'There is 1 other requirement remaining (5 hours).',
            }),
          )
        })

        it('uses the plural wording when there are multiple other requirements', async () => {
          const otherRequirementsSummarySpy = await renderShowPage({
            count: 3,
            humanReadableTotalHours: '12 hours 30 minutes',
          })

          expect(otherRequirementsSummarySpy).toHaveBeenCalledWith(unpaidWorkDetails, parseInt(deliusEventNumber, 10))
          expect(response.render).toHaveBeenCalledWith(
            'appointments/show',
            expect.objectContaining({
              otherRequirementsText: 'There are 3 other requirements remaining (12 hours 30 minutes).',
            }),
          )
        })
      })
    })

    describe('when unpaid work details feature flag is disabled', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, displayHoursDetailsEnabled: false })
      })

      it('does not set otherRequirementsText even when there are other requirements', async () => {
        const unpaidWorkDetails = [
          unpaidWorkDetailsFactory.build({ eventNumber: parseInt(deliusEventNumber, 10) }),
          unpaidWorkDetailsFactory.build({ eventNumber: 2 }),
        ]
        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummaryFactory.build({ unpaidWorkDetails }))
        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pageMockValues,
        })

        const otherRequirementsSummarySpy = jest
          .spyOn(UnpaidWorkUtils, 'otherRequirementsSummary')
          .mockReturnValue({ count: 1, totalMinutes: 300, humanReadableTotalHours: '5 hours' })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })

        await controller.show()(req, response, next)

        expect(otherRequirementsSummarySpy).toHaveBeenCalledWith(unpaidWorkDetails, parseInt(deliusEventNumber, 10))
        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            otherRequirementsText: undefined,
          }),
        )
      })
    })

    describe('with multiple requirements', () => {
      it('renders the page with correct data', async () => {
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [
            unpaidWorkDetailsFactory.build({
              eventNumber: parseInt(deliusEventNumber, 10),
            }),
          ],
        })

        const [unpaidWorkDetail] = caseDetailsSummary.unpaidWorkDetails

        caseDetailsSummary.unpaidWorkDetails = [unpaidWorkDetail, ...unpaidWorkDetailsFactory.buildList(5)]

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)
        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pageMockValues,
        })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })
        jest.spyOn(ViewAppointmentsPage, 'buildAppointmentList').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'buildNavigation').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'tableHeaders').mockReturnValue(tableHeaders)
        jest.spyOn(Utils, 'pathWithOriginalPath').mockImplementation((path, _otherPath) => {
          return path
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith('appointments/show', {
          pageTitle: 'Upcoming appointments',
          person: new Offender(caseDetailsSummary.offender),
          unpaidWorkDetail: caseDetailsSummary.unpaidWorkDetails[0],
          changeLink: paths.people.requirement({ crn }),
          withChangeLink: true,
          backPath: paths.people.requirement({ crn }),
          notFoundText: 'This person has no upcoming appointments',
          itemsList: [],
          navItems: [],
          pageNumber: pageMockValues.number,
          totalPages: pageMockValues.totalPages,
          totalElements: pageMockValues.totalElements,
          pageSize: pageMockValues.size,
          hrefPrefix: 'someHrefPrefix',
          tableHeaders,
          createAppointmentButtonText: 'Add an induction',
          adjustHoursPath: paths.people.adjustHours.update({ crn, deliusEventNumber }),
          createAppointmentPath: undefined,
        })
      })

      it('preserves the backPath if there is an originalPath specified in the query', async () => {
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [
            unpaidWorkDetailsFactory.build({
              eventNumber: parseInt(deliusEventNumber, 10),
            }),
          ],
        })

        const [unpaidWorkDetail] = caseDetailsSummary.unpaidWorkDetails

        caseDetailsSummary.unpaidWorkDetails = [unpaidWorkDetail, ...unpaidWorkDetailsFactory.buildList(5)]

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)
        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pageMockValues,
        })

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {
            originalPath: 'foo/bar',
          },
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            backPath: 'foo/bar',
          }),
        )
      })
    })

    describe('for upcoming appointments', () => {
      beforeEach(() => {
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [
            unpaidWorkDetailsFactory.build({
              eventNumber: parseInt(deliusEventNumber, 10),
            }),
          ],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)
        jest.restoreAllMocks()
      })

      it('generates the correct query', async () => {
        const today = '2026-01-01'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(today)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(1, expect.anything(), {
          crn,
          eventNumber: deliusEventNumber,
          projectTypeGroup,
          fromDate: today,
          page: paginationParamsMockValues.page,
          size: paginationParamsMockValues.size,
          sort: paginationParamsMockValues.sort,
        })
      })

      it('generates the correct query when the OTHER_ETE_ENABLED feature flag is on', async () => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, otherEteEnabled: true })

        const today = '2026-01-01'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(today)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(1, expect.anything(), {
          crn,
          eventNumber: deliusEventNumber,
          projectTypeGroup: [...projectTypeGroup, 'OTHER_ETE'],
          fromDate: today,
          page: paginationParamsMockValues.page,
          size: paginationParamsMockValues.size,
          sort: paginationParamsMockValues.sort,
        })
      })

      it('renders the appropriate tabbed section', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('upcoming')

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            notFoundText: 'This person has no upcoming appointments',
            navItems: expect.arrayContaining([{ html: 'Upcoming appointments', active: true, href: 'upcoming' }]),
          }),
        )
      })

      it('defaults to ascending sort direction', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('upcoming')

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(getPaginationRequestParams).toHaveBeenCalledWith(
          req,
          paths.people.appointments({ deliusEventNumber, crn, appointmentSection: 'upcoming' }),
          { by: 'date', direction: 'asc' },
          appointmentsSortFields,
        )
      })

      it('fetches the missing outcomes count with a separate request', async () => {
        const today = '2026-01-01'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(today)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('missing-outcomes')

        const missingOutcomesCount = 3

        appointmentService.getAppointments
          .mockResolvedValueOnce({ content: [], page: pagedMetadataFactory.build({ totalElements: 0 }) })
          .mockResolvedValueOnce({
            content: [],
            page: pagedMetadataFactory.build({ totalElements: missingOutcomesCount }),
          })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(2, username, {
          crn,
          eventNumber: deliusEventNumber,
          projectTypeGroup,
          toDate: today,
          outcomeCodes: ['NO_OUTCOME'],
          sort: ['date,asc'],
        })

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            navItems: expect.arrayContaining([
              {
                html: expect.stringContaining(`<span aria-hidden="true">${missingOutcomesCount}</span>`),
                active: false,
                href: 'missing-outcomes',
              },
            ]),
          }),
        )
      })
    })

    describe('for past appointments', () => {
      it('generates the correct query', async () => {
        const yesterday = '2025-12-31'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(yesterday)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'past' },
          query: {},
        })

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(1, expect.anything(), {
          crn,
          eventNumber: deliusEventNumber,
          outcomeCodes: ['WITH_OUTCOME'],
          projectTypeGroup,
          toDate: yesterday,
          page: paginationParamsMockValues.page,
          size: paginationParamsMockValues.size,
          sort: paginationParamsMockValues.sort,
        })
      })

      it('generates the correct query when the OTHER_ETE_ENABLED feature flag is on', async () => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, otherEteEnabled: true })

        const yesterday = '2025-12-31'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(yesterday)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'past' },
          query: {},
        })

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(1, expect.anything(), {
          crn,
          eventNumber: deliusEventNumber,
          outcomeCodes: ['WITH_OUTCOME'],
          projectTypeGroup: [...projectTypeGroup, 'OTHER_ETE'],
          toDate: yesterday,
          page: paginationParamsMockValues.page,
          size: paginationParamsMockValues.size,
          sort: paginationParamsMockValues.sort,
        })
      })

      it('renders the appropriate tabbed section', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'past' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('past')

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            notFoundText: 'This person has no past appointments',
            navItems: expect.arrayContaining([{ html: 'Past appointments', active: true, href: 'past' }]),
          }),
        )
      })

      it('defaults to descending sort direction', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'past' },
          query: {},
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(getPaginationRequestParams).toHaveBeenCalledWith(
          req,
          paths.people.appointments({ deliusEventNumber, crn, appointmentSection: 'past' }),
          { by: 'date', direction: 'desc' },
          appointmentsSortFields,
        )
      })

      it('fetches the missing outcomes count with a separate request', async () => {
        const today = '2026-01-01'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(today)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'past' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('missing-outcomes')

        const missingOutcomesCount = 3

        appointmentService.getAppointments
          .mockResolvedValueOnce({ content: [], page: pagedMetadataFactory.build({ totalElements: 0 }) })
          .mockResolvedValueOnce({
            content: [],
            page: pagedMetadataFactory.build({ totalElements: missingOutcomesCount }),
          })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(2, username, {
          crn,
          eventNumber: deliusEventNumber,
          projectTypeGroup,
          toDate: today,
          outcomeCodes: ['NO_OUTCOME'],
          sort: ['date,asc'],
        })

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            navItems: expect.arrayContaining([
              {
                html: expect.stringContaining(`<span aria-hidden="true">${missingOutcomesCount}</span>`),
                active: false,
                href: 'missing-outcomes',
              },
            ]),
          }),
        )
      })
    })

    describe('for missing outcomes', () => {
      it('generates the correct query', async () => {
        const refDate = '2026-01-01'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(refDate)
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'missing-outcomes' },
          query: {},
        })

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(1, expect.anything(), {
          crn,
          eventNumber: deliusEventNumber,
          outcomeCodes: ['NO_OUTCOME'],
          projectTypeGroup,
          page: paginationParamsMockValues.page,
          size: paginationParamsMockValues.size,
          sort: paginationParamsMockValues.sort,
          toDate: refDate,
        })
      })

      it('generates the correct query when the OTHER_ETE_ENABLED feature flag is on', async () => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, otherEteEnabled: true })

        const refDate = '2026-01-01'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(refDate)
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'missing-outcomes' },
          query: {},
        })

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenNthCalledWith(1, expect.anything(), {
          crn,
          eventNumber: deliusEventNumber,
          outcomeCodes: ['NO_OUTCOME'],
          projectTypeGroup: [...projectTypeGroup, 'OTHER_ETE'],
          page: paginationParamsMockValues.page,
          size: paginationParamsMockValues.size,
          sort: paginationParamsMockValues.sort,
          toDate: refDate,
        })
      })

      it('renders the appropriate tabbed section', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'missing-outcomes' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('missing-outcomes')

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            notFoundText: 'This person has no missing outcomes',
            navItems: expect.arrayContaining([{ html: 'Missing outcomes', active: true, href: 'missing-outcomes' }]),
          }),
        )
      })

      it('has an appropriate missing outcomes count', async () => {
        const count = 5
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'missing-outcomes' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('missing-outcomes')

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: count }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            navItems: expect.arrayContaining([
              {
                html: expect.stringContaining(`<span aria-hidden="true">${count}</span>`),
                active: true,
                href: 'missing-outcomes',
              },
            ]),
          }),
        )
      })

      it('defaults to ascending sort direction', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'missing-outcomes' },
          query: {},
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(getPaginationRequestParams).toHaveBeenCalledWith(
          req,
          paths.people.appointments({ deliusEventNumber, crn, appointmentSection: 'missing-outcomes' }),
          { by: 'date', direction: 'asc' },
          appointmentsSortFields,
        )
      })

      it('does not make a separate request for the missing outcomes count', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'missing-outcomes' },
          query: {},
        })

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenCalledTimes(1)
      })
    })

    describe('for adjustments', () => {
      it('renders the appropriate tabbed section', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'adjustments' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('adjustments')

        adjustmentService.getAdjustments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: 0 }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            notFoundText: 'This person has no adjustments',
            navItems: expect.arrayContaining([{ html: 'Adjustments', active: true, href: 'adjustments' }]),
          }),
        )
      })

      describe('when adjustmentsEnabled is false', () => {
        it('redirects to upcoming appointments', async () => {
          jest.replaceProperty(config, 'featureFlags', {
            ...config.featureFlags,
            adjustmentsEnabled: false,
          })

          const req = createMock<Request>({
            params: { crn, deliusEventNumber, appointmentSection: 'adjustments' },
            query: {},
          })

          adjustmentService.getAdjustments.mockResolvedValue({
            content: [],
            page: pagedMetadataFactory.build({ totalElements: 0 }),
          })

          const requestHandler = controller.show()
          await requestHandler(req, response, next)

          expect(response.redirect).toHaveBeenCalled()
        })
      })

      it('defaults to descending sort direction', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'adjustments' },
          query: {},
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(getPaginationRequestParams).toHaveBeenCalledWith(
          req,
          paths.people.appointments({ deliusEventNumber, crn, appointmentSection: 'adjustments' }),
          { by: 'date', direction: 'desc' },
          adjustmentsSortFields,
        )
      })

      it('fetches the missing outcomes count with a separate request', async () => {
        const today = '2026-01-01'
        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(today)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'adjustments' },
          query: {},
        })
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('missing-outcomes')

        const missingOutcomesCount = 3

        appointmentService.getAppointments.mockResolvedValue({
          content: [],
          page: pagedMetadataFactory.build({ totalElements: missingOutcomesCount }),
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(appointmentService.getAppointments).toHaveBeenCalledWith(username, {
          crn,
          eventNumber: deliusEventNumber,
          projectTypeGroup,
          toDate: today,
          outcomeCodes: ['NO_OUTCOME'],
          sort: ['date,asc'],
        })

        expect(adjustmentService.getAdjustments).toHaveBeenCalledTimes(1)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            navItems: expect.arrayContaining([
              {
                html: expect.stringContaining(`<span aria-hidden="true">${missingOutcomesCount}</span>`),
                active: false,
                href: 'missing-outcomes',
              },
            ]),
          }),
        )
      })
    })

    describe('actions', () => {
      it('should return the choose appointment type link and button text if the choose appointment type feature flag is enabled', async () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          findAPersonEnabled: true,
          createAppointmentEnabled: true,
          chooseAppointmentTypeEnabled: true,
        })
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [
            unpaidWorkDetailsFactory.build({
              eventNumber: parseInt(deliusEventNumber, 10),
            }),
          ],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)

        const originalUrl = '/appointments/upcoming'
        const encodedUrl = '/path?originalPath=/appointments/upcoming'
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
          originalUrl,
        })
        jest.spyOn(ViewAppointmentsPage, 'buildAppointmentList').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'buildNavigation').mockReturnValue([])
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue(encodedUrl)

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            createAppointmentPath: encodedUrl,
            createAppointmentButtonText: 'Add an appointment',
          }),
        )

        expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
          paths.people.createAppointment({
            crn,
            deliusEventNumber,
          }),
          originalUrl,
        )
      })

      it('should return the induction creation link and button text if the choose appointment type feature flag is disabled', async () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          findAPersonEnabled: true,
          createAppointmentEnabled: true,
          chooseAppointmentTypeEnabled: false,
        })
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [
            unpaidWorkDetailsFactory.build({
              eventNumber: parseInt(deliusEventNumber, 10),
            }),
          ],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)

        const originalUrl = '/appointments/upcoming'
        const encodedUrl = '/path?originalPath=/appointments/upcoming'
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
          originalUrl,
        })
        jest.spyOn(ViewAppointmentsPage, 'buildAppointmentList').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'buildNavigation').mockReturnValue([])
        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue(encodedUrl)

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            createAppointmentPath: encodedUrl,
            createAppointmentButtonText: 'Add an induction',
          }),
        )

        expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
          paths.people.createAppointmentForProjectType({
            crn,
            deliusEventNumber,
            projectTypeGroup: 'INDUCTION',
          }),
          originalUrl,
        )
      })

      it('should not return the create appointment link if the create appointment feature flag is disabled', async () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          findAPersonEnabled: true,
          createAppointmentEnabled: false,
        })
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [
            unpaidWorkDetailsFactory.build({
              eventNumber: parseInt(deliusEventNumber, 10),
            }),
          ],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })
        jest.spyOn(ViewAppointmentsPage, 'buildAppointmentList').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'buildNavigation').mockReturnValue([])

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            createAppointmentPath: undefined,
          }),
        )
      })

      it('should not return the create appointment link if the find a person feature flag is disabled', async () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          findAPersonEnabled: false,
          createAppointmentEnabled: true,
        })
        const caseDetailsSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: [
            unpaidWorkDetailsFactory.build({
              eventNumber: parseInt(deliusEventNumber, 10),
            }),
          ],
        })

        offenderService.getOffenderSummary.mockResolvedValue(caseDetailsSummary)

        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })
        jest.spyOn(ViewAppointmentsPage, 'buildAppointmentList').mockReturnValue([])
        jest.spyOn(ViewAppointmentsPage, 'buildNavigation').mockReturnValue([])

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            createAppointmentPath: undefined,
          }),
        )
      })
    })

    describe('when the incentives scheme feature flag is disabled', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, incentivesSchemeEnabled: false })
      })

      it('does not call the incentives scheme API and does not populate incentivesSchemeSummaryListArgs', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(incentivesSchemeService.getDetails).not.toHaveBeenCalled()
        expect(incentivesSchemeService.getMetadata).not.toHaveBeenCalled()

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            incentivesSchemeSummaryListArgs: undefined,
          }),
        )
      })
    })

    describe('when the incentives scheme feature flag is enabled', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, incentivesSchemeEnabled: true })
      })

      it('populates incentivesSchemeSummaryListArgs', async () => {
        const req = createMock<Request>({
          params: { crn, deliusEventNumber, appointmentSection: 'upcoming' },
          query: {},
        })

        incentivesSchemeService.getDetails.mockResolvedValue(incentivesSchemeDetailsFactory.build())
        incentivesSchemeService.getMetadata.mockResolvedValue(incentivesSchemeMetadataFactory.build())

        const requestHandler = controller.show()
        await requestHandler(req, response, next)

        expect(incentivesSchemeService.getDetails).toHaveBeenCalledWith({ username, crn, deliusEventNumber })
        expect(incentivesSchemeService.getMetadata).toHaveBeenCalledWith({ username })

        expect(response.render).toHaveBeenCalledWith(
          'appointments/show',
          expect.objectContaining({
            incentivesSchemeSummaryListArgs: expect.anything(),
          }),
        )
      })
    })
  })
})
