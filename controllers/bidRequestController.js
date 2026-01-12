const BidRequest = require('../models/BidRequest');
const ChitScheme = require('../models/ChitScheme');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Get user's bid requests
exports.getUserBidRequests = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const bidRequests = await BidRequest.find({ userId })
      .populate('chitId', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json(bidRequests);
  } catch (err) {
    next(err);
  }
};

// Create a bid request
exports.createBidRequest = async (req, res, next) => {
  try {
    const { chitId } = req.body;
    const userId = req.user._id;

    if (!chitId) {
      res.status(400);
      return next(new Error('Chit id is required'));
    }

    const chit = await ChitScheme.findById(chitId);
    if (!chit) {
      res.status(404);
      return next(new Error('Chit not found'));
    }

    // Check if user is a member of the chit
    const isMember = chit.joinedUsers.some(u => u.user.toString() === userId.toString() && u.isApproved);
    if (!isMember) {
      res.status(403);
      return next(new Error('User is not a member of this chit'));
    }

    // Prevent duplicate pending request
    const existing = await BidRequest.findOne({ userId, chitId, status: 'pending' });
    if (existing) {
      return res.status(200).json({ message: 'Bid request already pending', request: existing });
    }

    // Create a pending bid request
    const bidRequest = await BidRequest.create({ userId, chitId });
    return res.status(201).json({ success: true, message: 'Bid request created', request: bidRequest });
  } catch (err) {
    next(err);
  }
};

// Get all bid requests (admin only)
exports.getAllBidRequests = async (req, res, next) => {
  try {
    const bidRequests = await BidRequest.find()
      .populate('userId', 'name email')
      .populate('chitId', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json(bidRequests);
  } catch (err) {
    next(err);
  }
};

// Approve bid request (admin only)
exports.approveBidRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const bidRequest = await BidRequest.findById(id).populate('userId chitId');
    if (!bidRequest) {
      res.status(404);
      return next(new Error('Bid request not found'));
    }

    if (bidRequest.status !== 'pending') {
      res.status(400);
      return next(new Error('Bid request is not pending'));
    }

    bidRequest.status = 'approved';
    bidRequest.updatedAt = new Date();
    await bidRequest.save();

    // Create notification for the user
    await Notification.create({
      userId: bidRequest.userId._id,
      title: 'Bid Request Approved',
      message: `Your bid request for chit "${bidRequest.chitId.name}" has been approved.`,
      link: `/chit-details/${bidRequest.chitId._id}`,
      read: false
    });

    res.status(200).json({ success: true, message: 'Bid request approved' });
  } catch (err) {
    next(err);
  }
};

// Reject bid request (admin only)
exports.rejectBidRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const bidRequest = await BidRequest.findById(id).populate('userId chitId');
    if (!bidRequest) {
      res.status(404);
      return next(new Error('Bid request not found'));
    }

    if (bidRequest.status !== 'pending') {
      res.status(400);
      return next(new Error('Bid request is not pending'));
    }

    bidRequest.status = 'rejected';
    bidRequest.updatedAt = new Date();
    await bidRequest.save();

    // Create notification for the user
    await Notification.create({
      userId: bidRequest.userId._id,
      title: 'Bid Request Rejected',
      message: `Your bid request for chit "${bidRequest.chitId.name}" has been rejected.`,
      link: `/chit-details/${bidRequest.chitId._id}`,
      read: false
    });

    res.status(200).json({ success: true, message: 'Bid request rejected' });
  } catch (err) {
    next(err);
  }
};

// Edit bid request (admin only)
exports.editBidRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400);
      return next(new Error('Invalid status'));
    }

    const bidRequest = await BidRequest.findById(id).populate('userId chitId');
    if (!bidRequest) {
      res.status(404);
      return next(new Error('Bid request not found'));
    }

    bidRequest.status = status;
    bidRequest.updatedAt = new Date();
    await bidRequest.save();

    // Create notification for the user if status changed
    if (status === 'approved') {
      await Notification.create({
        userId: bidRequest.userId._id,
        title: 'Bid Request Approved',
        message: `Your bid request for chit "${bidRequest.chitId.name}" has been approved.`,
        link: `/chit-details/${bidRequest.chitId._id}`,
        read: false
      });
    } else if (status === 'rejected') {
      await Notification.create({
        userId: bidRequest.userId._id,
        title: 'Bid Request Rejected',
        message: `Your bid request for chit "${bidRequest.chitId.name}" has been rejected.`,
        link: `/chit-details/${bidRequest.chitId._id}`,
        read: false
      });
    }

    res.status(200).json({ success: true, message: 'Bid request updated' });
  } catch (err) {
    next(err);
  }
};

// Delete bid request (admin only)
exports.deleteBidRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const bidRequest = await BidRequest.findById(id);
    if (!bidRequest) {
      res.status(404);
      return next(new Error('Bid request not found'));
    }

    await BidRequest.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Bid request deleted' });
  } catch (err) {
    next(err);
  }
};
