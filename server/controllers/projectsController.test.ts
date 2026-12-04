import { createMock, DeepMocked } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'
import ProviderService from '../services/providerService'
import getProvidersAndTeams, { ProvidersAndTeams } from './shared/getProvidersAndTeams'
import ProjectsController from './projectsController'
import ProjectService from '../services/projectService'
import AppointmentService from '../services/appointmentService'
import ProjectIndexPage from '../pages/projectIndexPage'
import pagedModelProjectOutcomeSummaryFactory from '../testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import { pathWithQuery } from '../utils/utils'
import paths from '../paths'
import { getPaginationRequestParams } from '../utils/paginationUtils'
import AuditService from '../services/auditService'
import projectFactory from '../testutils/factories/projectFactory'
import pagedModelAppointmentSummaryFactory from '../testutils/factories/pagedModelAppointmentSummaryFactory'
import DateTimeFormats from '../utils/dateTimeUtils'
import { projectAppointmentsSortFields } from '../pages/projectPage'

jest.mock('./shared/getProvidersAndTeams')
jest.mock('../utils/paginationUtils')

describe('ProjectsController', () => {
  const username = 'user'

  const next: DeepMocked<NextFunction> = createMock<NextFunction>({})
  const response = createMock<Response>({ locals: { user: { username } } })

  const getPaginationRequestParamsMock: jest.Mock = getPaginationRequestParams as unknown as jest.Mock<
    ReturnType<typeof getPaginationRequestParams>
  >

  let projectsController: ProjectsController
  const auditService = createMock<AuditService>()
  const providerService = createMock<ProviderService>()
  const projectService = createMock<ProjectService>()
  const appointmentService = createMock<AppointmentService>()

  const providersAndTeams = {
    teamItems: [
      { text: 'Team 1', value: '1' },
      { text: 'Team 2', value: '2' },
    ],
    providerItems: [
      { text: 'Provider 1', value: '1' },
      { text: 'Provider 2', value: '2' },
    ],
  }

  const getProvidersMock: jest.Mock = getProvidersAndTeams as unknown as jest.Mock<Promise<ProvidersAndTeams>>

  const pageData = {
    page: 1,
    size: 10,
    sort: ['name'],
    hrefPrefix: 'someHrefPrefix',
  }

  beforeEach(() => {
    jest.resetAllMocks()
    projectsController = new ProjectsController(auditService, providerService, projectService, appointmentService)
    getProvidersMock.mockResolvedValue(providersAndTeams)

    getPaginationRequestParamsMock.mockReturnValue(pageData)
  })

  describe('index', () => {
    const request: DeepMocked<Request> = createMock<Request>({})
    it('renders the index page', async () => {
      request.query = { provider: 'x' }

      const requestHandler = projectsController.index()
      await requestHandler(request, response, next)

      expect(getProvidersAndTeams).toHaveBeenCalledWith({
        response,
        providerService,
        providerCode: 'x',
        teamCode: undefined,
      })

      expect(response.render).toHaveBeenCalledWith('projects/index', { form: providersAndTeams, backPath: '/' })
    })

    it.each(['', undefined, null])(
      'passes undefined to the getProvidersAndTeams handler if the input had no value',
      async (provider?: string | null) => {
        // strictNullChecks-todo -- From initial strictNullChecks audit
        request.query = { provider }

        const requestHandler = projectsController.index()
        await requestHandler(request, response, next)

        expect(getProvidersAndTeams).toHaveBeenCalledWith({
          response,
          providerService,
          providerCode: undefined,
          teamCode: undefined,
        })

        expect(response.render).toHaveBeenCalledWith('projects/index', { form: providersAndTeams, backPath: '/' })
      },
    )
  })

  describe('filter', () => {
    const request: DeepMocked<Request> = createMock<Request>({})
    const resultTableRowsSpy = jest.spyOn(ProjectIndexPage, 'tableHeaders')

    beforeEach(() => {
      resultTableRowsSpy.mockReturnValue([])
    })

    it('renders the index page with search results', async () => {
      const providerCode = 'x'
      const teamCode = 'y'
      request.query = { provider: providerCode, team: teamCode }

      const requestHandler = projectsController.filter()

      const projects = pagedModelProjectOutcomeSummaryFactory.build()
      projectService.getIndividualPlacementProjects.mockResolvedValue(projects)

      const projectRows = [[{ text: 'some value' }, { text: 'some other value' }]]
      jest.spyOn(ProjectIndexPage, 'projectSummaryList').mockReturnValue(projectRows)

      await requestHandler(request, response, next)

      expect(getProvidersAndTeams).toHaveBeenCalledWith({
        response,
        providerService,
        providerCode,
        teamCode,
      })

      expect(projectService.getIndividualPlacementProjects).toHaveBeenCalledWith({
        teamCode,
        providerCode,
        username,
        page: pageData.page,
        size: pageData.size,
        sort: pageData.sort,
      })

      expect(response.render).toHaveBeenCalledWith('projects/index', {
        form: providersAndTeams,
        backPath: '/',
        tableHeaders: [],
        projectRows,
        showNoResultsMessage: false,
        pageNumber: projects.page.number,
        pageSize: projects.page.size,
        totalElements: projects.page.totalElements,
        totalPages: projects.page.totalPages,
        hrefPrefix: 'someHrefPrefix',
      })
    })

    it('shows no results message if no results', async () => {
      const providerCode = 'x'
      const teamCode = 'y'
      request.query = { provider: providerCode, team: teamCode }

      const requestHandler = projectsController.filter()

      const projects = pagedModelProjectOutcomeSummaryFactory.build({ content: [] })
      projectService.getIndividualPlacementProjects.mockResolvedValue(projects)

      jest.spyOn(ProjectIndexPage, 'projectSummaryList').mockReturnValue([])

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('projects/index', {
        form: providersAndTeams,
        backPath: '/',
        tableHeaders: [],
        projectRows: [],
        showNoResultsMessage: true,
        pageNumber: projects.page.number,
        pageSize: projects.page.size,
        totalElements: projects.page.totalElements,
        totalPages: projects.page.totalPages,
        hrefPrefix: 'someHrefPrefix',
      })
    })

    it.each([undefined, null, ''])(
      'passes undefined to the getProvidersAndTeams handler if the inputs had no value',
      async (input?: string | null) => {
        // strictNullChecks-todo -- From initial strictNullChecks audit
        request.query = { provider: input, team: input }

        const projects = pagedModelProjectOutcomeSummaryFactory.build({ content: [] })
        projectService.getIndividualPlacementProjects.mockResolvedValue(projects)

        jest.spyOn(ProjectIndexPage, 'projectSummaryList').mockReturnValue([])

        const requestHandler = projectsController.filter()
        await requestHandler(request, response, next)

        expect(getProvidersAndTeams).toHaveBeenCalledWith({
          response,
          providerService,
          providerCode: undefined,
          teamCode: undefined,
        })
      },
    )

    it('renders the index page with errors if any errors', async () => {
      request.query = { provider: 'x' }

      const errors = { team: { text: 'error' } }
      const errorSummary = [{ text: 'Error', href: '#2', attributes: { 'some-attr': 'value' } }]
      jest.spyOn(ProjectIndexPage, 'validationErrors').mockReturnValue({ hasErrors: true, errors, errorSummary })

      const requestHandler = projectsController.filter()
      await requestHandler(request, response, next)
      expect(response.render).toHaveBeenCalledWith('projects/index', {
        form: providersAndTeams,
        backPath: '/',
        errors,
        errorSummary,
      })

      expect(projectService.getIndividualPlacementProjects).not.toHaveBeenCalled()
    })
  })

  describe('show', () => {
    const request: DeepMocked<Request> = createMock<Request>({
      params: { projectCode: 'ABC123', appointmentSection: 'missing-outcomes' },
    })
    it('renders the page with index back path if no search query in request', async () => {
      jest.spyOn(ProjectIndexPage, 'objectContainsSearchProperty').mockReturnValue(false)

      const backPath = paths.projects.index({})

      const requestHandler = projectsController.show()
      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('projects/show', expect.objectContaining({ backPath }))
    })

    it('renders the page with filter back path if any search query in request', async () => {
      const search = { provider: 'provider ' }
      jest.spyOn(ProjectIndexPage, 'objectContainsSearchProperty').mockReturnValue(true)

      const backPath = pathWithQuery(paths.projects.filter({}), search)

      const requestHandler = projectsController.show()
      const requestWithQuery = createMock<Request>({
        query: search,
        params: { projectCode: 'ABC123', appointmentSection: 'missing-outcomes' },
      })

      await requestHandler(requestWithQuery, response, next)

      expect(response.render).toHaveBeenCalledWith('projects/show', expect.objectContaining({ backPath }))
    })

    describe('for the missing-outcomes tab', () => {
      it('fetches appointments with missing outcomes', async () => {
        const today = '2025-02-01'
        const projectCode = 'ABC123'
        const project = projectFactory.build({ projectCode })
        const appointmentsWithMissingOutcomes = pagedModelAppointmentSummaryFactory.build({
          page: { totalElements: 3 },
        })

        projectService.getProject.mockResolvedValue(project)
        appointmentService.getProjectAppointments.mockResolvedValue(appointmentsWithMissingOutcomes)

        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(today)

        const requestWithSection = createMock<Request>({
          params: { projectCode, appointmentSection: 'missing-outcomes' },
          query: {},
        })

        const requestHandler = projectsController.show()
        await requestHandler(requestWithSection, response, next)

        expect(appointmentService.getProjectAppointments).toHaveBeenCalledWith({
          projectCode,
          username,
          query: {
            outcomeCodes: ['NO_OUTCOME'],
            toDate: today,
            page: pageData.page,
            size: pageData.size,
            sort: pageData.sort,
          },
        })

        expect(response.render).toHaveBeenCalledWith(
          'projects/show',
          expect.objectContaining({
            notFoundText: 'There are no people allocated to this placement with missing outcomes',
          }),
        )
      })

      it('defaults to ascending sort direction', async () => {
        const projectCode = 'ABC123'
        const project = projectFactory.build({ projectCode })
        const appointmentsWithMissingOutcomes = pagedModelAppointmentSummaryFactory.build({
          page: { totalElements: 3 },
        })

        projectService.getProject.mockResolvedValue(project)
        appointmentService.getProjectAppointments.mockResolvedValue(appointmentsWithMissingOutcomes)

        const requestWithSection = createMock<Request>({
          params: { projectCode, appointmentSection: 'missing-outcomes' },
          query: {},
        })

        const requestHandler = projectsController.show()
        await requestHandler(requestWithSection, response, next)

        expect(getPaginationRequestParams).toHaveBeenCalledWith(
          requestWithSection,
          paths.projects.showTab({ projectCode, appointmentSection: 'missing-outcomes' }),
          { by: 'date', direction: 'asc' },
          projectAppointmentsSortFields,
        )
      })
    })

    describe('for the past tab', () => {
      it('fetches appointments with outcomes', async () => {
        const today = '2025-02-01'
        const projectCode = 'ABC123'
        const project = projectFactory.build({ projectCode })
        const appointmentsWithMissingOutcomes = pagedModelAppointmentSummaryFactory.build({
          page: { totalElements: 0 },
        })
        const appointmentsWithOutcomes = pagedModelAppointmentSummaryFactory.build()

        projectService.getProject.mockResolvedValue(project)
        appointmentService.getProjectAppointments
          .mockResolvedValueOnce(appointmentsWithOutcomes)
          .mockResolvedValueOnce(appointmentsWithMissingOutcomes)

        jest.spyOn(DateTimeFormats, 'dateObjToIsoString').mockReturnValue(today)

        const requestWithSection = createMock<Request>({
          params: { projectCode, appointmentSection: 'past' },
          query: {},
        })

        const requestHandler = projectsController.show()
        await requestHandler(requestWithSection, response, next)

        expect(appointmentService.getProjectAppointments).toHaveBeenCalledWith({
          projectCode,
          username,
          query: {
            outcomeCodes: ['WITH_OUTCOME'],
            toDate: today,
            page: pageData.page,
            size: pageData.size,
            sort: pageData.sort,
          },
        })
        expect(appointmentService.getProjectAppointments).toHaveBeenCalledWith({
          projectCode,
          username,
          query: {
            outcomeCodes: ['NO_OUTCOME'],
            toDate: today,
            page: pageData.page,
            size: pageData.size,
            sort: pageData.sort,
          },
        })

        expect(response.render).toHaveBeenCalledWith(
          'projects/show',
          expect.objectContaining({
            notFoundText: 'There are no past appointments for this placement',
          }),
        )
      })

      it('defaults to descending sort direction', async () => {
        const projectCode = 'ABC123'
        const project = projectFactory.build({ projectCode })
        const appointments = pagedModelAppointmentSummaryFactory.build()

        projectService.getProject.mockResolvedValue(project)
        appointmentService.getProjectAppointments.mockResolvedValue(appointments)

        const requestWithSection = createMock<Request>({
          params: { projectCode, appointmentSection: 'past' },
          query: {},
        })

        const requestHandler = projectsController.show()
        await requestHandler(requestWithSection, response, next)

        expect(getPaginationRequestParams).toHaveBeenCalledWith(
          requestWithSection,
          paths.projects.showTab({ projectCode, appointmentSection: 'past' }),
          { by: 'date', direction: 'desc' },
          projectAppointmentsSortFields,
        )
      })
    })
  })
})
