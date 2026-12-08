const User = require("../models/User");
const { sendOrderStatusEmail } = require("../utils/sendEmail");
const mongoose = require("mongoose");
const {
  verifyToken,
  verifyVendor,
  verifyAdmin,
} = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Part = require("../models/Part");
const jwt = require("jsonwebtoken");
const notifyCustomer = async (order, status) => {
  try {
    await sendOrderStatusEmail(order, status);
    console.log(`Order ${status} email sent to ${order.customerEmail}`);
  } catch (error) {
    console.error("Order email error:", error);
  }
};

// ==========================
// Place Order - Login & Guest Checkout
// ==========================

router.post("/place", async (req, res) => {
  try {
    let customerId = null;
let registeredCustomer = null;

    // Check whether customer is logged in
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];

      try {
        const decoded = jwt.verify(token, "autoparts_secret_key");

        if (decoded.role !== "customer") {
          return res.status(403).json({
            message: "Only customers can place orders.",
          });
        }

       registeredCustomer = await User.findById(decoded.id);
       console.log("Customer ID:", registeredCustomer?._id);
console.log("Registered Customer Name:", registeredCustomer?.name);
console.log("Registered Customer Name:", registeredCustomer?.name);
if (!registeredCustomer) {
  return res.status(404).json({
    message: "Customer account not found.",
  });
}

customerId = registeredCustomer._id;

      } catch (tokenError) {
        return res.status(401).json({
          message: "Your login session is invalid or expired.",
        });
      }
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      address,
      items,
      paymentMethod,
      shippingFee,
      notes,
    } = req.body;

    // Validate customer details
    if (
      !customerName?.trim() ||
     (!registeredCustomer && !customerEmail?.trim()) ||
      !customerPhone?.trim() ||
      !address?.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all customer details.",
      });
    }

    // Validate cart
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty.",
      });
    }

    const orderItems = [];
    let itemsTotal = 0;

    for (const item of items) {
      if (
        !item.productId ||
        !mongoose.Types.ObjectId.isValid(item.productId)
      ) {
        return res.status(400).json({
          message: "Invalid product ID.",
        });
      }

      const part = await Part.findById(item.productId);

      if (!part) {
        return res.status(404).json({
          message: `Product not found: ${item.partName || ""}`,
        });
      }

      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: "Invalid product quantity.",
        });
      }

      if (Number(part.stock) < quantity) {
        return res.status(400).json({
          message: `Only ${part.stock} item(s) are available for ${part.partName}.`,
        });
      }

      if (!part.vendorId) {
        return res.status(400).json({
          message: `${part.partName} has not been assigned to a vendor yet.`,
        });
      }

      const price = Number(part.price);

      orderItems.push({
        productId: part._id,
        vendorId: part.vendorId,
        partName: part.partName,
        price,
        quantity,
      });

      itemsTotal += price * quantity;
    }

    // Validate payment method
    const validPaymentMethods = ["pickup", "cod", "payhere"];

    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid payment method.",
      });
    }

    // Validate shipping fee
    const finalShippingFee = Number(shippingFee || 0);

    if (
      !Number.isFinite(finalShippingFee) ||
      finalShippingFee < 0
    ) {
      return res.status(400).json({
        message: "Invalid shipping fee.",
      });
    }

   // CREATE ORDER
const order = new Order({
  customerId: customerId,

  customerName: registeredCustomer
    ? registeredCustomer.name
    : customerName.trim(),

  customerEmail: registeredCustomer
    ? registeredCustomer.email
    : customerEmail.trim().toLowerCase(),

  customerPhone: customerPhone.trim(),
  address: address.trim(),

  items: orderItems,

  paymentMethod,

  // PAYMENT STATUS
  paymentStatus:
    paymentMethod === "payhere"
      ? "Pending"
      : "Not Required",

  paymentReference: "",

  shippingFee: finalShippingFee,
  totalAmount: itemsTotal + finalShippingFee,
  notes,
});
    await order.save();

if (paymentMethod !== "payhere") {
  await notifyCustomer(order, "Pending");
}

res.status(201).json({
      message: "Order placed successfully",
      order,
    });

  } catch (error) {
    console.error("Place order error:", error);

    res.status(500).json({
      message: "Failed to place order.",
      error: error.message,
    });
  }
});

// ==========================
// View Logged-in Customer Orders
// ==========================

