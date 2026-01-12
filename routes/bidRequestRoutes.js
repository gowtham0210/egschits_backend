const express = require('express');
const router = express.Router();
const bidRequestController = require('../controllers/bidRequestController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// Create bid request (user)
router.post('/', protect, bidRequestController.createBidRequest);

// Get all bid requests (admin only)
router.get('/', protect, adminOnly, bidRequestController.getAllBidRequests);

// Approve bid request (admin only)
router.patch('/:id/approve', protect, adminOnly, bidRequestController.approveBidRequest);

// Reject bid request (admin only)
router.patch('/:id/reject', protect, adminOnly, bidRequestController.rejectBidRequest);

// Edit bid request (admin only)
router.put('/:id', protect, adminOnly, bidRequestController.editBidRequest);

// Delete bid request (admin only)
router.delete('/:id', protect, adminOnly, bidRequestController.deleteBidRequest);

module.exports = router;
