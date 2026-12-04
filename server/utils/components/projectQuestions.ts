import { ProjectsAndTeamsViewData } from '../../controllers/shared/getProjectsAndTeams'
import { ValidatedDataOrValidationErrors } from '../../@types/user-defined'
import { ProviderSummaryDto } from '../../@types/shared'

export interface ProjectQuestionsBody {
  team?: string
  project?: string
}

type ProjectQuestionsForm = {
  projectTeam?: ProviderSummaryDto
  project?: ProviderSummaryDto
}

export default class ProjectQuestions {
  static validate(
    body: ProjectQuestionsBody,
  ): ValidatedDataOrValidationErrors<ProjectQuestionsBody, Required<ProjectQuestionsBody>> {
    // Team is required before selecting a project, so return one error at a time
    if (!body.team) {
      return { hasErrors: true, errors: { team: { text: 'Choose a team' } } }
    }

    if (!body.project) {
      return { hasErrors: true, errors: { project: { text: 'Choose a project' } } }
    }

    return { hasErrors: false, data: { team: body.team, project: body.project } }
  }

  static updateFormData<T extends ProjectQuestionsForm>(
    form: T,
    query: ProjectQuestionsBody,
    { teamItems, projectItems }: ProjectsAndTeamsViewData,
  ): T {
    const selectedTeam = teamItems.find(team => team.value === query.team)
    // strictNullChecks-todo -- From initial strictNullChecks audit
    const selectedProject = projectItems.find(project => project.value === query.project)

    if (!selectedTeam) {
      throw new Error(`Selected team with code ${query.team} was not found.`)
    }

    if (!selectedProject) {
      throw new Error(`Selected project with code ${query.project} was not found.`)
    }

    return {
      ...form,
      projectTeam: { code: selectedTeam.value, name: selectedTeam.text },
      project: { code: selectedProject.value, name: selectedProject.text },
    }
  }
}
