import { createMock } from '@golevelup/ts-jest'
import type { AuthenticationClient } from '@ministryofjustice/hmpps-auth-clients'
import { GetAppointmentTasksRequest } from '../@types/user-defined'
import AppointmentClient, { GetAppointmentsRequest } from '../data/appointmentClient'
import appointmentFactory from '../testutils/factories/appointmentFactory'
import pagedModelAppointmentSummaryFactory from '../testutils/factories/pagedModelAppointmentSummaryFactory'
import pagedModelAppointmentTaskSummaryFactory from '../testutils/factories/pagedModelAppointmentTaskSummaryFactory'
import updateAppointmentOutcomeFactory from '../testutils/factories/updateAppointmentOutcomeFactory'
import updateAppointmentOutcomeResultFactory from '../testutils/factories/updateAppointmentOutcomeResultFactory'
import createAppointmentFactory from '../testutils/factories/createAppointmentFactory'
import DateTimeFormats from '../utils/dateTimeUtils'
import AppointmentService from './appointmentService'
import createdAppointmentFactory from '../testutils/factories/createdAppointmentFactory'
import appointmentDocumentFactory from '../testutils/factories/appointmentDocumentFactory'

jest.mock('../data/appointmentClient')

describe('AppointmentService', () => {
  const appointmentClient = new AppointmentClient(createMock<AuthenticationClient>()) as jest.Mocked<AppointmentClient>
  let appointmentService: AppointmentService

  beforeEach(() => {
    jest.resetAllMocks()
    appointmentService = new AppointmentService(appointmentClient)
  })

  it('should call getAppointment on the api client and return its result', async () => {
    const appointment = appointmentFactory.build()

    appointmentClient.find.mockResolvedValue(appointment)

    const result = await appointmentService.getAppointment({
      projectCode: appointment.projectCode,
      appointmentId: '1001',
      username: 'some-username',
    })

    expect(appointmentClient.find).toHaveBeenCalledTimes(1)
    expect(result).toEqual(appointment)
  })

  it('should call getDocuments on the api client and return the documents', async () => {
    const documents = appointmentDocumentFactory.buildList(2)

    appointmentClient.getDocuments.mockResolvedValue({ documents })

    const result = await appointmentService.getDocuments('1001', 'some-username')

    expect(appointmentClient.getDocuments).toHaveBeenCalledWith('some-username', '1001')
    expect(result).toEqual(documents)
  })

  it('should call saveAppointment on the api client', async () => {
    const appointmentData = updateAppointmentOutcomeFactory.build()

    await appointmentService.saveAppointment('1', appointmentData, 'some-username', true)

    expect(appointmentClient.save).toHaveBeenCalledWith('some-username', '1', appointmentData, true)
  })

  it('should call saveAppointments on the api client', async () => {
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
    appointmentClient.bulkUpdate.mockResolvedValue({ results })

    const result = await appointmentService.saveAppointments('1', { updates }, 'some-username')

    expect(appointmentClient.bulkUpdate).toHaveBeenCalledWith('some-username', '1', { updates })
    expect(result).toEqual({ results })
  })

  it('should call createAppointment on the api client', async () => {
    const appointmentData = createAppointmentFactory.build()
    const createdAppointment = createdAppointmentFactory.build()
    appointmentClient.create.mockResolvedValue(createdAppointment)

    const result = await appointmentService.createAppointment(appointmentData, 'some-username', true)

    expect(appointmentClient.create).toHaveBeenCalledWith('some-username', appointmentData, true)
    expect(result).toEqual(createdAppointment)
  })

  describe('getProjectAppointments', () => {
    it('should search with the given project code, NO_OUTCOME and toDate of today and fromDate as 45 days ago', async () => {
      const projectCode = '123'
      const username = 'some-username'

      const today = '2025-02-01'
      const fromDate = '2024-12-18'

      jest.spyOn(DateTimeFormats, 'getTodaysDatePlusDays').mockReturnValue({
        year: '2024',
        month: '12',
        day: '18',
        formattedDate: fromDate,
      })

      const appointments = pagedModelAppointmentSummaryFactory.build()
      appointmentClient.getAppointments.mockResolvedValue(appointments)

      const result = await appointmentService.getProjectAppointments({
        projectCode,
        username,
        query: { outcomeCodes: ['NO_OUTCOME'], toDate: today },
      })
      expect(DateTimeFormats.getTodaysDatePlusDays).toHaveBeenCalledWith(-45)
      expect(appointmentClient.getAppointments).toHaveBeenCalledWith(username, {
        projectCodes: [projectCode],
        outcomeCodes: ['NO_OUTCOME'],
        toDate: today,
        fromDate,
      })

      expect(result).toEqual({ ...appointments, page: { ...appointments.page, number: appointments.page.number + 1 } })
    })
  })

  describe('getAppointments', () => {
    it('should search with the given parameters and return result', async () => {
      const request: GetAppointmentsRequest = {
        crn: '1234',
        toDate: '2026-01-12',
        projectTypeGroup: 'ETE',
      }
      const username = 'some-username'

      const appointments = pagedModelAppointmentSummaryFactory.build()
      appointmentClient.getAppointments.mockResolvedValue(appointments)

      const result = await appointmentService.getAppointments(username, request)
      expect(appointmentClient.getAppointments).toHaveBeenCalledWith(username, request)

      expect(result).toEqual({
        ...appointments,
        page: {
          ...appointments.page,
          number: 1,
        },
      })
    })
  })

  describe('getAppointmentTasks', () => {
    it('should search with the given parameters and return result', async () => {
      const username = 'some-username'
      const request: GetAppointmentTasksRequest = {
        username,
        providerCode: 'N123',
        sort: ['appointment.crn,asc'],
        page: 0,
        size: 10,
      }

      const appointments = pagedModelAppointmentTaskSummaryFactory.build()
      appointmentClient.getAppointmentTasks.mockResolvedValue(appointments)

      const result = await appointmentService.getAppointmentTasks(request)
      expect(appointmentClient.getAppointmentTasks).toHaveBeenCalledWith({
        username,
        providerCode: 'N123',
        sort: ['appointment.crn,asc'],
        page: 0,
        size: 10,
      })

      expect(result).toEqual({
        ...appointments,
        page: { ...appointments.page, number: appointments.page.number + 1 },
      })
    })
  })

  describe('completeAppointmentTask', () => {
    it('should call the client with given username and taskId', async () => {
      const username = 'some-username'
      const taskId = '123'

      await appointmentService.completeAppointmentTask(username, taskId)
      expect(appointmentClient.completeAppointmentTask).toHaveBeenCalledWith(username, taskId)
    })
  })
})
