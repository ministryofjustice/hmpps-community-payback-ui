import { ProjectOutcomeSummaryDto, ProviderTeamSummaryDto } from '../../../server/@types/shared'
import ErrorSummaryComponent from './errorSummaryComponent'
import SelectInput from './selectComponent'

export default class ProjectQuestionsComponent extends ErrorSummaryComponent {
  readonly teamInput = new SelectInput('team')

  readonly projectInput = new SelectInput('project')

  clearTeam() {
    this.teamInput.select('Choose team')
  }

  clearProject() {
    this.projectInput.select('Choose project')
  }

  selectTeam(team: ProviderTeamSummaryDto) {
    this.teamInput.select(team.code)
  }

  selectProject(project: ProjectOutcomeSummaryDto) {
    this.projectInput.select(project.projectCode)
  }

  clickTeamSelect() {
    cy.get('button').contains('Select team').click()
  }

  shouldShowTeamError() {
    this.shouldShowErrorSummary('team', 'Choose a team')
  }

  shouldShowProjectError() {
    this.shouldShowErrorSummary('project', 'Choose a project')
  }
}
