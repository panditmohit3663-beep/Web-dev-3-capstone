const express = require('express');
const { toggleTopicRevision, getStudentSummary } = require('../controllers/progressController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorizeRoles('student'));

router.get('/summary', getStudentSummary);
router.patch('/:topicId/revise', toggleTopicRevision);

module.exports = router;
