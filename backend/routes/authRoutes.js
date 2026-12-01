const express = require('express');
const {
  register,
  login,
  refreshAccessToken,
  logout,
  getMe,
  listTeachers,
} = require('../controllers/authController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshAccessToken);
router.post('/logout', (req, res, next) => {
  // Allow logout even if access token is missing/expired when refreshToken is provided in body
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return protect(req, res, () => logout(req, res, next));
  }
  return logout(req, res, next);
});
router.get('/me', protect, getMe);
router.get('/teachers', protect, authorizeRoles('hod'), listTeachers);

module.exports = router;
