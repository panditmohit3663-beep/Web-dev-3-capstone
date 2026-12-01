const express = require('express');
const {
  createTopic,
  updateTopic,
  deleteTopic,
  markTopicCovered,
} = require('../controllers/topicController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', authorizeRoles('hod'), createTopic);
router.put('/:id', authorizeRoles('hod'), updateTopic);
router.delete('/:id', authorizeRoles('hod'), deleteTopic);
router.patch('/:id/cover', authorizeRoles('teacher'), markTopicCovered);

module.exports = router;
