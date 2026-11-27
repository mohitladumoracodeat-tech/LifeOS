import { JournalService } from '../services/journal.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getJournalEntries = asyncHandler(async (req, res) => {
  const entries = await JournalService.getUserJournalEntries(req.user.uid, req.query)
  res.status(200).json({ status: 'success', results: entries.length, data: { entries } })
})

export const getJournalById = asyncHandler(async (req, res) => {
  const entry = await JournalService.getUserJournalById(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', data: { entry } })
})

export const createJournalEntry = asyncHandler(async (req, res) => {
  const entry = await JournalService.createJournalEntry(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { entry } })
})

export const updateJournalEntry = asyncHandler(async (req, res) => {
  const entry = await JournalService.updateJournalEntry(req.user.uid, req.params.id, req.body)
  res.status(200).json({ status: 'success', data: { entry } })
})

export const deleteJournalEntry = asyncHandler(async (req, res) => {
  await JournalService.deleteJournalEntry(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', message: 'Journal entry removed.' })
})

export const batchMigrateJournal = asyncHandler(async (req, res) => {
  const result = await JournalService.batchMigrate(req.user.uid, req.body.entries || [])
  res.status(200).json({ status: 'success', data: result })
})