router.get("/my-orders", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "customer") {
      return res.status(403).json({
        message: "Only customers can view their orders.",
      });
    }

    const orders = await Order.find({
      customerId: req.user.id,
    }).sort({ createdAt: -1 });

    res.status(200).json(orders);

  } catch (error) {
    res.status(500).json({
      message: "Failed to load your orders.",
      error: error.message,
    });
  }
});

// ==========================
// View Vendor Orders
// ==========================

router.get(
  "/vendor-orders",
  verifyToken,
  verifyVendor,
  async (req, res) => {
    try {
      const vendorId = new mongoose.Types.ObjectId(req.user.id);

      // Find orders containing this vendor's products
      const orders = await Order.find({
        "items.vendorId": vendorId,
      }).sort({ createdAt: -1 });

      // Show only this vendor's products inside each order
      const vendorOrders = orders.map((order) => {
  const orderObject = order.toObject();

  const vendorItems = orderObject.items.filter(
    (item) =>
      item.vendorId?.toString() === vendorId.toString()
  );

  const vendorItemsTotal = vendorItems.reduce(
    (total, item) =>
      total + Number(item.price) * Number(item.quantity),
    0
  );

  orderObject.items = vendorItems;
  orderObject.vendorItemsTotal = vendorItemsTotal;

  return orderObject;
});

      return res.status(200).json(vendorOrders);

    } catch (error) {
      console.error("Vendor orders error:", error);

      return res.status(500).json({
        message: "Failed to load vendor orders.",
        error: error.message,
      });
    }
  }
);

