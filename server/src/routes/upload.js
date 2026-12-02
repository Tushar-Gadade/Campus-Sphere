const router = require('express').Router()
const { signUpload } = require('../controllers/uploadController')
const { verifyToken } = require('../middleware/auth')

router.post('/sign', verifyToken, signUpload)

module.exports = router
