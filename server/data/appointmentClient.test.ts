import nock from 'nock'
import { AuthenticationClient } from '@ministryofjustice/hmpps-rest-client'
import config from '../config'
import AppointmentClient from './appointmentClient'
import paths from '../paths/api'
import appointmentFactory from '../testutils/factories/appointmentFactory'
import updateAppointmentOutcomeFactory from '../testutils/factories/updateAppointmentOutcomeFactory'
import pagedModelAppointmentSummaryFactory from '../testutils/factories/pagedModelAppointmentSummaryFactory'
import pagedModelAppointmentTaskSummaryFactory from '../testutils/factories/pagedModelAppointmentTaskSummaryFactory'
import updateAppointmentOutcomeResultFactory from '../testutils/factories/updateAppointmentOutcomeResultFactory'
import appointmentDocumentFactory from '../testutils/factories/appointmentDocumentFactory'
import createAppointmentFactory from '../testutils/factories/createAppointmentFactory'
import createdAppointmentFactory from '../testutils/factories/createdAppointmentFactory'

describe('appointmentClient', () => {
  let appointmentClient: AppointmentClient
  let mockAuthenticationClient: jest.Mocked<AuthenticationClient>

  beforeEach(() => {
    mockAuthenticationClient = {
      getToken: jest.fn(username => {
        return `test-system-token-for-${username}`
      }),
    } as unknown as jest.Mocked<AuthenticationClient>

    appointmentClient = new AppointmentClient(mockAuthenticationClient)
  })

  describe('getAppointments', () => {
    it('should make a GET request to the appointments path using system token and return the response body', async () => {
      const appointments = pagedModelAppointmentSummaryFactory.build()
      nock(config.apis.communityPaybackApi.url)
        .get(`${paths.appointments.filter.pattern}?projectCodes=123`)
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(200, appointments)

      const response = await appointmentClient.getAppointments('some-user-name', { projectCodes: ['123'] })

      expect(response).toEqual(appointments)
    })

    it('should encode special characters in project codes', async () => {
      const appointments = pagedModelAppointmentSummaryFactory.build()
      nock(config.apis.communityPaybackApi.url)
        .get(`${paths.appointments.filter.pattern}?projectCodes=N56IP%2B4BB`)
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(200, appointments)

      const response = await appointmentClient.getAppointments('some-user-name', {
        projectCodes: ['N56IP+4BB'],
      })

      expect(response).toEqual(appointments)
    })
  })

  describe('find', () => {
    it('should make a GET request to the appointments path using system token and return the response body', async () => {
      const appointment = appointmentFactory.build()

      nock(config.apis.communityPaybackApi.url)
        .get(paths.appointments.singleAppointment({ projectCode: appointment.projectCode, appointmentId: '1001' }))
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(200, appointment)

      const response = await appointmentClient.find('some-user-name', appointment.projectCode, '1001')

      expect(response).toEqual(appointment)
    })
  })

  describe('getDocuments', () => {
    it('should make a GET request to the appointment documents path using system token and return the response body', async () => {
      const documents = { documents: appointmentDocumentFactory.buildList(1) }

      nock(config.apis.communityPaybackApi.url)
        .get(paths.appointments.documents({ deliusAppointmentId: '1001' }))
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(200, documents)

      const response = await appointmentClient.getDocuments('some-user-name', '1001')

      expect(response).toEqual(documents)
    })
  })

  describe('save', () => {
    it('should make a POST request to the appointment outcomes path using system token', async () => {
      const appointmentData = updateAppointmentOutcomeFactory.build({ deliusId: 1001 })
      const appointment = appointmentFactory.build()

      nock(config.apis.communityPaybackApi.url)
        .put(paths.appointments.outcome({ appointmentId: '1001', projectCode: appointment.projectCode }))
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(200)

      const response = await appointmentClient.save('some-user-name', appointment.projectCode, appointmentData)

      expect(response).toBeTruthy()
    })

    it('should return the warnings the API sent with a successful update', async () => {
      const appointmentData = updateAppointmentOutcomeFactory.build({ deliusId: 1001 })
      const appointment = appointmentFactory.build()
      const warnings = [{ field: '', code: 'AUTOMATED_TRAVEL_TIME_FAILED', data: {} }]

      nock(config.apis.communityPaybackApi.url)
        .put(paths.appointments.outcome({ appointmentId: '1001', projectCode: appointment.projectCode }))
        .reply(200, { success: true, warnings })

      const response = await appointmentClient.save('some-user-name', appointment.projectCode, appointmentData)

      expect(response.warnings).toEqual(warnings)
    })

    it('should send confirmWarnings when warnings have been confirmed', async () => {
      const appointmentData = updateAppointmentOutcomeFactory.build({ deliusId: 1001 })
      const appointment = appointmentFactory.build()

      nock(config.apis.communityPaybackApi.url)
        .put(paths.appointments.outcome({ appointmentId: '1001', projectCode: appointment.projectCode }))
        .query({ confirmWarnings: 'true' })
        .reply(200)

      const response = await appointmentClient.save('some-user-name', appointment.projectCode, appointmentData, true)

      expect(response).toBeTruthy()
    })
  })

  describe('bulkUpdate', () => {
    it('should make a PUT request to the bulk appointment update path using system token', async () => {
      const projectCode = 'PROJECT-123'
      const updates = [
        {
          deliusId: 1001,
          deliusVersionToUpdate: '1',
          date: '2026-06-09',
          startTime: '09:00',
          endTime: '10:00',
          supervisorOfficerCode: 'SUP-123',
        },
      ]

      const results = updateAppointmentOutcomeResultFactory.buildList(1)

      nock(config.apis.communityPaybackApi.url)
        .put(paths.appointments.bulkUpdate({ projectCode }), { updates })
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(200, { results })

      const response = await appointmentClient.bulkUpdate('some-user-name', projectCode, { updates })

      expect(response).toEqual({ results })
    })
  })

  describe('create', () => {
    it('should make a POST request to the appointment create path using system token', async () => {
      const data = createAppointmentFactory.build()
      const createdAppointment = createdAppointmentFactory.build()

      nock(config.apis.communityPaybackApi.url)
        .post(paths.appointments.create({}), data)
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(201, createdAppointment)

      const response = await appointmentClient.create('some-user-name', data)

      expect(response).toEqual(createdAppointment)
    })

    it('should return the created appointment from the content of a validated response', async () => {
      const data = createAppointmentFactory.build()
      const createdAppointment = createdAppointmentFactory.build()

      nock(config.apis.communityPaybackApi.url)
        .post(paths.appointments.create({}), data)
        .reply(201, { status: 201, success: true, content: createdAppointment, errors: [], warnings: [] })

      const response = await appointmentClient.create('some-user-name', data)

      expect(response).toEqual(createdAppointment)
    })

    it('should send confirmWarnings when warnings have been confirmed', async () => {
      const data = createAppointmentFactory.build()
      const createdAppointment = createdAppointmentFactory.build()

      nock(config.apis.communityPaybackApi.url)
        .post(paths.appointments.create({}), data)
        .query({ confirmWarnings: 'true' })
        .reply(201, createdAppointment)

      const response = await appointmentClient.create('some-user-name', data, true)

      expect(response).toEqual(createdAppointment)
    })
  })

  describe('getAppointmentTasks', () => {
    it('should make a GET request to the appointment tasks path using system token and return the response body', async () => {
      const appointments = pagedModelAppointmentTaskSummaryFactory.build()
      nock(config.apis.communityPaybackApi.url)
        .get(paths.appointments.tasks.filter.pattern)
        .query({ providerCode: '123' })
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(200, appointments)

      const response = await appointmentClient.getAppointmentTasks({ username: 'some-user-name', providerCode: '123' })

      expect(response).toEqual(appointments)
    })
  })

  describe('completeAppointmentTask', () => {
    it('should make a PUT request to the appointment task completion path using system token and succeed with no response body', async () => {
      nock(config.apis.communityPaybackApi.url)
        .put(paths.appointments.tasks.complete({ taskId: '123' }))
        .matchHeader('authorization', 'Bearer test-system-token-for-some-user-name')
        .reply(204)

      const response = await appointmentClient.completeAppointmentTask('some-user-name', '123')

      expect(response).toBeTruthy()
    })
  })
})
