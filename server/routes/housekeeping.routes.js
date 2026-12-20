const express = require('express');
const { getTasks, createTask, updateTaskStatus } = require('../controllers/housekeeping.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { housekeepingTaskSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', protect, authorizePermissions(PERMISSIONS.HOUSEKEEPING_VIEW), getTasks);
router.post('/', protect, authorizePermissions(PERMISSIONS.HOUSEKEEPING_ASSIGN), validate(housekeepingTaskSchema), createTask);
router.patch('/:id', protect, authorizePermissions(PERMISSIONS.HOUSEKEEPING_UPDATE), updateTaskStatus);

module.exports = router;
