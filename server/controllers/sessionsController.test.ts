import { DeepMocked, createMock } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'

import SessionsController from './sessionsController'
import ProviderService from '../services/providerService'
import SessionService from '../services/sessionService'
import { PagedModelSessionSummaryDto } from '../@types/shared'
import SessionUtils from '../utils/sessionUtils'
import DateTimeFormats from '../utils/dateTimeUtils'
import GroupSessionIndexPage from '../pages/groupSessionIndexPage'
import { GovUkFrontendDateInputItem } from '../forms/GovukFrontendDateInput'
import LocationUtils from '../utils/locationUtils'
import sessionSummaryFactory from '../testutils/factories/sessionSummaryFactory'
import getProvidersAndTeams, { ProvidersAndTeams } from './shared/getProvidersAndTeams'
import sessionFactory from '../testutils/factories/sessionFactory'
import appointmentSummaryFactory from '../testutils/factories/appointmentSummaryFactory'
import offenderFullFactory from '../testutils/factories/offenderFullFactory'
import offenderLimitedFactory from '../testutils/factories/offenderLimitedFactory'
import pagedMetadataFactory from '../testutils/factories/pagedMetadataFactory'
import { getPaginationRequestParams } from '../utils/paginationUtils'
import paths from '../paths'
import { pathWithQuery } from '../utils/utils'
import AuditService from '../services/auditService'
import ReferenceDataService from '../services/referenceDataService'
import config from '../config'
import projectTypeFactory from '../testutils/factories/projectTypeFactory'
import * as Utils from '../utils/utils'

jest.mock('../pages/groupSessionIndexPage')
jest.mock('./shared/getProvidersAndTeams')
jest.mock('../utils/paginationUtils')
jest.mock('../config')

