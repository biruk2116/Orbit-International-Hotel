const express = require('express');
const {
  getServiceRequests,
  createServiceRequest,
  updateServiceRequest,
} = require('../controllers/serviceRequest.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { serviceRequestSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', protect, getServiceRequests);
router.post('/', protect, validate(serviceRequestSchema), createServiceRequest);
router.patch('/:id', protect, authorizePermissions(PERMISSIONS.SERVICE_REQUESTS_MANAGE), updateServiceRequest);

module.exports = router;
