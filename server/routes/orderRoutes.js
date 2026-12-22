const express = require('express');
const router = express.Router();
const { placeOrder, getMyOrders } = require('../controllers/orderController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('customer'));

router.post('/', placeOrder);
router.get('/my', getMyOrders);

module.exports = router;
