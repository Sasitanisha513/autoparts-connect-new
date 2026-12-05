
const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema(

  {

    // CUSTOMER ID
    customerId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  default: null,
},

    // CUSTOMER DETAILS

    customerName: {
      type: String,
      required: true,
    },

    customerEmail: {
      type: String,
      required: true,
    },

    customerPhone: {
      type: String,
      required: true,
    },

    address: {
      type: String,
      required: true,
    },



items: [
  {
    // MongoDB Product ID
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Part",
      default: null,
    },

    // Vendor who owns this product
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    partName: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    // INDIVIDUAL PRODUCT STATUS
    status: {
      type: String,
      enum: [
        "Pending",
        "Processing",
        "Ready for Pickup",
        "Completed",
        "Cancelled",
      ],
      default: "Pending",
    },

    // STOCK DEDUCTION TRACKING
    stockDeducted: {
      type: Boolean,
      default: false,
    },
  },
],


    // PAYMENT DETAILS

    paymentMethod: {
      type: String,
      enum: [
        "pickup",
        "cod",
        "payhere",
      ],
      required: true,
    },

    // PAYMENT STATUS
paymentStatus: {
  type: String,
  enum: [
    "Not Required",
    "Pending",
    "Paid",
    "Failed",
    "Cancelled",
  ],
  default: "Not Required",
},

// PAYMENT REFERENCE
paymentReference: {
  type: String,
  default: "",
},

    // ORDER PRICE

    shippingFee: {
      type: Number,
      default: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    // OPTIONAL ORDER NOTE

    notes: {
      type: String,
      default: "",
    },

    // ORDER STATUS

    status: {
      type: String,
      enum: [
        "Pending",
        "Processing",
        "Ready for Pickup",
        "Completed",
        "Cancelled",
      ],
      default: "Pending",
    },

    // STOCK DEDUCTION TRACKING
stockDeducted: {
  type: Boolean,
  default: false,
},

  },

  {
    timestamps: true,
  }

);

module.exports = mongoose.model(
  "Order",
  OrderSchema
);