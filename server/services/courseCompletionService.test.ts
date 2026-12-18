import { createMock } from '@golevelup/ts-jest'
import type { AuthenticationClient } from '@ministryofjustice/hmpps-auth-clients'
import CourseCompletionClient from '../data/courseCompletionClient'
import courseCompletionFactory from '../testutils/factories/courseCompletionFactory'
import courseCompletionHistoryFactory from '../testutils/factories/courseCompletionHistoryFactory'
import courseCompletionRecommendationFactory from '../testutils/factories/courseCompletionRecommendationFactory'
import courseCompletionResolutionFactory from '../testutils/factories/courseCompletionResolutionFactory'
import pagedModelCourseCompletionEventFactory from '../testutils/factories/pagedModelCourseCompletionEventFactory'
import CourseCompletionService from './courseCompletionService'

jest.mock('../data/courseCompletionClient')

describe('CourseCompletionService', () => {
  const courseCompletionClient = new CourseCompletionClient(
    createMock<AuthenticationClient>(),
  ) as jest.Mocked<CourseCompletionClient>
  let courseCompletionService: CourseCompletionService

  beforeEach(() => {
    jest.resetAllMocks()
    courseCompletionService = new CourseCompletionService(courseCompletionClient)
  })

  it('should call getCourseCompletion on the api client and return its result', async () => {
    const courseCompletion = courseCompletionFactory.build()

    courseCompletionClient.find.mockResolvedValue(courseCompletion)

    const result = await courseCompletionService.getCourseCompletion({
      id: 'abc-123',
      username: 'some-username',
    })

    expect(courseCompletionClient.find).toHaveBeenCalledTimes(1)
    expect(result).toEqual(courseCompletion)
  })

  it('should call getCourseCompletions on the api client and return its result', async () => {
    const courseCompletionsPagedResponse = pagedModelCourseCompletionEventFactory.build()

    courseCompletionClient.getCourseCompletions.mockResolvedValue(courseCompletionsPagedResponse)

    const result = await courseCompletionService.searchCourseCompletions({
      username: 'some-username',
      providerCode: 'A1234',
      pduId: '123',
      dateFrom: '2025-09-01',
      dateTo: '2025-09-02',
      sort: ['lastName,desc'],
      page: 0,
      size: 10,
    })

    expect(courseCompletionClient.getCourseCompletions).toHaveBeenCalledTimes(1)
    expect(courseCompletionClient.getCourseCompletions).toHaveBeenCalledWith({
      username: 'some-username',
      providerCode: 'A1234',
      pduId: '123',
      dateFrom: '2025-09-01',
      dateTo: '2025-09-02',
      sort: ['lastName,desc'],
      page: 0,
      size: 10,
    })
    expect(result).toEqual({
      ...courseCompletionsPagedResponse,
      page: { ...courseCompletionsPagedResponse.page, number: courseCompletionsPagedResponse.page.number + 1 },
    })
  })

  it('should call getCourseCompletions with default values for sort, size and page', async () => {
    const courseCompletionsPagedResponse = pagedModelCourseCompletionEventFactory.build()

    courseCompletionClient.getCourseCompletions.mockResolvedValue(courseCompletionsPagedResponse)

    await courseCompletionService.searchCourseCompletions({
      username: 'some-username',
      providerCode: 'A1234',
      pduId: '123',
      dateFrom: '2025-09-01',
      dateTo: '2025-09-02',
      page: 1,
      sort: ['completionDateTime,asc'],
      size: 10,
    })

    expect(courseCompletionClient.getCourseCompletions).toHaveBeenCalledWith(
      expect.objectContaining({
        sort: ['completionDateTime,asc'],
        page: 1,
        size: 10,
      }),
    )
  })

  it('should call getCourseCompletions with correct values for sort parameters when sorting by multiple fields', async () => {
    const courseCompletionsPagedResponse = pagedModelCourseCompletionEventFactory.build()

    courseCompletionClient.getCourseCompletions.mockResolvedValue(courseCompletionsPagedResponse)

    await courseCompletionService.searchCourseCompletions({
      username: 'some-username',
      providerCode: 'A1234',
      pduId: '123',
      dateFrom: '2025-09-01',
      dateTo: '2025-09-02',
      page: 1,
      sort: ['firstName,asc', 'lastName,asc'],
      size: 10,
    })

    expect(courseCompletionClient.getCourseCompletions).toHaveBeenCalledWith(
      expect.objectContaining({
        sort: ['firstName,asc', 'lastName,asc'],
        page: 1,
        size: 10,
      }),
    )
  })

  it('should call saveResolution on the api client', async () => {
    const courseCompletionData = courseCompletionResolutionFactory.build()

    await courseCompletionService.saveResolution({ id: 'test-id', username: 'some-username' }, courseCompletionData)

    expect(courseCompletionClient.save).toHaveBeenCalledTimes(1)
  })

  it('should call getRecommendedSelection on the api client and return its result', async () => {
    const recommendation = courseCompletionRecommendationFactory.build()

    courseCompletionClient.getRecommendedSelection.mockResolvedValue(recommendation)

    const result = await courseCompletionService.getRecommendedSelection({
      id: 'abc-123',
      username: 'some-username',
    })

    expect(courseCompletionClient.getRecommendedSelection).toHaveBeenCalledWith({
      id: 'abc-123',
      username: 'some-username',
    })
    expect(result).toEqual(recommendation)
  })

  it('should call getHistory on the api client and return its result', async () => {
    const history = courseCompletionHistoryFactory.build()

    courseCompletionClient.getHistory.mockResolvedValue(history)

    const result = await courseCompletionService.getHistory({
      id: 'abc-123',
      username: 'some-username',
      blockSize: 3,
    })

    expect(courseCompletionClient.getHistory).toHaveBeenCalledWith({
      id: 'abc-123',
      username: 'some-username',
      blockSize: 3,
    })
    expect(result).toEqual(history)
  })
})
