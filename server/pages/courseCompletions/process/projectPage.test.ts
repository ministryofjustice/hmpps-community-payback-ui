import paths from '../../../paths'
import courseCompletionFactory from '../../../testutils/factories/courseCompletionFactory'
import ProjectPage from './projectPage'
import pathMap from './pathMap'
import { pathWithQuery } from '../../../utils/utils'
import * as ErrorUtils from '../../../utils/errorUtils'
import courseCompletionFormFactory from '../../../testutils/factories/courseCompletionFormFactory'
import ProjectQuestions from '../../../utils/components/projectQuestions'

describe('ProjectPage', () => {
  const pageName = 'project'
  const nextPath = pathMap[pageName].next
  const backPath = pathMap[pageName].back
  let page: ProjectPage
  beforeEach(() => {
    jest.resetAllMocks()
    page = new ProjectPage()
  })

  describe('nextPath', () => {
    it('returns the next page path', () => {
      const id = '1'
      const result = page.nextPath(id, undefined)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      expect(result).toBe(paths.courseCompletions.process({ page: nextPath, id }))
    })

    it('includes form parameter if provided', () => {
      const id = '1'
      const form = '23'
      const result = page.nextPath(id, form)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      expect(result).toBe(pathWithQuery(paths.courseCompletions.process({ page: nextPath, id }), { form }))
    })
  })

  describe('viewData', () => {
    it('returns view data for appointments', () => {
      const courseCompletion = courseCompletionFactory.build({ firstName: 'Mary', lastName: 'Smith' })
      const expectedPerson = 'Mary Smith'

      const result = page.viewData(courseCompletion)

      expect(result).toEqual({
        communityCampusPerson: { name: expectedPerson },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        backLink: pathWithQuery(paths.courseCompletions.process({ page: backPath, id: courseCompletion.id }), {
          backQuery: 'fromProject',
        }),
        updatePath: paths.courseCompletions.process({ page: pageName, id: courseCompletion.id }),
        courseName: courseCompletion.courseName,
        unableToCreditTimePath: pathWithQuery(paths.courseCompletions.unableToCreditTime({ id: courseCompletion.id }), {
          backPage: 'project',
        }),
      })
    })

    it('includes paths with form id if provided', () => {
      const courseCompletion = courseCompletionFactory.build({ firstName: 'Mary', lastName: 'Smith' })
      const form = '23'

      const result = page.viewData(courseCompletion, form)

      expect(result.backLink).toEqual(
        // strictNullChecks-todo -- From initial strictNullChecks audit
        pathWithQuery(paths.courseCompletions.process({ page: backPath, id: courseCompletion.id }), {
          form,
          backQuery: 'fromProject',
        }),
      )

      expect(result.updatePath).toEqual(
        pathWithQuery(paths.courseCompletions.process({ page: pageName, id: courseCompletion.id }), { form }),
      )
    })
  })

  describe('validationErrors', () => {
    const errorSummary = [
      { text: 'Error 1', href: '#1', attributes: {} },
      { text: 'Error 2', href: '#2', attributes: { 'some-attr': 'value' } },
    ]

    beforeEach(() => {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      jest.spyOn(ErrorUtils, 'generateErrorSummary').mockReturnValue(errorSummary)
    })

    it('returns errors if any errors', () => {
      const error = { team: { text: 'Choose a team' } }
      jest.spyOn(ProjectQuestions, 'validate').mockReturnValue({ hasErrors: true, errors: error })

      const result = page.validationErrors({})

      expect(result.hasErrors).toBe(true)
      expect(result.errorSummary).toEqual(errorSummary)
      expect(result.errors).toEqual(error)
    })

    it('returns no errors if no errors', () => {
      jest
        .spyOn(ProjectQuestions, 'validate')
        .mockReturnValue({ hasErrors: false, data: { team: 'TEAM-1', project: 'PROJECT-1' } })

      const result = page.validationErrors({})

      expect(result.hasErrors).toBe(false)
      expect(result.errors).toEqual({})
    })
  })

  describe('formData', () => {
    it('returns copy of form data with provided body', () => {
      const form = courseCompletionFormFactory.build()
      const project = '1'
      const team = '2'

      const result = page.getFormData(form, { team, project })
      expect(result).toEqual({ ...form, team, project })
    })
  })
})
