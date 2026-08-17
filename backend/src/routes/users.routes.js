const express = require('express');
const userModel = require('../models/user.model');
const { authenticateAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.use(authenticateAdmin);

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 50));
  const items = userModel.list({ offset: (page - 1) * pageSize, limit: pageSize });
  const total = userModel.count();
  res.json({ items, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
}));

module.exports = router;
