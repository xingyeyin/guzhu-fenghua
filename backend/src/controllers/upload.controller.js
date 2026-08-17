/**
 * 文件上传（管理员）：图片/视频/3D 模型
 */
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const config = require('../config');
const ApiError = require('../utils/ApiError');

fs.mkdirSync(config.uploadDir, { recursive: true });

const ALLOWED_TYPES = {
  image: /^image\/(png|jpe?g|webp|gif|svg\+xml|ico)$/i,
  video: /^video\/(mp4|webm|ogg)$/i,
  model: /^model\/gltf-binary$|\.glb$|\.gltf$/i,
  other: /^application\/octet-stream$|\.glb$/i
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB（3D 模型/视频）
  fileFilter: (req, file, cb) => {
    const isAllowed = ALLOWED_TYPES.image.test(file.mimetype)
      || ALLOWED_TYPES.video.test(file.mimetype)
      || /\.(glb|gltf|mp4|webm|png|jpe?g|webp|gif)$/i.test(file.originalname);
    if (!isAllowed) {
      return cb(new ApiError(400, '不支持的文件类型'));
    }
    cb(null, true);
  }
});

exports.single = upload.single('file');

exports.handle = (req, res) => {
  if (!req.file) throw new ApiError(400, '未收到文件');
  res.status(201).json({
    message: '上传成功',
    file: {
      filename: req.file.filename,
      originalname: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      url: `/uploads/${req.file.filename}`
    }
  });
};
