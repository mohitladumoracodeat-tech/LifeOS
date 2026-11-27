import { ReminderService } from '../services/reminder.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getReminders = asyncHandler(async (req, res) => {
  const reminders = await ReminderService.getUserReminders(req.user.uid)
  res.status(200).json({ status: 'success', results: reminders.length, data: { reminders } })
})

export const createReminder = asyncHandler(async (req, res) => {
  const reminder = await ReminderService.createReminder(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { reminder } })
})

export const toggleReminder = asyncHandler(async (req, res) => {
  const reminder = await ReminderService.toggleReminder(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', data: { reminder } })
})

export const deleteReminder = asyncHandler(async (req, res) => {
  await ReminderService.deleteReminder(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', message: 'Reminder deleted.' })
})
