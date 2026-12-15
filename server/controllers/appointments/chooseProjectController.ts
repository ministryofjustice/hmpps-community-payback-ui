import AppointmentService from '../../services/appointmentService'
import AppointmentFormService from '../../services/forms/appointmentFormService'
import ProjectService from '../../services/projectService'
import ProviderService from '../../services/providerService'
import SessionService from '../../services/sessionService'
import OffenderService from '../../services/offenderService'
import ChooseProjectPage from '../../pages/appointments/chooseProjectPage'
import getProjectsAndTeams, { ProjectsAndTeamsViewData } from '../shared/getProjectsAndTeams'
import BaseAppointmentController, {
  AppointmentStepViewDataParams,
  ContextDataParams,
} from './baseAppointmentController'

export default class ChooseProjectController extends BaseAppointmentController<ChooseProjectPage> {
  constructor(
    appointmentService: AppointmentService,
    appointmentFormService: AppointmentFormService,
    private readonly providerService: ProviderService,
    private readonly projectService: ProjectService,
    sessionService: SessionService,
    offenderService: OffenderService,
  ) {
    super(new ChooseProjectPage(), appointmentService, appointmentFormService, sessionService, offenderService)
  }

  protected getStepViewData({ contextData }: AppointmentStepViewDataParams): Promise<ProjectsAndTeamsViewData> {
    return Promise.resolve(contextData as ProjectsAndTeamsViewData)
  }

  protected getTemplatePath(): string {
    return 'appointments/update/chooseProject'
  }

  protected async getContextData({ req, res, form }: ContextDataParams): Promise<ProjectsAndTeamsViewData> {
    const teamCode = req.method === 'GET' ? (req.query.team ?? form.projectTeam?.code) : req.body.team
    const projectCode = (req.body?.project ?? form.project?.code)?.toString()

    return getProjectsAndTeams({
      projectService: this.projectService,
      providerService: this.providerService,
      projectTypeGroup: form.projectTypeGroup,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      providerCode: form.provider.code,
      teamCode,
      projectCode,
      response: res,
      project: form.project ? { projectName: form.project.name, projectCode: form.project.code } : undefined,
    })
  }
}
