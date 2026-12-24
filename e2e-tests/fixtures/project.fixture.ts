import { test as base, Page } from '@playwright/test'
import { createUpwProject } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/upw/create-upw-project'
import DateTimeUtils from '../utils/DateTimeUtils'
import { PlacementType, Team } from './testOptions'
import Project from '../delius/project'
import getProjectType from '../delius/projectType'

interface ProjectFixtureSetup {
  page: Page
  team: Team
  placementType: PlacementType
  isLoggedInToDelius: boolean
}

interface ProjectCache {
  group?: Project
  individual?: Project
  ete?: Project
  induction?: Project
  otherEte?: Project
}

/*
 * Create a cache for storing the retrieved project from Delius
 */
const projectCache: ProjectCache = {}

export default async ({ page, team, placementType }: ProjectFixtureSetup): Promise<Project> => {
  const projectFixture = await base.step(`Creating UPW ${placementType} placement project`, async () => {
    // recordOtherEteAppointment uses yesterday's date, so the project must be available then
    const startDate = placementType === 'otherEte' ? DateTimeUtils.plusDays(new Date(), -1) : new Date()
    // allow incomplete appointments to be rescheduled a week later
    const endDate = DateTimeUtils.plusDays(startDate, 8)
    if (placementType === 'ete') {
      return {
        name: 'ETE Automated Test Bucket',
        code: 'N56ETEAUT',
        // Copied from the values configured in Delius
        availability: { startTime: '00:00', endTime: '23:59' },
      }
    }
    const existingProject = projectCache[placementType]
    if (existingProject) {
      /*
       * If a project has been created for this run of tests
       * return the test from memory
       *
       * This works by declaring a variable in the outer scope
       * As module variables are cached per process in node
       * our playwright tests will have access to the same value
       * saved from the previous test
       */

      return base.step(`Using project from cache: ${existingProject.name}`, async () => {
        return existingProject
      })
    }
    const project = await base.step(`Creating fresh project`, async () => {
      return createUpwProject(page, {
        providerName: team.provider,
        teamName: team.name,
        endDate,
        projectAvailability: {
          day: new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'Europe/London' }).format(startDate),
          startDate,
          endDate,
        },
        ...getProjectType(placementType),
      })
    })

    return base.step(`Caching project: ${project.projectName}`, async () => {
      const { startTime, endTime } = project.projectAvailability
      if (!startTime || !endTime) {
        throw new Error(`Project ${project.projectCode} was created without an availability start and end time`)
      }
      const cachedProject: Project = {
        name: project.projectName,
        code: project.projectCode,
        availability: { startTime, endTime },
      }
      projectCache[placementType] = cachedProject
      return cachedProject
    })
  })

  return projectFixture
}
