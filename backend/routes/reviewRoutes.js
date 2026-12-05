const Part = require("../models/Part");
const express = require("express");
const router = express.Router();

const Review = require("../models/Review");
const Order = require("../models/Order");

const {
  verifyToken,
  verifyCustomer,
  verifyVendor,
} = require("../middleware/authMiddleware");

// =================================
// ADD CUSTOMER REVIEW
// =================================

router.post(
  "/",
  verifyToken,
  verifyCustomer,
  async (req, res) => {
    try {
      const { partId, orderId, rating, comment } = req.body;

      const customerId = req.user.id;

      if (!partId || !orderId || !rating || !comment?.trim()) {
        return res.status(400).json({
          message: "Please provide all review details.",
        });
      }

      if (!Number.isInteger(Number(rating)) ||
          Number(rating) < 1 ||
          Number(rating) > 5) {
        return res.status(400).json({
          message: "Rating must be between 1 and 5.",
        });
      }

      // Check completed order belongs to customer
      const order = await Order.findOne({
        _id: orderId,
        customerId,
        status: "Completed",
        "items.productId": partId,
      });

      if (!order) {
        return res.status(403).json({
          message: "You can review only products from your completed orders.",
        });
      }

      // Prevent duplicate review
      const existingReview = await Review.findOne({
        customerId,
        partId,
        orderId,
      });

      if (existingReview) {
        return res.status(400).json({
          message: "You have already reviewed this product.",
        });
      }

      const review = new Review({
        customerId,
        partId,
        orderId,
        rating: Number(rating),
        comment: comment.trim(),
      });

      await review.save();

      res.status(201).json({
        message: "Review submitted successfully.",
        review,
      });

    } catch (error) {
      console.error("Add review error:", error);

      if (error.code === 11000) {
        return res.status(400).json({
          message: "You have already reviewed this product.",
        });
      }

      res.status(500).json({
        message: "Failed to submit review.",
        error: error.message,
      });
    }
  }
);


// =================================
// GET REVIEWS FOR A PART
// =================================

router.get("/part/:partId", async (req, res) => {
  try {
    const reviews = await Review.find({
      partId: req.params.partId,
    })
      .populate("customerId", "name")
      .sort({ createdAt: -1 });

    const totalReviews = reviews.length;

    const averageRating =
      totalReviews > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
        : 0;

    res.status(200).json({
      totalReviews,
      averageRating: Number(averageRating.toFixed(1)),
      reviews,
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to load reviews.",
      error: error.message,
    });
  }
});


// =================================
// GET LOGGED-IN CUSTOMER REVIEWS
// =================================

router.get(
  "/my-reviews",
  verifyToken,
  verifyCustomer,
  async (req, res) => {
    try {
      const reviews = await Review.find({
        customerId: req.user.id,
      })
        .populate("partId", "partName image price")
        .sort({ createdAt: -1 });

      res.status(200).json(reviews);

    } catch (error) {
      res.status(500).json({
        message: "Failed to load your reviews.",
        error: error.message,
      });
    }
  }
);

 // =================================
// GET COMPLETED ORDERS FOR REVIEW
// =================================

router.get(
  "/eligible-orders/:partId",
  verifyToken,
  verifyCustomer,
  async (req, res) => {
    try {
      const orders = await Order.find({
        customerId: req.user.id,
        status: "Completed",
        "items.productId": req.params.partId,
      }).sort({ createdAt: -1 });

      const eligibleOrders = [];

      for (const order of orders) {
        const alreadyReviewed = await Review.findOne({
          customerId: req.user.id,
          partId: req.params.partId,
          orderId: order._id,
        });

        if (!alreadyReviewed) {
          eligibleOrders.push({
            _id: order._id,
            createdAt: order.createdAt,
          });
        }
      }

      res.status(200).json(eligibleOrders);

    } catch (error) {
      res.status(500).json({
        message: "Failed to load eligible orders.",
        error: error.message,
      });
    }
  }
);
// ==================================
// GET REVIEWS FOR LOGGED-IN VENDOR
// ==================================

router.get(
  "/vendor/my-reviews",
  verifyToken,
  verifyVendor,
  async (req, res) => {
    try {

      // Get products belonging to this vendor
      const vendorParts = await Part.find({
        vendorId: req.user.id
      }).select("_id");

      const partIds = vendorParts.map(
        (part) => part._id
      );

      // Get reviews only for this vendor's products
      const reviews = await Review.find({
        partId: { $in: partIds }
      })
        .populate("customerId", "name")
        .populate("partId", "partName image price")
        .sort({ createdAt: -1 });

      res.status(200).json({
        totalReviews: reviews.length,
        reviews
      });

    } catch (error) {

      console.error("Vendor reviews error:", error);

      res.status(500).json({
        message: "Failed to load vendor reviews.",
        error: error.message
      });

    }
  }
);

// ==================================
// GET ALL REVIEWS FOR ADMIN
// ==================================

router.get(
  "/admin/all-reviews",
  verifyToken,
  async (req, res) => {
    try {

      // Only Admin can access
      if (req.user.role !== "admin") {
        return res.status(403).json({
          message: "Only admins can access all reviews."
        });
      }

      // Get all customer reviews
      const reviews = await Review.find()
        .populate("customerId", "name")
        .populate("partId", "partName image price vendorId")
        .sort({ createdAt: -1 });

      // Calculate average rating
      const totalReviews = reviews.length;

      const averageRating =
        totalReviews > 0
          ? reviews.reduce(
              (sum, review) => sum + review.rating,
              0
            ) / totalReviews
          : 0;

      res.status(200).json({
        totalReviews,
        averageRating: Number(averageRating.toFixed(1)),
        reviews
      });

    } catch (error) {

      console.error("Admin reviews error:", error);

      res.status(500).json({
        message: "Failed to load all reviews.",
        error: error.message
      });

    }
  }
);

module.exports = router;
