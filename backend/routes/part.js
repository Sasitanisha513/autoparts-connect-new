
const express = require("express");
const router = express.Router();
const Part = require("../models/Part");

const multer = require("multer");
const path = require("path");

const {
  verifyToken,
  verifyVendor,
} = require("../middleware/authMiddleware");

// ==========================
// Image Upload Configuration
// ==========================

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },

  filename: function (req, file, cb) {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1000000);

    cb(
      null,
      uniqueName + path.extname(file.originalname)
    );
  },
});

const upload = multer({
  storage: storage,

  fileFilter: function (req, file, cb) {
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Only JPG, PNG and WEBP images are allowed."
        )
      );
    }
  },
});

// ==========================
// Add Part (Vendor Only)
// ==========================

router.post(
  "/add",
  verifyToken,
  verifyVendor,
  upload.single("image"),
  async (req, res) => {
    try {
      const partData = {
        ...req.body,

        // Automatically assign logged-in vendor ID
        vendorId: req.user.id,

        image: req.file
          ? `/uploads/${req.file.filename}`
          : "",
      };

      const part = new Part(partData);

      await part.save();

      res.status(201).json({
        message: "Product saved successfully.",
        part,
      });
    } catch (error) {
      res.status(500).json({
        error: error.message,
      });
    }
  }
);

// ==========================
// Get All Parts (Public)
// Home Page and Parts Page
// ==========================

router.get("/", async (req, res) => {
  try {
    const parts = await Part.find();

    res.status(200).json(parts);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ==========================
// Get Logged-in Vendor's Parts
// ==========================

router.get(
  "/my-products",
  verifyToken,
  verifyVendor,
  async (req, res) => {
    try {
      const parts = await Part.find({
        vendorId: req.user.id,
      });

      res.status(200).json(parts);
    } catch (error) {
      res.status(500).json({
        error: error.message,
      });
    }
  }
);

// ==========================
// Low Stock Parts
// ==========================

router.get("/low-stock", async (req, res) => {
  try {
    const parts = await Part.find({
      stock: {
        $gt: 0,
        $lte: 10,
      },
    });

    res.status(200).json(parts);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ==========================
// Out of Stock Parts
// ==========================

router.get("/out-of-stock", async (req, res) => {
  try {
    const parts = await Part.find({
      stock: 0,
    });

    res.status(200).json(parts);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ==========================
// Search Parts
// ==========================

router.get("/search/:keyword", async (req, res) => {
  try {
    const keyword = req.params.keyword;

    const parts = await Part.find({
      $or: [
        {
          partName: {
            $regex: keyword,
            $options: "i",
          },
        },
        {
          vehicle: {
            $regex: keyword,
            $options: "i",
          },
        },
      ],
    });

    res.status(200).json(parts);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ==========================
// Compare Prices
// ==========================

router.get("/compare/:partName", async (req, res) => {
  try {
    const partName = req.params.partName;

    const parts = await Part.find({
      partName: {
        $regex: partName,
        $options: "i",
      },
    }).select("partName supplier price vehicle condition");

    res.status(200).json(parts);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ==========================
// Get Single Part
// ==========================

router.get("/:id", async (req, res) => {
  try {
    const part = await Part.findById(req.params.id);

    if (!part) {
      return res.status(404).json({
        message: "Part not found",
      });
    }

    res.status(200).json(part);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ==========================
// Update Part
// Vendor can update own parts
// Admin can update any part
// ==========================

router.put(
  "/:id",
  verifyToken,
  upload.single("image"),
  async (req, res) => {
    try {
      if (
        req.user.role !== "vendor" &&
        req.user.role !== "admin"
      ) {
        return res.status(403).json({
          message: "You are not allowed to update products.",
        });
      }

      const updateData = {
        ...req.body,
      };

      // Do not allow changing product ownership
      delete updateData.vendorId;

      if (req.file) {
        updateData.image =
          `/uploads/${req.file.filename}`;
      }

      const filter = {
        _id: req.params.id,
      };

      // Vendors can update only their own products
      if (req.user.role === "vendor") {
        filter.vendorId = req.user.id;
      }

      const part = await Part.findOneAndUpdate(
        filter,
        updateData,
        {
          new: true,
          runValidators: true,
        }
      );

      if (!part) {
        return res.status(404).json({
          message: "Product not found or you do not own this product.",
        });
      }

      res.status(200).json({
        message: "Product updated successfully.",
        part,
      });
    } catch (error) {
      res.status(500).json({
        error: error.message,
      });
    }
  }
);

// ==========================
// Delete Part
// Vendor can delete own parts
// Admin can delete any part
// ==========================

router.delete(
  "/:id",
  verifyToken,
  async (req, res) => {
    try {
      if (
        req.user.role !== "vendor" &&
        req.user.role !== "admin"
      ) {
        return res.status(403).json({
          message: "You are not allowed to delete products.",
        });
      }

      const filter = {
        _id: req.params.id,
      };

      // Vendors can delete only their own products
      if (req.user.role === "vendor") {
        filter.vendorId = req.user.id;
      }

      const part = await Part.findOneAndDelete(filter);

      if (!part) {
        return res.status(404).json({
          message: "Product not found or you do not own this product.",
        });
      }

      res.status(200).json({
        message: "Part deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        error: error.message,
      });
    }
  }
);

module.exports = router;
