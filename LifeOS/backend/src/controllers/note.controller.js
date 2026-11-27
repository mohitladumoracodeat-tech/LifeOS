import { NoteService } from '../services/note.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getNotes = asyncHandler(async (req, res) => {
  const notes = await NoteService.getUserNotes(req.user.uid, req.query)
  res.status(200).json({ status: 'success', results: notes.length, data: { notes } })
})

export const getNoteById = asyncHandler(async (req, res) => {
  const note = await NoteService.getUserNoteById(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', data: { note } })
})

export const createNote = asyncHandler(async (req, res) => {
  const note = await NoteService.createNote(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { note } })
})

export const updateNote = asyncHandler(async (req, res) => {
  const note = await NoteService.updateNote(req.user.uid, req.params.id, req.body)
  res.status(200).json({ status: 'success', data: { note } })
})

export const deleteNote = asyncHandler(async (req, res) => {
  await NoteService.deleteNote(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', message: 'Note successfully removed.' })
})

export const batchMigrateNotes = asyncHandler(async (req, res) => {
  const result = await NoteService.batchMigrate(req.user.uid, req.body.notes || [])
  res.status(200).json({ status: 'success', data: result })
})