// ==========================
// View All Orders
// ==========================
router.get("/", async (req, res) => {
  try {
const orders = await Order.find().sort({ createdAt: -1 });

    res.status(200).json(orders);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// ==========================
// View Customer Orders
// ==========================
router.get("/customer/:customerId", async (req, res) => {

  try {

    const orders = await Order.find({
      customerId: req.params.customerId,
    }).sort({ createdAt: -1 });

    res.status(200).json(orders);

  } catch (error) {

    res.status(500).json({
      error: error.message,
    });

  }

});

// ==========================
// Order Status Summary
// ==========================
router.get("/status-summary", async (req, res) => {
  try {
    const summary = await Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json(summary);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});
// ==========================
// Vendor Monthly Top Selling Parts
// ==========================

router.get(
  "/top-selling-parts",
  verifyToken,
  verifyVendor,
  async (req, res) => {
    try {
      const vendorId = new mongoose.Types.ObjectId(req.user.id);

      const month = Number(req.query.month);
      const year = Number(req.query.year) || new Date().getFullYear();

      const match = {
        "items.vendorId": vendorId,
        status: "Completed",
        $expr: {
          $and: [
            { $eq: [{ $month: "$createdAt" }, month] },
            { $eq: [{ $year: "$createdAt" }, year] },
          ],
        },
      };

      const topParts = await Order.aggregate([
        { $match: match },
        { $unwind: "$items" },
        {
          $match: {
            "items.vendorId": vendorId,
          },
        },
        {
          $group: {
            _id: "$items.partName",
            totalSold: { $sum: "$items.quantity" },
          },
        },
        { $sort: { totalSold: -1 } },
        { $limit: 5 },
      ]);

      res.status(200).json(topParts);

    } catch (error) {
      console.error("Vendor top selling parts error:", error);

      res.status(500).json({
        message: "Failed to load top selling parts.",
        error: error.message,
      });
    }
  }
);
// ==========================
// Demo Online Payment Simulation
// ==========================

router.post("/:id/demo-payment", async (req, res) => {
  try {
    const { result } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    if (order.paymentMethod !== "payhere") {
      return res.status(400).json({
        message: "This order does not use online payment.",
      });
    }

    if (order.paymentStatus !== "Pending") {
      return res.status(400).json({
        message: "This payment is not pending.",
      });
    }

    const validResults = [
      "success",
      "failed",
      "cancelled",
    ];

    if (!validResults.includes(result)) {
      return res.status(400).json({
        message: "Invalid payment result.",
      });
    }

    if (result === "success") {
      order.paymentStatus = "Paid";
      order.paymentReference = `DEMO-${Date.now()}`;
    }

    if (result === "failed") {
      order.paymentStatus = "Failed";
      order.paymentReference = "";
    }

    if (result === "cancelled") {
      order.paymentStatus = "Cancelled";
      order.paymentReference = "";
    }

    await order.save();

    if (result === "success") {
      await notifyCustomer(order, "Pending");
    }

    return res.status(200).json({
      message: "Demo payment processed successfully.",
      order,
    });

  } catch (error) {
    console.error("Demo payment error:", error);

    return res.status(500).json({
      message: "Failed to process demo payment.",
      error: error.message,
    });
  }
});


// =====================================
// Update Individual Product Order Status
// =====================================

router.put(
  "/:id/items/:itemId/status",
  verifyToken,
  async (req, res) => {
    try {
      const { id, itemId } = req.params;
      const { status: newStatus } = req.body;

      // Check valid IDs
      if (
        !mongoose.Types.ObjectId.isValid(id) ||
        !mongoose.Types.ObjectId.isValid(itemId)
      ) {
        return res.status(400).json({
          message: "Invalid order or product item ID.",
        });
      }

      // Only Admin and Vendor can update
      if (!["admin", "vendor"].includes(req.user.role)) {
        return res.status(403).json({
          message: "You are not allowed to update order items.",
        });
      }

      const validStatuses = [
        "Pending",
        "Processing",
        "Ready for Pickup",
        "Completed",
        "Cancelled",
      ];

      if (!validStatuses.includes(newStatus)) {
        return res.status(400).json({
          message: "Invalid product status.",
        });
      }

      // Find order
      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({
          message: "Order not found.",
        });
      }

      // Find the selected product inside the order
      const orderItem = order.items.id(itemId);
      

      if (!orderItem) {
        return res.status(404).json({
          message: "Product item not found in this order.",
        });
      }
     const oldStatus = orderItem.status;

      // Vendor can update only their own product
      if (
        req.user.role === "vendor" &&
        orderItem.vendorId?.toString() !== req.user.id.toString()
      ) {
        return res.status(403).json({
          message: "You can only update your own products.",
        });
      }

      // Vendors cannot change completed or cancelled items.
// Admin can change completed items.
if (
  req.user.role === "vendor" &&
  ["Completed", "Cancelled"].includes(orderItem.status) &&
  orderItem.status !== newStatus
) {
  return res.status(400).json({
    message: "Completed or cancelled items cannot be changed.",
  });
}

// Admin cannot change cancelled items
if (
  req.user.role === "admin" &&
  orderItem.status === "Cancelled" &&
  newStatus !== "Cancelled"
) {
  return res.status(400).json({
    message: "Cancelled items cannot be changed.",
  });
}

// =====================================
// ADMIN ONLY - RESTOCK COMPLETED ITEMS
// =====================================

if (
  req.user.role === "admin" &&
  oldStatus === "Completed" &&
  newStatus !== "Completed" &&
  orderItem.stockDeducted === true
) {
  const part = await Part.findById(orderItem.productId);

  if (!part) {
    return res.status(404).json({
      message: "Product not found in inventory.",
    });
  }

  part.stock =
    Number(part.stock) + Number(orderItem.quantity);

  part.availability = part.stock > 0;

  await part.save();

  orderItem.stockDeducted = false;
}

      // Check PayHere payment before completing
      if (
        newStatus === "Completed" &&
        order.paymentMethod === "payhere" &&
        order.paymentStatus !== "Paid"
      ) {
        return res.status(400).json({
          message: "Online payment must be completed before completing this product.",
        });
      }

      // Deduct stock only for this product
      if (
        newStatus === "Completed" &&
        !orderItem.stockDeducted
      ) {
        const part = await Part.findById(orderItem.productId);

        if (!part) {
          return res.status(404).json({
            message: "Product not found in inventory.",
          });
        }

        if (Number(part.stock) < Number(orderItem.quantity)) {
          return res.status(400).json({
            message: `Insufficient stock for ${part.partName}. Available stock: ${part.stock}`,
          });
        }

        part.stock =
          Number(part.stock) - Number(orderItem.quantity);

        part.availability = part.stock > 0;

        await part.save();

        orderItem.stockDeducted = true;
      }

      // Update only selected product status
      orderItem.status = newStatus;

      // Calculate overall order status
      const itemStatuses = order.items.map((item) => item.status);

      if (itemStatuses.every((s) => s === "Completed")) {
        order.status = "Completed";
      } else if (itemStatuses.every((s) => s === "Cancelled")) {
        order.status = "Cancelled";
      } else if (itemStatuses.some((s) => s === "Ready for Pickup")) {
        order.status = "Ready for Pickup";
      } else if (
        itemStatuses.some((s) =>
          ["Processing", "Completed"].includes(s)
        )
      ) {
        order.status = "Processing";
      } else {
        order.status = "Pending";
      }

      await order.save();

      // Notify customer when the product status changes
      if (oldStatus !== newStatus) {
        await notifyCustomer(order, newStatus);
      }

      return res.status(200).json({
        message: "Product status updated successfully.",
        order,
      });

    } catch (error) {
      console.error("Individual product status update error:", error);

      return res.status(500).json({
        message: "Failed to update product status.",
        error: error.message,
      });
    }
  }
);





// ==========================
// Update Order Status - ADMIN ONLY
// ==========================

router.put(
  "/:id",
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const existingOrder = await Order.findById(req.params.id);

      if (!existingOrder) {
        return res.status(404).json({
          message: "Order not found",
        });
      }

      const oldStatus = existingOrder.status;
      const newStatus = req.body.status;

      const validStatuses = [
        "Pending",
        "Processing",
        "Ready for Pickup",
        "Completed",
        "Cancelled",
      ];

      if (!validStatuses.includes(newStatus)) {
        return res.status(400).json({
          message: "Invalid order status.",
        });
      }

      // Check online payment before completing
      if (
        newStatus === "Completed" &&
        existingOrder.paymentMethod === "payhere" &&
        existingOrder.paymentStatus !== "Paid"
      ) {
        return res.status(400).json({
          message:
            "Online payment must be completed before completing this order.",
        });
      }

      // No stock changes if status is not changing
      if (oldStatus === newStatus) {
        return res.status(200).json({
          message: "Order status is already up to date.",
          order: existingOrder,
        });
      }

      // =================================
      // RESTOCK WHEN ADMIN CHANGES
      // A COMPLETED ORDER TO ANOTHER STATUS
      // =================================

      if (
        oldStatus === "Completed" &&
        newStatus !== "Completed"
      ) {
        const itemsToRestock = existingOrder.items.filter(
          (item) => item.stockDeducted === true
        );

        // Group quantities by product ID
        const productQuantities = new Map();

        for (const item of itemsToRestock) {
          if (!item.productId) {
            return res.status(400).json({
              message: "A product ID is missing in this order.",
            });
          }

          const productId = item.productId.toString();

          const currentQuantity =
            productQuantities.get(productId) || 0;

          productQuantities.set(
            productId,
            currentQuantity + Number(item.quantity)
          );
        }

        // Find all products before updating stock
        const partsToRestock = [];

        for (const [productId, quantity] of productQuantities) {
          const part = await Part.findById(productId);

          if (!part) {
            return res.status(404).json({
              message: "A product in this order could not be found.",
            });
          }

          partsToRestock.push({
            part,
            quantity,
          });
        }

        // Add stock back
        for (const item of partsToRestock) {
          item.part.stock =
            Number(item.part.stock) + item.quantity;

          item.part.availability = item.part.stock > 0;

          await item.part.save();
        }

        // Reset stock deduction flags
        for (const item of itemsToRestock) {
          item.stockDeducted = false;
        }

        existingOrder.stockDeducted = false;
      }

      // =================================
      // DEDUCT STOCK WHEN ADMIN COMPLETES
      // =================================

      if (newStatus === "Completed") {
        const itemsToDeduct = existingOrder.items.filter(
          (item) => !item.stockDeducted
        );

        // Group quantities by product ID
        const productQuantities = new Map();

        for (const item of itemsToDeduct) {
          const productId = item.productId.toString();

          const currentQuantity =
            productQuantities.get(productId) || 0;

          productQuantities.set(
            productId,
            currentQuantity + Number(item.quantity)
          );
        }

        // Check all required stock before deduction
        const partsToUpdate = [];

        for (const [productId, quantity] of productQuantities) {
          const part = await Part.findById(productId);

          if (!part) {
            return res.status(404).json({
              message: "A product in this order could not be found.",
            });
          }

          if (Number(part.stock) < quantity) {
            return res.status(400).json({
              message: `Insufficient stock for ${part.partName}. Available stock: ${part.stock}`,
            });
          }

          partsToUpdate.push({
            part,
            quantity,
          });
        }

        // Deduct stock
        for (const item of partsToUpdate) {
          item.part.stock =
            Number(item.part.stock) - item.quantity;

          item.part.availability = item.part.stock > 0;

          await item.part.save();
        }

        // Mark items as deducted
        for (const item of itemsToDeduct) {
          item.stockDeducted = true;
        }

        existingOrder.stockDeducted =
          existingOrder.items.length > 0 &&
          existingOrder.items.every(
            (item) => item.stockDeducted === true
          );
      }

      // Update order status
      existingOrder.status = newStatus;

      await existingOrder.save();

      // Send email only when status changes
      await notifyCustomer(existingOrder, newStatus);

      return res.status(200).json({
        message: "Order updated successfully.",
        order: existingOrder,
      });

    } catch (error) {
      console.error("Update order status error:", error);

      return res.status(500).json({
        message: "Failed to update order status.",
        error: error.message,
      });
    }
  }
);



// ==========================
// Customer Cancel Order
// ==========================
router.put("/cancel/:id", async (req, res) => {

  try {

    const order = await Order.findById(req.params.id);

    if (!order) {

      return res.status(404).json({
        message: "Order not found",
      });

    }

    if (order.status !== "Pending") {

      return res.status(400).json({
        message: "Only pending orders can be cancelled.",
      });

    }

    order.status = "Cancelled";

await order.save();

await notifyCustomer(order, "Cancelled");

    res.status(200).json({
      message: "Order cancelled successfully.",
      order,
    });

  } catch (error) {

    res.status(500).json({
      error: error.message,
    });

  }

});

// Delete Vendor's Own Order Items Only
router.delete(
  "/:id/vendor-items",
  verifyToken,
  verifyVendor,
  async (req, res) => {
    try {
      const { id } = req.params;
      const vendorId = req.user.id;

console.log("DELETE REQUEST RECEIVED");
console.log("Logged-in Vendor ID:", vendorId);
console.log("Order ID:", id);

const order = await Order.findById(id);

console.log("Order Found:", !!order);

if (order) {
  console.log(
    "Order Items:",
    order.items.map((item) => ({
      partName: item.partName,
      vendorId: item.vendorId?.toString(),
      status: item.status,
    }))
  );
}

      if (!order) {
        return res.status(404).json({
          message: "Order not found",
        });
      }

      // Get only this vendor's items
      const vendorItems = order.items.filter(
        (item) => item.vendorId?.toString() === vendorId.toString()
      );

      if (vendorItems.length === 0) {
        return res.status(404).json({
          message: "No order items found for this vendor",
        });
      }

      // Prevent deleting completed or stock-deducted items
      const cannotDelete = vendorItems.some(
        (item) =>
          item.stockDeducted ||
          item.status === "Completed"
      );

      if (cannotDelete) {
        return res.status(400).json({
          message: "Completed orders cannot be deleted",
        });
      }

      // Keep other vendors' items
      order.items = order.items.filter(
        (item) => item.vendorId?.toString() !== vendorId.toString()
      );

      // Delete the whole order only if no items remain
      if (order.items.length === 0) {
        await Order.findByIdAndDelete(id);

        return res.status(200).json({
          message: "Your vendor order deleted successfully",
        });
      }

      // Recalculate total using remaining items
      const itemsTotal = order.items.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      );

      order.totalAmount = itemsTotal + Number(order.shippingFee || 0);

      await order.save();

      res.status(200).json({
        message: "Your vendor order deleted successfully",
        order,
      });

    } catch (error) {
      console.error("Vendor order delete error:", error);

      res.status(500).json({
        message: "Failed to delete vendor order",
        error: error.message,
      });
    }
  }
);

