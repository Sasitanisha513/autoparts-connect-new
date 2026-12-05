
const mongoose = require("mongoose");
const Part = require("./models/Part");
const User = require("./models/User");

const normalize = (value) =>
  String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

async function fixVendors() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/autoparts");

    const vendors = await User.find({ role: "vendor" });

    console.log("Vendor accounts found:", vendors.length);

    const vendor = vendors.find((v) =>
      normalize(v.name) === "abc auto parts" &&
      normalize(v.status) === "active" &&
      normalize(v.approvalStatus) === "approved"
    );

    if (!vendor) {
      console.log("ABC Auto Parts vendor could not be verified.");
      return;
    }

    console.log("Verified vendor:", vendor.name, vendor.email);

    const parts = await Part.find({
      vendorId: null,
      supplier: { $regex: "^ABC Auto Parts$", $options: "i" }
    });

    console.log("Matching unassigned products:", parts.length);

    for (const part of parts) {
      part.vendorId = vendor._id;
      await part.save();

      console.log("UPDATED:", part.partName);
    }

    console.log("\nSuccessfully updated:", parts.length);

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

fixVendors();
