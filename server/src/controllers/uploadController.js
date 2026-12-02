const crypto = require('crypto')
const { createError } = require('../middleware/errorHandler')

/**
 * Generate a signed Cloudinary upload payload so the browser can upload
 * images directly without exposing CLOUDINARY_API_SECRET.
 */
function signUpload(req, res, next) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const apiSecret = process.env.CLOUDINARY_API_SECRET

    if (!cloudName || !apiKey || !apiSecret) {
      return next(
        createError(
          503,
          'SERVICE_UNAVAILABLE',
          'Image upload service (Cloudinary) is not configured on the server.'
        )
      )
    }

    const timestamp = Math.round(Date.now() / 1000)
    const folder = 'campussphere'
    // Parameters must be sorted alphabetically for Cloudinary signature verification
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}`
    const signature = crypto
      .createHash('sha1')
      .update(`${paramsToSign}${apiSecret}`)
      .digest('hex')

    return res.json({
      success: true,
      data: {
        signature,
        timestamp,
        folder,
        cloudName,
        apiKey,
      },
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = { signUpload }