// ==========================
// Vendor Monthly Report
// ==========================

router.get(
  "/vendor-report",
  verifyToken,
  verifyVendor,
  async (req, res) => {
    try {
      const vendorId = new mongoose.Types.ObjectId(req.user.id);

      const month = Number(req.query.month);
      const year = Number(req.query.year) || new Date().getFullYear();

      const dateFilter = {};

      if (month >= 1 && month <= 12) {
        dateFilter.$expr = {
          $and: [
            { $eq: [{ $month: "$createdAt" }, month] },
            { $eq: [{ $year: "$createdAt" }, year] },
          ],
        };
      }

      const orders = await Order.find({
        ...dateFilter,
        status: "Completed",
        "items.vendorId": vendorId,
      });

      let totalSales = 0;

      orders.forEach((order) => {
        order.items.forEach((item) => {
          if (item.vendorId?.toString() === vendorId.toString()) {
            totalSales += Number(item.price) * Number(item.quantity);
          }
        });
      });

      const totalOrders = orders.length;

      const totalProducts = await Part.countDocuments({
        vendorId,
      });

      const lowStock = await Part.countDocuments({
        vendorId,
        stock: { $gt: 0, $lte: 10 },
      });

      const outOfStock = await Part.countDocuments({
        vendorId,
        stock: 0,
      });

      res.status(200).json({
        totalSales,
        totalOrders,
        totalProducts,
        lowStock,
        outOfStock,
      });

    } catch (error) {
      console.error("Vendor report error:", error);

      res.status(500).json({
        message: "Failed to load vendor report.",
        error: error.message,
      });
    }
  }
);
module.exports = router;