const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')
const { formatUser } = require('./authController')

async function getUserProfile(req, res, next) {
  try {
    const { id } = req.params

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        _count: {
          select: {
            listings: { where: { status: 'ACTIVE' } },
            services: { where: { removed: false, paused: false } },
          },
        },
      },
    })

    if (!user) {
      return next(createError(404, 'NOT_FOUND', 'User not found.'))
    }

    return res.json({
      success: true,
      data: {
        ...formatUser(user),
        stats: {
          activeListings: user._count.listings,
          activeServices: user._count.services,
        },
      },
    })
  } catch (err) {
    return next(err)
  }
}

async function updateUserProfile(req, res, next) {
  try {
    const { id } = req.params

    if (req.user.id !== id) {
      return next(createError(403, 'FORBIDDEN', 'You can only update your own profile.'))
    }

    const { name, department, year, bio, skills, avatarUrl } = req.body

    const existing = await prisma.user.findUnique({
      where: { id },
      include: { profile: true },
    })

    if (!existing) {
      return next(createError(404, 'NOT_FOUND', 'User not found.'))
    }

    const profileData = {}
    if (name !== undefined) profileData.name = name.trim()
    if (department !== undefined) profileData.department = department ? department.trim() : null
    if (year !== undefined) profileData.year = year === null || year === '' ? null : Number(year)
    if (bio !== undefined) profileData.bio = bio ? bio.trim() : null
    if (skills !== undefined) profileData.skills = skills.map((s) => s.trim()).filter(Boolean)
    if (avatarUrl !== undefined) profileData.avatarUrl = avatarUrl || null

    const updated = await prisma.user.update({
      where: { id },
      data: {
        profile: existing.profile
          ? { update: profileData }
          : { create: { name: profileData.name || 'Student', ...profileData } },
      },
      include: { profile: true },
    })

    return res.json({
      success: true,
      data: formatUser(updated),
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = { getUserProfile, updateUserProfile }
