import { RequestHandler, Router } from 'express'
import paths from '../paths'
import type { Controllers } from '../controllers'
import { Page } from '../services/auditService'
import actions from './actions'
import { APPOINTMENT_FORM_PAGES_AUDIT_MAP, AppointmentFormPage } from '../pages/appointments/pathMap'
import { OTHER_ETE_FORM_PAGES_AUDIT_MAP, OtherEteFormPage } from '../pages/appointments/otherEte/pathMap'
import featureFlagMiddleware from './featureFlagMiddleware'
import { AuditEventSpec } from '../middleware/auditMiddleware'
import limitedOffenderMiddleware from './limitedOffenderMiddleware'
import { Services } from '../services'

const singleAppointmentFormPages: Array<AppointmentFormPage> = [
  'choose-supervisor',
  'choose-project',
  'attendance-outcome',
  'log-hours',
  'log-compliance',
  'confirm-details',
  'date',
  'region',
]

const otherEteFormPages: Array<OtherEteFormPage> = ['region', 'project', 'outcome', 'compliance', 'confirm']

export default function appointmentRoutes(controllers: Controllers, router: Router, services: Services): Router {
  const {
    appointments: {
      updateControllers,
      adjustTravelTimeController,
      appointmentDetailsController,
      uploadFileController,
      deleteFileController,
      downloadFileController,
      otherEteControllers,
    } = {},
  } = controllers

  const limitedOffenderMiddlewareHandler = limitedOffenderMiddleware({
    offenderService: services.offenderService,
    backPath: paths.people.find({}),
    appointmentService: services.appointmentService,
    appointmentFormService: services.appointmentFormService,
  })

  const wrapHandlers = (handler: RequestHandler | RequestHandler[]) => {
    let handlers = []
    if (Array.isArray(handler)) {
      handlers = [limitedOffenderMiddlewareHandler, ...handler]
    } else {
      handlers = [limitedOffenderMiddlewareHandler, handler]
    }
    return handlers
  }

  const { get, post } = {
    get: (path: string | string[], handler: RequestHandler | RequestHandler[], auditEventSpec?: AuditEventSpec) => {
      actions(router).get(path, wrapHandlers(handler), auditEventSpec)
    },
    post: (path: string | string[], handler: RequestHandler | RequestHandler[], auditEventSpec?: AuditEventSpec) => {
      actions(router).post(path, wrapHandlers(handler), auditEventSpec)
    },
  }

  // strictNullChecks-todo -- From initial strictNullChecks audit
  get(paths.appointments.travelTime.index.pattern, adjustTravelTimeController.index(), {
    auditEvent: Page.SEARCH_TRAVEL_TIME_TASKS,
  })
  // strictNullChecks-todo -- From initial strictNullChecks audit
  get(paths.appointments.travelTime.filter.pattern, adjustTravelTimeController.filter())
  // strictNullChecks-todo -- From initial strictNullChecks audit
  get(paths.appointments.travelTime.update.pattern, adjustTravelTimeController.update(), {
    auditEvent: Page.VIEW_APPOINTMENT_DETAILS_TRAVEL_TIME,
  })
  // strictNullChecks-todo -- From initial strictNullChecks audit
  post(paths.appointments.travelTime.update.pattern, adjustTravelTimeController.submitUpdate(), {
    auditEvent: Page.CREATE_ADJUSTMENT,
  })
  // strictNullChecks-todo -- From initial strictNullChecks audit
  post(paths.appointments.travelTime.complete.pattern, adjustTravelTimeController.completeTask(), {
    auditEvent: Page.EDIT_TRAVEL_TIME_TASK_NOT_ELIGIBLE,
  })
  get(
    paths.appointments.travelTime.delete.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('travelTimeNewEnabled'), adjustTravelTimeController.delete()],
    {
      auditEvent: Page.VIEW_DELETE_ADJUSTMENT_PAGE,
    },
  )
  post(
    paths.appointments.travelTime.delete.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('travelTimeNewEnabled'), adjustTravelTimeController.submitDelete()],
    {
      auditEvent: Page.DELETE_ADJUSTMENT,
    },
  )

  // strictNullChecks-todo -- From initial strictNullChecks audit
  get(paths.appointments.details.pattern, appointmentDetailsController.show(), {
    auditEvent: Page.VIEW_APPOINTMENT,
  })

  // strictNullChecks-todo -- From initial strictNullChecks audit
  post(paths.appointments.details.pattern, appointmentDetailsController.submitUpdate(), {
    auditEvent: Page.EDIT_APPOINTMENT_DETAILS_PAGE,
  })

  get(
    paths.appointments.uploadFile.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('documentUploadEnabled'), uploadFileController.show()],
    { auditEvent: Page.VIEW_UPLOAD_FILE_PAGE },
  )

  post(
    paths.appointments.uploadFile.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('documentUploadEnabled'), uploadFileController.submit()],
    { auditEvent: Page.UPLOAD_FILE },
  )

  get(
    paths.appointments.deleteFile.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('documentUploadEnabled'), deleteFileController.show()],
    { auditEvent: Page.VIEW_DELETE_FILE_PAGE },
  )

  post(
    paths.appointments.deleteFile.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('documentUploadEnabled'), deleteFileController.submit()],
    { auditEvent: Page.DELETE_FILE },
  )

  get(
    paths.appointments.downloadFile.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('documentUploadEnabled'), downloadFileController.download()],
    { auditEvent: Page.DOWNLOAD_FILE },
  )

  get(
    paths.appointments.travelTime.create.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('travelTimeNewEnabled'), adjustTravelTimeController.update()],
    {
      auditEvent: Page.VIEW_CREATE_TRAVEL_TIME_PAGE,
    },
  )

  post(
    paths.appointments.travelTime.create.pattern,
    // strictNullChecks-todo -- From initial strictNullChecks audit
    [featureFlagMiddleware('travelTimeNewEnabled'), adjustTravelTimeController.submitUpdate()],
    {
      auditEvent: Page.EDIT_CREATE_TRAVEL_TIME_PAGE,
    },
  )

  // Registered ahead of singleAppointmentFormPages so its 3-segment path isn't swallowed by the fully-dynamic update route below
  otherEteFormPages.forEach((page: OtherEteFormPage) => {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    const controller = otherEteControllers[page]
    const route = paths.appointments.otherEte.pattern.replace(':page', page)

    get(route, [featureFlagMiddleware('otherEteEnabled'), controller.show()], {
      auditEvent: OTHER_ETE_FORM_PAGES_AUDIT_MAP[page].show,
    })

    post(route, [featureFlagMiddleware('otherEteEnabled'), controller.submitUpdate()], {
      auditEvent: OTHER_ETE_FORM_PAGES_AUDIT_MAP[page].submit,
    })
  })

  singleAppointmentFormPages.forEach((page: AppointmentFormPage) => {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    const controller = updateControllers[page]

    const createRoute = paths.appointments.create.pattern.replace(':page', page)

    get(createRoute, [featureFlagMiddleware('createAppointmentEnabled'), controller.create()], {
      auditEvent: APPOINTMENT_FORM_PAGES_AUDIT_MAP[page].create,
    })
    post(createRoute, [featureFlagMiddleware('createAppointmentEnabled'), controller.submitCreate()], {
      auditEvent: APPOINTMENT_FORM_PAGES_AUDIT_MAP[page].submitCreate,
    })

    const updateRoute = paths.appointments.update.pattern.replace(':page', page)

    get(updateRoute, controller.show(), {
      auditEvent: APPOINTMENT_FORM_PAGES_AUDIT_MAP[page].show,
    })

    post(updateRoute, controller.submitUpdate(), {
      auditEvent: APPOINTMENT_FORM_PAGES_AUDIT_MAP[page].submit,
    })
  })

  return router
}
