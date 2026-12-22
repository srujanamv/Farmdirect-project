const express = require('express');
const router = express.Router();
const {
  getFarmerProducts,
  createFarmerProduct,
  updateFarmerProduct,
  deleteFarmerProduct,
  getFarmerOrders,
  updateFarmerOrderStatus,
  getFarmerAnalytics
} = require('../controllers/farmerController');
const {
  protect,
  authorizeRoles,
  requireApprovedFarmer
} = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('farmer'));

router.get('/analytics', getFarmerAnalytics);
router.get('/products', getFarmerProducts);
router.post('/products', requireApprovedFarmer, createFarmerProduct);
router.put('/products/:id', requireApprovedFarmer, updateFarmerProduct);
router.delete('/products/:id', requireApprovedFarmer, deleteFarmerProduct);

router.get('/orders', getFarmerOrders);
router.put('/orders/:id/status', updateFarmerOrderStatus);

module.exports = router;
