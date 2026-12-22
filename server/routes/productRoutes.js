const express = require('express');
const router = express.Router();
const {
  getPublicStats,
  getProducts,
  compareProducts,
  getPublicFarmerProfile,
  getProductById,
  addProductReview
} = require('../controllers/productController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/stats', getPublicStats);
router.get('/compare', compareProducts);
router.get('/farmer/:farmerId', getPublicFarmerProfile);
router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/:id/reviews', protect, authorizeRoles('customer'), addProductReview);

module.exports = router;
