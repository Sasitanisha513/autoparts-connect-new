const express = require("express");

const PartSource = require("../models/PartSource");

const { verifyToken, verifyVendor } = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================
// GET VENDOR PART SOURCES
// ==========================

router.get("/", verifyToken, verifyVendor, async (req, res) => {
  try {

    const vendorId = req.user.id;

    const sources = await PartSource.find({
      vendorId: vendorId,
    }).sort({ createdAt: -1 });

    res.json(sources);

  } catch (error) {

    console.error("Error fetching part sources:", error);

    res.status(500).json({
      message: "Failed to fetch part sources",
    });

  }
});


// ==========================
// ADD NEW PART SOURCE
// ==========================

router.post("/", verifyToken, verifyVendor, async (req, res) => {
  try {

    const {
      partName,
      supplierName,
      location,
      contact,
      purchasePrice,
      availability,
    } = req.body;

    const newSource = new PartSource({
      partName,
      supplierName,
      location,
      contact,
      purchasePrice,
      availability,

      // Logged-in vendor ID
      vendorId: req.user.id,
    });

    const savedSource = await newSource.save();

    res.status(201).json({
      message: "Part source added successfully",
      source: savedSource,
    });

  } catch (error) {

    console.error("Error adding part source:", error);

    res.status(500).json({
      message: "Failed to add part source",
      error: error.message,
    });

  }
});


// ==========================
// UPDATE VENDOR PART SOURCE
// ==========================

router.put("/:id", verifyToken, verifyVendor, async (req, res) => {
  try {

    const {
      partName,
      supplierName,
      location,
      contact,
      purchasePrice,
      availability,
    } = req.body;

    const updatedSource = await PartSource.findOneAndUpdate(
      {
        _id: req.params.id,
        vendorId: req.user.id,
      },
      {
        partName,
        supplierName,
        location,
        contact,
        purchasePrice,
        availability,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedSource) {
      return res.status(404).json({
        message: "Part source not found or you are not authorized to update it.",
      });
    }

    res.json({
      message: "Part source updated successfully",
      source: updatedSource,
    });

  } catch (error) {

    console.error("Error updating part source:", error);

    res.status(500).json({
      message: "Failed to update part source",
      error: error.message,
    });

  }
});


// ==========================
// DELETE VENDOR PART SOURCE
// ==========================

router.delete("/:id", verifyToken, verifyVendor, async (req, res) => {
  try {

    const deletedSource = await PartSource.findOneAndDelete({
      _id: req.params.id,
      vendorId: req.user.id,
    });

    if (!deletedSource) {
      return res.status(404).json({
        message: "Part source not found or you are not authorized to delete it.",
      });
    }

    res.json({
      message: "Part source deleted successfully",
    });

  } catch (error) {

    console.error("Error deleting part source:", error);

    res.status(500).json({
      message: "Failed to delete part source",
      error: error.message,
    });

  }
});


module.exports = router;