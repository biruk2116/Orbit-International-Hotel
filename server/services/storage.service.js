const env = require('../config/env');

let cloudinary = null;
if (env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret) {
  cloudinary = require('cloudinary').v2;
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

/**
 * Resolves uploaded multer file(s) to cloud URL (Cloudinary if configured)
 * or local static /uploads/<folder>/<filename> URL.
 */
const resolveUploadedImage = async (file, folder = 'general') => {
  if (!file) return null;

  if (cloudinary) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: `orbit-hotel/${folder}`,
        resource_type: 'image',
      });
      return result.secure_url;
    } catch (err) {
      console.error('[Cloudinary upload fallback to local]', err.message);
    }
  }

  return `/uploads/${folder}/${file.filename}`;
};

const resolveMultipleImages = async (files = [], folder = 'rooms') => {
  const urls = [];
  for (const file of files) {
    const url = await resolveUploadedImage(file, folder);
    if (url) urls.push(url);
  }
  return urls;
};

module.exports = { resolveUploadedImage, resolveMultipleImages };
