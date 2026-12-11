import { DeepMocked, createMock } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'

import DataController from './dataController'
import ProviderService from '../services/providerService'
import { GovUkSelectOption } from '../@types/user-defined'
import getTeams from './shared/getTeams'
import ProjectService from '../services/projectService'
import pagedModelProjectOutcomeSummaryFactory from '../testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import supervisorSummaryFactory from '../testutils/factories/supervisorSummaryFactory'

jest.mock('./shared/getTeams')

describe('DataController', () => {
  const next: DeepMocked<NextFunction> = createMock<NextFunction>({})
  const providerService = createMock<ProviderService>()
  const projectService = createMock<ProjectService>()
  const getTeamsMock: jest.Mock = getTeams as unknown as jest.Mock<Promise<Array<GovUkSelectOption>>>

  let dataController: DataController

  beforeEach(() => {
    jest.resetAllMocks()
    dataController = new DataController(providerService, projectService)
  })

  describe('teams', () => {
    it('should return a list of teams', async () => {
      const teams = [
        { text: 'Team 1', value: '1' },
        { text: 'Team 2', value: '2' },
      ]
      getTeamsMock.mockResolvedValueOnce(teams)

      const request = createMock<Request>({ params: { provider: 'some-provider' } })
      const response = createMock<Response>()

      const requestHandler = dataController.teams()
      await requestHandler(request, response, next)

      expect(response.send).toHaveBeenCalledWith({ teams })
    })
  })

  describe('projects', () => {
    it('returns placeholder when no team code is provided', async () => {
      const request = createMock<Request>({ params: { teamCode: '' } })
      const response = createMock<Response>()

      await dataController.projects()(request, response, next)

      expect(projectService.getProjects).not.toHaveBeenCalled()
      expect(response.send).toHaveBeenCalledWith({ options: [{ value: '', text: 'Choose project' }] })
    })

    it('returns project items when team code is provided', async () => {
      const projects = pagedModelProjectOutcomeSummaryFactory.build()
      projectService.getProjects.mockResolvedValueOnce(projects)

      const request = createMock<Request>({
        params: { providerCode: 'P1', teamCode: 'T1', projectTypeGroup: 'GROUP' },
      })
      const response = createMock<Response>({
        locals: { user: { username: 'username' } },
      })

      await dataController.projects()(request, response, next)

      expect(projectService.getProjects).toHaveBeenCalledWith({
        providerCode: 'P1',
        teamCode: 'T1',
        projectTypeGroup: 'GROUP',
        username: 'username',
        size: 500,
      })
      expect(response.send).toHaveBeenCalledWith({
        options: [
          { text: 'Choose project', value: '', selected: true },
          ...projects.content.map(project => ({
            text: project.projectName,
            value: project.projectCode,
            selected: false,
          })),
        ],
      })
    })
  })

  describe('supervisors', () => {
    it('returns placeholder when no teamCode is provided', async () => {
      const request = createMock<Request>({ params: { teamCode: '' } })
      const response = createMock<Response>()

      await dataController.supervisors()(request, response, next)

      expect(providerService.getSupervisors).not.toHaveBeenCalled()
      expect(response.send).toHaveBeenCalledWith({ options: [{ value: '', text: 'Choose supervisor' }] })
    })

    it('returns a list of supervisors', async () => {
      const supervisors = supervisorSummaryFactory.buildList(2)
      providerService.getSupervisors.mockResolvedValueOnce(supervisors)

      const request = createMock<Request>({
        params: { providerCode: 'P1', teamCode: 'T1' },
        query: {},
      })
      const response = createMock<Response>({
        locals: { user: { username: 'username' } },
      })

      await dataController.supervisors()(request, response, next)

      expect(providerService.getSupervisors).toHaveBeenCalledWith({
        providerCode: 'P1',
        teamCode: 'T1',
        username: 'username',
      })

      expect(response.send).toHaveBeenCalledWith({
        options: [
          { text: 'Choose supervisor', value: '', selected: true },
          ...supervisors.map(supervisor => ({
            text: supervisor.fullName,
            value: supervisor.code,
            selected: false,
          })),
        ],
      })
    })
  })
})