describe('SessionsController', () => {
  const next: DeepMocked<NextFunction> = createMock<NextFunction>({})

  let sessionsController: SessionsController
  const auditService = createMock<AuditService>()
  const providerService = createMock<ProviderService>()
  const sessionService = createMock<SessionService>()
  const referenceDataService = createMock<ReferenceDataService>()
  const pageMock: jest.Mock = GroupSessionIndexPage as unknown as jest.Mock<GroupSessionIndexPage>

  const getPaginationRequestParamsMock: jest.Mock = getPaginationRequestParams as unknown as jest.Mock<
    ReturnType<typeof getPaginationRequestParams>
  >

  const providersAndTeams = {
    provider: { value: 'X', text: 'Provider' },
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

  const originalAppointmentFeatureFlag = config.featureFlags.createAppointmentEnabled
  const originalOtherEteFlag = config.featureFlags.otherEteTabEnabled

  const paginationParams = {
    page: 1,
    hrefPrefix: 'someHrefPrefix',
    sort: ['date,asc'],
    size: 10,
  }

  afterEach(() => {
    config.featureFlags.createAppointmentEnabled = originalAppointmentFeatureFlag
    config.featureFlags.otherEteTabEnabled = originalOtherEteFlag
  })

  beforeEach(() => {
    jest.resetAllMocks()
    config.featureFlags.otherEteTabEnabled = true
    sessionsController = new SessionsController(auditService, providerService, sessionService, referenceDataService)
    pageMock.mockImplementation(() => {
      return {
        validationErrors: () => ({}),
        items: () => ({
          date: [] as GovUkFrontendDateInputItem[],
        }),
        searchValues: () => ({
          startDate: '2025-12-27',
          endDate: '2025-12-27',
        }),
        teamCode: 'XR2',
      }
    })
    getProvidersMock.mockResolvedValue(providersAndTeams)

    getPaginationRequestParamsMock.mockReturnValue(paginationParams)

    referenceDataService.getProjectTypes.mockResolvedValue({
      projectTypes: [],
    })
  })

  describe('index', () => {
    it('should render the dashboard page', async () => {
      const request = createMock<Request>({ query: {} })
      const response = createMock<Response>()

      const requestHandler = sessionsController.index()
      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/index', {
        form: providersAndTeams,
        searchPath: paths.sessions.search({}),
      })
    })
  })

  describe('search', () => {
    const resultTableRowsSpy = jest.spyOn(SessionUtils, 'sessionResultTableRows')

    beforeEach(() => {
      resultTableRowsSpy.mockReturnValue([])
    })

    it('should render the group session index page with errors', async () => {
      const errors = {
        someError: { text: 'error message' },
      }
      pageMock.mockImplementation(() => ({
        validationErrors: () => errors,
        items: () => ({
          date: [] as GovUkFrontendDateInputItem[],
        }),
      }))
      const requestHandler = sessionsController.search('GROUP')

      const req: DeepMocked<Request> = createMock<Request>({
        query: {
          team: 'XR123',
        },
      })

      const query = {
        ...(req.query as Record<string, string>),
        page: '0',
      }

      const response = createMock<Response>()
      await requestHandler(req, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/index', {
        form: { ...providersAndTeams, date: [] },
        errors,
        errorSummary: [
          expect.objectContaining({
            text: errors.someError.text,
            href: '#someError',
          }),
        ],
        sessionRows: [],
        searchPath: paths.sessions.search({}),
        subnavigationItems: [
          {
            text: 'Group sessions',
            href: pathWithQuery(paths.sessions.search({}), query),
            active: true,
          },
          {
            text: 'Inductions',
            href: pathWithQuery(paths.sessions.inductions({}), query),
            active: false,
          },
          {
            text: 'ETE outside Community Campus',
            href: pathWithQuery(paths.sessions.otherEte({}), query),
            active: false,
          },
        ],
      })
    })

    it('should render the dashboard page with search results', async () => {
      const formattedSessionRows = [[{ text: 'Some value' }, { text: 'Another value' }]]
      const username = 'test-user'

      resultTableRowsSpy.mockReturnValue(formattedSessionRows)

      const sessions: PagedModelSessionSummaryDto = {
        content: sessionSummaryFactory.buildList(2),
        page: pagedMetadataFactory.build(),
      }

      const projectTypes = projectTypeFactory.buildList(2)
      referenceDataService.getProjectTypes.mockResolvedValue({ projectTypes })
      const projectTypeCodes = [projectTypes[0].code, projectTypes[1].code]

      const response = createMock<Response>({
        locals: {
          user: { username },
        },
      })
      sessionService.getSessions.mockResolvedValue(sessions)

      const req: DeepMocked<Request> = createMock<Request>({
        query: {
          provider: 'X',
        },
      })

      const query = {
        ...(req.query as Record<string, string>),
        page: '0',
      }

      const requestHandler = sessionsController.search('GROUP')
      await requestHandler(req, response, next)

      expect(resultTableRowsSpy).toHaveBeenCalledWith(sessions, expect.any(Object) as DeepMocked<Request>)
      expect(response.render).toHaveBeenCalledWith('sessions/index', {
        form: {
          ...providersAndTeams,
          date: [],
        },
        sessionRows: formattedSessionRows,
        showNoResultsMessage: false,
        pageNumber: sessions.page.number,
        pageSize: sessions.page.size,
        totalElements: sessions.page.totalElements,
        totalPages: sessions.page.totalPages,
        hrefPrefix: 'someHrefPrefix',
        searchPath: paths.sessions.search({}),
        subnavigationItems: [
          {
            text: 'Group sessions',
            href: pathWithQuery(paths.sessions.search({}), query),
            active: true,
          },
          {
            text: 'Inductions',
            href: pathWithQuery(paths.sessions.inductions({}), query),
            active: false,
          },
          {
            text: 'ETE outside Community Campus',
            href: pathWithQuery(paths.sessions.otherEte({}), query),
            active: false,
          },
        ],
      })
      expect(referenceDataService.getProjectTypes).toHaveBeenCalledWith(username, 'GROUP')
      expect(sessionService.getSessions).toHaveBeenCalledWith({
        startDate: '2025-12-27',
        endDate: '2025-12-27',
        username,
        providerCode: 'X',
        projectType: projectTypeCodes,
        page: paginationParams.page,
        sort: paginationParams.sort,
        size: paginationParams.size,
      })
    })

    it('showNoResultsMessage should be true if sessions list is empty', async () => {
      const sessions: PagedModelSessionSummaryDto = {
        content: [],
        page: pagedMetadataFactory.build(),
      }
      resultTableRowsSpy.mockReturnValue([])
      sessionService.getSessions.mockResolvedValue(sessions)

      const response = createMock<Response>()

      const req: DeepMocked<Request> = createMock<Request>({
        query: {
          team: 'XR123',
          date: '07/07/2024',
        },
      })

      const requestHandler = sessionsController.search('GROUP')
      await requestHandler(req, response, next)

      expect(resultTableRowsSpy).toHaveBeenCalledWith(sessions, expect.any(Object) as DeepMocked<Request>)
      expect(response.render).toHaveBeenCalledWith(
        'sessions/index',
        expect.objectContaining({
          sessionRows: [],
          showNoResultsMessage: true,
        }),
      )
    })

    it('should render the inductions tab with search results', async () => {
      const formattedSessionRows = [[{ text: 'Some value' }, { text: 'Another value' }]]

      resultTableRowsSpy.mockReturnValue(formattedSessionRows)

      const sessions: PagedModelSessionSummaryDto = {
        content: sessionSummaryFactory.buildList(2),
        page: pagedMetadataFactory.build(),
      }

      const response = createMock<Response>()
      sessionService.getSessions.mockResolvedValue(sessions)

      const req: DeepMocked<Request> = createMock<Request>({})
      const query = {
        ...(req.query as Record<string, string>),
        page: '0',
      }

      const requestHandler = sessionsController.search('INDUCTION')
      await requestHandler(req, response, next)

      expect(resultTableRowsSpy).toHaveBeenCalledWith(sessions, expect.any(Object) as DeepMocked<Request>)
      expect(response.render).toHaveBeenCalledWith('sessions/index', {
        form: {
          ...providersAndTeams,
          date: [],
        },
        sessionRows: formattedSessionRows,
        showNoResultsMessage: false,
        pageNumber: sessions.page.number,
        pageSize: sessions.page.size,
        totalElements: sessions.page.totalElements,
        totalPages: sessions.page.totalPages,
        hrefPrefix: 'someHrefPrefix',
        searchPath: paths.sessions.inductions({}),
        subnavigationItems: [
          {
            text: 'Group sessions',
            href: pathWithQuery(paths.sessions.search({}), query),
            active: false,
          },
          {
            text: 'Inductions',
            href: pathWithQuery(paths.sessions.inductions({}), query),
            active: true,
          },
          {
            text: 'ETE outside Community Campus',
            href: pathWithQuery(paths.sessions.otherEte({}), query),
            active: false,
          },
        ],
      })
    })

    it('should render the other ETE tab with search results', async () => {
      const username = 'test-user'
      const formattedSessionRows = [[{ text: 'Some value' }, { text: 'Another value' }]]
      resultTableRowsSpy.mockReturnValue(formattedSessionRows)

      const sessions: PagedModelSessionSummaryDto = {
        content: sessionSummaryFactory.buildList(2),
        page: pagedMetadataFactory.build(),
      }
      sessionService.getSessions.mockResolvedValue(sessions)

      const projectTypes = projectTypeFactory.buildList(2, { group: 'OTHER_ETE' })
      referenceDataService.getProjectTypes.mockResolvedValue({ projectTypes })

      const response = createMock<Response>({ locals: { user: { username } } })
      const req: DeepMocked<Request> = createMock<Request>({ query: { provider: 'X' } })
      const query = {
        ...(req.query as Record<string, string>),
        page: '0',
      }

      const requestHandler = sessionsController.search('OTHER_ETE')
      await requestHandler(req, response, next)

      expect(referenceDataService.getProjectTypes).toHaveBeenCalledWith(username, 'OTHER_ETE')
      expect(sessionService.getSessions).toHaveBeenCalledWith({
        startDate: '2025-12-27',
        endDate: '2025-12-27',
        username,
        providerCode: 'X',
        projectType: [projectTypes[0].code, projectTypes[1].code],
        page: paginationParams.page,
        sort: paginationParams.sort,
        size: paginationParams.size,
      })
      expect(getPaginationRequestParamsMock).toHaveBeenCalledWith(req, paths.sessions.otherEte({}), { by: 'date' }, [
        'date',
        'projectName',
        'allocatedCount',
        'outcomeCount',
      ])
      expect(response.render).toHaveBeenCalledWith('sessions/index', {
        form: {
          ...providersAndTeams,
          date: [],
        },
        sessionRows: formattedSessionRows,
        showNoResultsMessage: false,
        pageNumber: sessions.page.number,
        pageSize: sessions.page.size,
        totalElements: sessions.page.totalElements,
        totalPages: sessions.page.totalPages,
        hrefPrefix: 'someHrefPrefix',
        searchPath: paths.sessions.otherEte({}),
        subnavigationItems: [
          {
            text: 'Group sessions',
            href: pathWithQuery(paths.sessions.search({}), query),
            active: false,
          },
          {
            text: 'Inductions',
            href: pathWithQuery(paths.sessions.inductions({}), query),
            active: false,
          },
          {
            text: 'ETE outside Community Campus',
            href: pathWithQuery(paths.sessions.otherEte({}), query),
            active: true,
          },
        ],
      })
    })

    it('should not include the other ETE tab when the other ETE tab flag is disabled', async () => {
      config.featureFlags.otherEteTabEnabled = false

      const sessions: PagedModelSessionSummaryDto = {
        content: [],
        page: pagedMetadataFactory.build(),
      }
      sessionService.getSessions.mockResolvedValue(sessions)

      const req: DeepMocked<Request> = createMock<Request>({ query: {} })
      const response = createMock<Response>()
      const query = { page: '0' }

      await sessionsController.search('GROUP')(req, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'sessions/index',
        expect.objectContaining({
          subnavigationItems: [
            {
              text: 'Group sessions',
              href: pathWithQuery(paths.sessions.search({}), query),
              active: true,
            },
            {
              text: 'Inductions',
              href: pathWithQuery(paths.sessions.inductions({}), query),
              active: false,
            },
          ],
        }),
      )
    })
  })

  describe('show', () => {
    it('should render the session page', async () => {
      const session = sessionFactory.build()
      sessionService.getSession.mockResolvedValue(session)

      const sessionList = [[{ text: 'name' }, { text: 'CRN123' }]]

      jest.spyOn(SessionUtils, 'sessionListTableRows').mockReturnValue(sessionList)

      const date = '1 January 2025'
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)

      const formattedLocation = '29 Acacia Road'
      jest.spyOn(LocationUtils, 'locationToString').mockReturnValue(formattedLocation)

      const backPath = paths.sessions.index({})

      const requestHandler = sessionsController.show()
      const projectCode = '12'
      const request = createMock<Request>({ query: {}, params: { projectCode, date } })
      const response = createMock<Response>()

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/show', {
        session: {
          ...session,
          date,
          formattedLocation,
          region: session.providerName,
          team: session.teamName,
          projectType: session.projectType.name,
        },
        sessionList,
        backPath,
        createAppointmentPath: null,
      })
    })

    it('should pass search back link to view if provider param', async () => {
      const session = sessionFactory.build()
      sessionService.getSession.mockResolvedValue(session)

      const search = { provider: 'provider ' }
      jest.spyOn(GroupSessionIndexPage, 'objectContainsSearchProperty').mockReturnValue(true)

      const backPath = pathWithQuery(paths.sessions.search({}), search)

      const requestHandler = sessionsController.show()
      const response = createMock<Response>()
      const requestWithQuery = createMock<Request>({ query: search, params: { projectCode: '1', date: '12/34' } })

      await requestHandler(requestWithQuery, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/show', expect.objectContaining({ backPath }))
    })

    it('should use inductions path on the back link when viewing an induction session', async () => {
      const session = sessionFactory.build({ projectType: projectTypeFactory.build({ group: 'INDUCTION' }) })
      sessionService.getSession.mockResolvedValue(session)

      const search = { provider: 'provider ' }
      jest.spyOn(GroupSessionIndexPage, 'objectContainsSearchProperty').mockReturnValue(true)

      const backPath = pathWithQuery(paths.sessions.inductions({}), search)

      const requestHandler = sessionsController.show()
      const response = createMock<Response>()
      const requestWithQuery = createMock<Request>({ query: search, params: { projectCode: '1', date: '12/34' } })

      await requestHandler(requestWithQuery, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/show', expect.objectContaining({ backPath }))
    })

    it('should use other ETE path on the back link when viewing an other ETE session', async () => {
      const session = sessionFactory.build({ projectType: projectTypeFactory.build({ group: 'OTHER_ETE' }) })
      sessionService.getSession.mockResolvedValue(session)

      const search = { provider: 'provider ' }
      jest.spyOn(GroupSessionIndexPage, 'objectContainsSearchProperty').mockReturnValue(true)

      const backPath = pathWithQuery(paths.sessions.otherEte({}), search)

      const requestHandler = sessionsController.show()
      const response = createMock<Response>()
      const requestWithQuery = createMock<Request>({ query: search, params: { projectCode: '1', date: '12/34' } })

      await requestHandler(requestWithQuery, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/show', expect.objectContaining({ backPath }))
    })

    describe('bulkUpdatePath', () => {
      it('should return bulk update path if at least one appointment has no contact outcome and full offender', async () => {
        const projectCode = 'P123'
        const date = '2026-06-12'
        const query = { provider: 'P1' }

        const session = sessionFactory.build({
          projectCode,
          date,
          appointmentSummaries: [
            appointmentSummaryFactory.build({
              contactOutcome: undefined,
              offender: offenderFullFactory.build(),
            }),
          ],
        })
        sessionService.getSession.mockResolvedValue(session)

        const requestHandler = sessionsController.show()
        const response = createMock<Response>()
        const originalPath = '/some/original/path'
        const request = createMock<Request>({ params: { projectCode, date }, query, originalUrl: originalPath })

        const mockedPath = '/mocked/path'

        jest.spyOn(Utils, 'pathWithQuery').mockReturnValue(mockedPath)

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'sessions/show',
          expect.objectContaining({
            bulkUpdatePath: mockedPath,
          }),
        )

        expect(Utils.pathWithQuery).toHaveBeenCalledWith(
          paths.sessions.update({ projectCode: session.projectCode, date: session.date, page: 'select-people' }),
          { originalPath },
          { encode: true },
        )
      })

      it('should not return bulk update path if there is no full offender', async () => {
        const projectCode = 'P123'
        const date = '2026-06-12'
        const query = { provider: 'P1' }

        const session = sessionFactory.build({
          projectCode,
          date,
          appointmentSummaries: [
            appointmentSummaryFactory.build({
              contactOutcome: undefined,
              offender: offenderLimitedFactory.build(),
            }),
          ],
        })
        sessionService.getSession.mockResolvedValue(session)

        const requestHandler = sessionsController.show()
        const response = createMock<Response>()
        const request = createMock<Request>({ params: { projectCode, date }, query })

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'sessions/show',
          expect.objectContaining({
            bulkUpdatePath: undefined,
          }),
        )
      })

      it('should not return bulk update path if all appointments have contact outcomes', async () => {
        const projectCode = 'P123'
        const date = '2026-06-12'
        const query = { provider: 'P1' }

        const session = sessionFactory.build({
          projectCode,
          date,
          appointmentSummaries: [
            appointmentSummaryFactory.build({
              offender: offenderFullFactory.build(),
            }),
            appointmentSummaryFactory.build({
              offender: offenderFullFactory.build(),
            }),
          ],
        })
        sessionService.getSession.mockResolvedValue(session)

        const requestHandler = sessionsController.show()
        const response = createMock<Response>()
        const request = createMock<Request>({
          params: { projectCode, date },
          query,
        })

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'sessions/show',
          expect.objectContaining({
            bulkUpdatePath: undefined,
          }),
        )
      })
    })

    describe('createAppointmentPath', () => {
      it('returns null if feature flag is disabled', async () => {
        const session = sessionFactory.build()
        sessionService.getSession.mockResolvedValue(session)

        config.featureFlags.createAppointmentEnabled = false

        const requestHandler = sessionsController.show()
        const response = createMock<Response>()
        const request = createMock<Request>({
          query: {},
          params: { projectCode: session.projectCode, date: session.date },
        })

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'sessions/show',
          expect.objectContaining({
            createAppointmentPath: null,
          }),
        )
      })

      it('returns path if feature flag is enabled', async () => {
        const session = sessionFactory.build()
        sessionService.getSession.mockResolvedValue(session)

        config.featureFlags.createAppointmentEnabled = true

        const requestHandler = sessionsController.show()
        const response = createMock<Response>()
        const originalUrl = '/some/original/path'
        const request = createMock<Request>({
          query: {},
          params: { projectCode: session.projectCode, date: session.date },
          originalUrl,
        })
        const mockedPath = '/mocked/path'

        jest.spyOn(Utils, 'pathWithQuery').mockReturnValue(mockedPath)

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith(
          'sessions/show',
          expect.objectContaining({
            createAppointmentPath: mockedPath,
          }),
        )

        expect(Utils.pathWithQuery).toHaveBeenCalledWith(
          paths.sessions.create.findAPerson({ projectCode: session.projectCode, date: session.date }),
          { originalPath: originalUrl },
          { encode: true },
        )
      })
    })
  })
})
