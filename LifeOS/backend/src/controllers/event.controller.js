import { EventService } from '../services/event.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getEvents = asyncHandler(async (req, res) => {
  const events = await EventService.getUserEvents(req.user.uid, req.query)
  res.status(200).json({ status: 'success', results: events.length, data: { events } })
})

export const getEventById = asyncHandler(async (req, res) => {
  const event = await EventService.getUserEventById(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', data: { event } })
})

export const createEvent = asyncHandler(async (req, res) => {
  const event = await EventService.createEvent(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { event } })
})

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await EventService.updateEvent(req.user.uid, req.params.id, req.body)
  res.status(200).json({ status: 'success', data: { event } })
})

export const deleteEvent = asyncHandler(async (req, res) => {
  await EventService.deleteEvent(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', message: 'Event successfully removed.' })
})

export const batchMigrateEvents = asyncHandler(async (req, res) => {
  const result = await EventService.batchMigrate(req.user.uid, req.body.events || [])
  res.status(200).json({ status: 'success', data: result })
})
