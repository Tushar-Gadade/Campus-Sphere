const prisma = require('../lib/prisma')

async function getCategories(req, res, next) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    })
    return res.json({ success: true, data: categories })
  } catch (err) {
    return next(err)
  }
}

module.exports = { getCategories }
