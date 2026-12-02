import { DeepMocked, createMock } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'

import CourseCompletionsController from '.'
import CourseCompletionService from '../../services/courseCompletionService'
import courseCompletionFactory from '../../testutils/factories/courseCompletionFactory'
import CourseCompletionIndexPage from '../../pages/courseCompletionIndexPage'
import pagedModelCourseCompletionEventFactory from '../../testutils/factories/pagedModelCourseCompletionEventFactory'
import pagedMetadataFactory from '../../testutils/factories/pagedMetadataFactory'
import { getPaginationRequestParams } from '../../utils/paginationUtils'
import ProviderService from '../../services/providerService'
import ReferenceDataService from '../../services/referenceDataService'
import getProvidersAndPdus, { ProvidersAndPdus } from '../shared/getProvidersAndPdus'
import CourseCompletionFormService from '../../services/forms/courseCompletionFormService'
import { pathWithQuery } from '../../utils/utils'
import paths from '../../paths'
import courseCompletionFormFactory from '../../testutils/factories/courseCompletionFormFactory'
import AuditService from '../../services/auditService'
import courseCompletionRecommendationFactory from '../../testutils/factories/courseCompletionRecommendationFactory'
import DateTimeFormats from '../../utils/dateTimeUtils'
import CourseCompletionUtils from '../../utils/courseCompletionUtils'
import { GovUkSummaryListItem } from '../../@types/user-defined'

jest.mock('../../pages/courseCompletionIndexPage')
jest.mock('../../utils/paginationUtils')
jest.mock('../shared/getProvidersAndPdus')

