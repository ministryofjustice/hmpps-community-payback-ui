import type { Response } from 'express'
import getProjects from './getProjects'
import ProjectService from '../../services/projectService'
import pagedModelProjectOutcomeSummaryFactory from '../../testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import GovUkSelectInput from '../../forms/GovUkSelectInput'

describe('getProjects', () => {
  const projectTypeGroup = 'GROUP'
  const providerCode = 'P1'
  const projectCode = 'PR1'
  const username = 'username'
  const response = {
    locals: {
      user: {
        username: 'username',
      },
    },
  } as Response

  it('returns choose a team when no team code is provided', async () => {
    const projectService = { getProjects: jest.fn() } as unknown as ProjectService

    const result = await getProjects({
      projectTypeGroup,
      projectService,
      projectCode,
      providerCode,
      response,
      username,
    })
    expect(result).toEqual([{ value: '', text: 'Choose a team' }])
  })

  it('returns project items when team code is provided', async () => {
    const projects = pagedModelProjectOutcomeSummaryFactory.build()
    const projectService = {
      getProjects: jest.fn().mockResolvedValue(projects),
    } as unknown as ProjectService
    const projectItems = [
      { value: 'A', text: 'Project A' },
      { value: 'B', text: 'Project B' },
    ]
    jest.spyOn(GovUkSelectInput, 'getOptions').mockReturnValue(projectItems)

    const teamCode = 'T1'

    const result = await getProjects({
      projectTypeGroup,
      projectService,
      projectCode,
      providerCode,
      teamCode,
      response,
      username,
    })

    expect(result).toEqual(projectItems)
  })
})
