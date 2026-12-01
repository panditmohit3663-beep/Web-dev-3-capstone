const express = require('express');
const {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
} = require('../controllers/subjectController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getSubjects);
router.get('/:id', getSubjectById);
router.post('/', authorizeRoles('hod'), createSubject);
router.put('/:id', authorizeRoles('hod'), updateSubject);
router.delete('/:id', authorizeRoles('hod'), deleteSubject);

module.exports = router;