describe('CourseCompletionsController', () => {
  const request: DeepMocked<Request> = createMock<Request>({})
  const next: DeepMocked<NextFunction> = createMock<NextFunction>({})

  let courseCompletionsController: CourseCompletionsController
  const auditService = createMock<AuditService>()
  const courseCompletionService = createMock<CourseCompletionService>()
  const providerService = createMock<ProviderService>()
  const referenceDataService = createMock<ReferenceDataService>()
  const formService = createMock<CourseCompletionFormService>()

  const providersAndPdus = {
    provider: { value: 'X', text: 'Provider' },
    pduItems: [
      { text: 'PDU 1', value: '1' },
      { text: 'PDU 2', value: '2' },
    ],
    providerItems: [
      { text: 'Provider 1', value: '1' },
      { text: 'Provider 2', value: '2' },
    ],
  }

  const getProvidersAndPdusMock: jest.Mock = getProvidersAndPdus as unknown as jest.Mock<Promise<ProvidersAndPdus>>

  const pageMock: jest.Mock = CourseCompletionIndexPage as unknown as jest.Mock<CourseCompletionIndexPage>

  const getPaginationRequestParamsMock: jest.Mock = getPaginationRequestParams as unknown as jest.Mock<
    ReturnType<typeof getPaginationRequestParams>
  >

  const mockValidate = jest.fn()
  const mockTableRows = jest.fn()
  const mockTableHeaders = jest.fn()

  const courseCompletionTableHeaders = [
    { text: 'Name' },
    { text: 'ID' },
    { text: 'Course' },
    { text: 'Date completed' },
    { html: 'Actions' },
  ]
  const courseCompletionTableRows = [
    { text: 'Some name' },
    { text: 'Some ID' },
    { text: 'Some course name' },
    { text: 'Some date completed' },
    { html: 'View' },
  ]

  const mockTime = '5 hours and 30 minutes'

  const mockCompletionDetailsRow = [{ key: { title: 'Attempt 1' } } as unknown as GovUkSummaryListItem]

  const form = courseCompletionFormFactory.build()

  beforeEach(() => {
    jest.resetAllMocks()
    courseCompletionsController = new CourseCompletionsController(
      auditService,
      courseCompletionService,
      providerService,
      referenceDataService,
      formService,
    )

    mockTableHeaders.mockReturnValue(courseCompletionTableHeaders)
    mockTableRows.mockReturnValue(courseCompletionTableRows)
    formService.createForm.mockResolvedValue({ formId: '1', formData: form })

    pageMock.mockImplementation(() => {
      return {
        validate: mockValidate,
        courseCompletionTableHeaders: mockTableHeaders,
        courseCompletionTableRows: mockTableRows,
      }
    })
    getPaginationRequestParamsMock.mockReturnValue({
      page: 1,
      hrefPrefix: 'someHrefPrefix',
      sortBy: 'someField',
      sortDirection: 'asc',
      sort: undefined,
      size: undefined,
    })
    getProvidersAndPdusMock.mockResolvedValue(providersAndPdus)

    jest.spyOn(CourseCompletionUtils, 'completionDetailsRows').mockReturnValue(mockCompletionDetailsRow)
    jest.spyOn(DateTimeFormats, 'hoursAndMinutesToHumanReadable').mockReturnValue(mockTime)
  })

  describe('index', () => {
    it('should render the search page', async () => {
      const response = createMock<Response>()

      request.query = { provider: 'x' }

      const requestHandler = courseCompletionsController.index()
      await requestHandler(request, response, next)

      expect(getProvidersAndPdus).toHaveBeenCalledWith({
        response,
        providerService,
        referenceDataService,
        providerCode: 'x',
        pduId: undefined,
      })

      expect(response.render).toHaveBeenCalledWith('courseCompletions/index', { searchForm: providersAndPdus })
    })
  })

  describe('search', () => {
    it('should render the page with errors', async () => {
      const errors = {
        someError: { text: 'error message' },
      }
      mockValidate.mockReturnValue({ hasErrors: true, errors })

      const requestHandler = courseCompletionsController.search()

      const req: DeepMocked<Request> = createMock<Request>({})

      const response = createMock<Response>()
      await requestHandler(req, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'courseCompletions/index',
        expect.objectContaining({
          errors,
          errorSummary: [
            {
              text: errors.someError.text,
              href: '#someError',
            },
          ],
        }),
      )
    })

    it('should render the page with results', async () => {
      const courseCompletions = pagedModelCourseCompletionEventFactory.build({
        page: { ...pagedMetadataFactory.build(), number: 2 },
      })

      courseCompletionService.searchCourseCompletions.mockResolvedValue(courseCompletions)

      const req: DeepMocked<Request> = createMock<Request>({
        query: {
          provider: 'N56',
          pdu: '123',
        },
      })
      mockValidate.mockReturnValue({ hasErrors: false, data: { provider: 'N56' } })

      const username = 'username'
      const response = createMock<Response>({ locals: { user: { username } } })
      const requestHandler = courseCompletionsController.search()
      await requestHandler(req, response, next)

      expect(courseCompletionService.searchCourseCompletions).toHaveBeenCalledWith({
        providerCode: 'N56',
        pduId: '123',
        page: 1,
        sort: undefined,
        size: undefined,
        resolutionStatus: 'Unresolved',
        showCourseFailures: 'OnlyWhenMaxAttemptsReached',
        username,
      })

      expect(response.render).toHaveBeenCalledWith('courseCompletions/index', {
        courseCompletionRows: courseCompletionTableRows,
        courseCompletionTableHeaders,
        showNoResultsMessage: false,
        hrefPrefix: 'someHrefPrefix',
        pageNumber: courseCompletions.page.number,
        totalPages: courseCompletions.page.totalPages,
        totalElements: courseCompletions.page.totalElements,
        pageSize: courseCompletions.page.size,
        searchForm: providersAndPdus,
      })
    })

    it('showNoResultsMessage should be true when there are no results', async () => {
      const courseCompletions = pagedModelCourseCompletionEventFactory.build({ content: [] })

      courseCompletionService.searchCourseCompletions.mockResolvedValue(courseCompletions)
      mockTableHeaders.mockReturnValue([])
      mockTableRows.mockReturnValue([])

      const req: DeepMocked<Request> = createMock<Request>({
        query: {
          provider: 'N56',
          pdu: '123',
        },
      })
      mockValidate.mockReturnValue({ hasErrors: false, data: { provider: 'N56' } })

      const response = createMock<Response>()
      const requestHandler = courseCompletionsController.search()
      await requestHandler(req, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'courseCompletions/index',
        expect.objectContaining({
          courseCompletionRows: [],
          showNoResultsMessage: true,
        }),
      )
    })
  })

  describe('show', () => {
    it('should render the show page', async () => {
      const response = createMock<Response>()

      const courseCompletion = courseCompletionFactory.build()

      courseCompletionService.getCourseCompletion.mockResolvedValue(courseCompletion)
      courseCompletionService.getRecommendedSelection.mockResolvedValue(
        courseCompletionRecommendationFactory.build({ crn: null }),
      )

      const req: DeepMocked<Request> = createMock<Request>({
        query: {
          provider: '1',
          pdu: '123',
        },
      })

      const requestHandler = courseCompletionsController.show()
      await requestHandler(req, response, next)

      expect(response.render).toHaveBeenCalledWith('courseCompletions/show', {
        courseCompletion: {
          ...courseCompletion,
          expectedTimeSpent: mockTime,
          expectedPlus20: mockTime,
          totalTimeSpent: mockTime,
        },
        completionDetailsRows: mockCompletionDetailsRow,
        backLink: pathWithQuery(paths.courseCompletions.search({}), req.query as Record<string, string>),
        processLink: pathWithQuery(paths.courseCompletions.process({ id: courseCompletion.id, page: 'crn' }), {
          ...req.query,
          form: '1',
        }),
      })
    })

    it('should return person page with process link if recommended CRN', async () => {
      const response = createMock<Response>()

      const courseCompletion = courseCompletionFactory.build()

      courseCompletionService.getCourseCompletion.mockResolvedValue(courseCompletion)

      const recommendation = courseCompletionRecommendationFactory.build()

      courseCompletionService.getRecommendedSelection.mockResolvedValue(recommendation)

      const req: DeepMocked<Request> = createMock<Request>({
        query: {
          provider: '1',
          pdu: '123',
        },
      })

      const requestHandler = courseCompletionsController.show()
      await requestHandler(req, response, next)

      expect(response.render).toHaveBeenCalledWith('courseCompletions/show', {
        courseCompletion: {
          ...courseCompletion,
          expectedTimeSpent: mockTime,
          expectedPlus20: mockTime,
          totalTimeSpent: mockTime,
        },
        completionDetailsRows: mockCompletionDetailsRow,
        backLink: pathWithQuery(paths.courseCompletions.search({}), req.query as Record<string, string>),
        processLink: pathWithQuery(paths.courseCompletions.process({ id: courseCompletion.id, page: 'person' }), {
          ...req.query,
          form: '1',
        }),
      })
    })
  })
})
