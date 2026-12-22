const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getAllFarmers,
  approveFarmer,
  rejectFarmer,
  getAllUsers,
  updateUserStatus,
  getAllProductsAdmin,
  updateProductAvailability,
  getAllOrdersAdmin
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/farmers', getAllFarmers);
router.put('/farmers/:id/approve', approveFarmer);
router.put('/farmers/:id/reject', rejectFarmer);
router.get('/users', getAllUsers);
router.put('/users/:id/status', updateUserStatus);
router.get('/products', getAllProductsAdmin);
router.put('/products/:id/availability', updateProductAvailability);
router.get('/orders', getAllOrdersAdmin);

module.exports = router;
