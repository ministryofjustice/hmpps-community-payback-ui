import type { Request, RequestHandler, Response } from 'express'
import ProviderService from '../services/providerService'
import ProjectService from '../services/projectService'
import getTeams from './shared/getTeams'
import GovUkSelectInput from '../forms/GovUkSelectInput'
import { ProjectTypeDto } from '../@types/shared'

export default class DataController {
  constructor(
    private readonly providerService: ProviderService,
    private readonly projectService: ProjectService,
  ) {}

  teams(): RequestHandler {
    return async (_req: Request, res: Response) => {
      const { provider } = _req.params
      const teams = await getTeams({
        providerService: this.providerService,
        providerCode: provider,
        response: res,
      })
      res.send({ teams })
    }
  }

  projects(): RequestHandler {
    return async (_req: Request, res: Response) => {
      const { providerCode, teamCode, projectCode, projectTypeGroup } = _req.params

      if (!teamCode) {
        return res.send({ options: [{ value: '', text: 'Choose project' }] })
      }

      const projects = await this.projectService.getProjects({
        projectTypeGroup: projectTypeGroup as ProjectTypeDto['group'],
        username: res.locals.user.username,
        providerCode,
        teamCode,
        size: 500,
      })

      const options = GovUkSelectInput.getOptions(
        projects.content,
        'projectName',
        'projectCode',
        'Choose project',
        projectCode,
      )

      return res.send({ options })
    }
  }

  supervisors(): RequestHandler {
    return async (_req: Request, res: Response) => {
      const { providerCode, teamCode } = _req.params
      const selectedSupervisor = _req.query.supervisor?.toString()

      if (!teamCode) {
        return res.send({ options: [{ value: '', text: 'Choose supervisor' }] })
      }

      const supervisors = await this.providerService.getSupervisors({
        providerCode,
        teamCode,
        username: res.locals.user.username,
      })

      const options = GovUkSelectInput.getOptions(
        supervisors,
        'fullName',
        'code',
        'Choose supervisor',
        selectedSupervisor,
      )

      return res.send({ options })
    }
  }
}
