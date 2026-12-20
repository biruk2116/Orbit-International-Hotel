const multer = require('multer');
const path = require('path');
const fs = require('fs');
const AppError = require('../utils/AppError');

const ensureUploadDir = (folder) => {
  const dir = path.join(__dirname, '..', 'uploads', folder);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};

const createDiskStorage = (folder = 'general') =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, ensureUploadDir(folder));
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      const safeName = `${folder}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
      cb(null, safeName);
    },
  });

const imageFileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.mimetype)) {
    return cb(new AppError('Only JPG, PNG, and WEBP images are allowed.', 400), false);
  }
  cb(null, true);
};

const uploadRoomImages = multer({
  storage: createDiskStorage('rooms'),
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadMenuImage = multer({
  storage: createDiskStorage('menu'),
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadAvatar = multer({
  storage: createDiskStorage('avatars'),
  fileFilter: imageFileFilter,
  limits: { fileSize: 3 * 1024 * 1024 },
});

module.exports = { uploadRoomImages, uploadMenuImage, uploadAvatar };
