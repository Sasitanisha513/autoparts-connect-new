
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Vendor approval email
const sendApprovalEmail = async (vendorEmail, vendorName) => {
  const mailOptions = {
    from: `"AutoParts Connect" <${process.env.EMAIL_USER}>`,
    to: vendorEmail,
    subject: "Your Vendor Account Has Been Approved",
    html: `
      <h2>Congratulations, ${vendorName}!</h2>
      <p>Your vendor account has been approved by the AutoParts Connect administrator.</p>
      <p>You can now log in and manage your products and orders.</p>
      <p>Thank you for joining AutoParts Connect!</p>
      <br/>
      <strong>AutoParts Connect Team</strong>
    `,
  };

  return await transporter.sendMail(mailOptions);
};

// Customer order status email
const sendOrderStatusEmail = async (order, status) => {
  const statusMessages = {
    Pending: {
      subject: "Your Order Has Been Placed",
      message: "Your order has been placed successfully and is waiting for confirmation.",
    },
    Processing: {
      subject: "Your Order Is Being Processed",
      message: "Your order is now being processed by our team.",
    },
    "Ready for Pickup": {
      subject: "Your Order Is Ready for Pickup",
      message: "Good news! Your order is ready for pickup.",
    },
    Completed: {
      subject: "Your Order Has Been Completed",
      message: "Your order has been successfully completed. Thank you for shopping with us!",
    },
    Cancelled: {
      subject: "Your Order Has Been Cancelled",
      message: "Your order has been cancelled.",
    },
  };

  const statusInfo = statusMessages[status];

  if (!statusInfo) {
    throw new Error("Invalid order status");
  }

  const mailOptions = {
    from: `"AutoParts Connect" <${process.env.EMAIL_USER}>`,
    to: order.customerEmail,
    subject: statusInfo.subject,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
       <h2>Hello ${order.customerName || "Customer"},</h2>
        <p>${statusInfo.message}</p>
        <h3>Order Details</h3>
        <p><strong>Order ID:</strong> ${order._id}</p>
        <p><strong>Order Status:</strong> ${status}</p>
        <p><strong>Total Amount:</strong> Rs. ${order.totalAmount}</p>
        <p>Thank you for choosing AutoParts Connect.</p>
        <br/>
        <strong>AutoParts Connect Team</strong>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};

// Verify Gmail connection
const verifyEmailConnection = async () => {
  return await transporter.verify();
};

// Export functions
module.exports = {
  sendApprovalEmail,
  sendOrderStatusEmail,
  verifyEmailConnection,
};
