import { UserService } from '../services/user.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getMe = asyncHandler(async (req, res) => {
  const profile = await UserService.getOrCreateUserProfile(req.user)
  res.status(200).json({
    success: true,
    data: {
      user: {
        uid: req.user.uid,
        email: req.user.email,
        ...profile,
      },
    },
  })
})

export const updateMe = asyncHandler(async (req, res) => {
  const updatedProfile = await UserService.updateUserProfile(req.user.uid, req.body)
  res.status(200).json({
    success: true,
    data: {
      user: updatedProfile,
    },
  })
})

export default { getMe, updateMe }
