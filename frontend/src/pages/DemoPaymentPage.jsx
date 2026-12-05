
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { toast } from "react-toastify";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "./DemoPaymentPage.css";

const DemoPaymentPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const order = location.state?.order;
  const [loading, setLoading] = useState(false);

  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");

  if (!order) {
    return (
      <>
        <Header />
        <main className="demo-payment-page">
          <h2>Order details not found</h2>
          <button onClick={() => navigate("/checkout")}>
            Back to Checkout
          </button>
        </main>
        <Footer />
      </>
    );
  }

  const handleCardNumber = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    setCardNumber(digits.replace(/(.{4})/g, "$1 ").trim());
  };

  const handleExpiry = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);

    if (digits.length >= 3) {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setExpiry(digits);
    }
  };

  const processPayment = async (result) => {
    try {
      setLoading(true);

      const response = await fetch(
        `http://localhost:5000/api/orders/${order._id}/demo-payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ result }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Payment processing failed.");
      }

      const token = localStorage.getItem("token");

      if (!token) {
        const guestOrders = JSON.parse(
          localStorage.getItem("guestOrders") || "[]"
        );

        const updatedOrders = guestOrders.map((item) =>
          item._id === order._id ? data.order : item
        );

        localStorage.setItem(
          "guestOrders",
          JSON.stringify(updatedOrders)
        );
      }

      if (result === "success") {
toast.success("Payment successful!");
        navigate("/order-success", {
          state: { order: data.order },
        });
      } else {
        toast.error("payment failed.");

        navigate("/order-success", {
          state: { order: data.order },
        });
      }
    } catch (error) {
      console.error("Payment error:", error);
      toast.error(error.message || "Unable to process payment.");
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = (e) => {
    e.preventDefault();

    if (!cardName.trim()) {
      toast.error("Please enter cardholder name.");
      return;
    }

    const number = cardNumber.replace(/\s/g, "");

    if (!/^\d{16}$/.test(number)) {
      toast.error("Please enter a valid 16-digit demo card number.");
      return;
    }

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      toast.error("Please enter expiry date in MM/YY format.");
      return;
    }

    const [month, year] = expiry.split("/").map(Number);
    const currentDate = new Date();
    const expiryDate = new Date(2000 + year, month);

    if (expiryDate <= currentDate) {
      toast.error("Card expiry date must be in the future.");
      return;
    }

    if (!/^\d{3,4}$/.test(cvv)) {
      toast.error("Please enter a valid CVV.");
      return;
    }

    // Demo-only test card:
    // 4242 4242 4242 4242 = success
    // 4000 0000 0000 0002 = failure
    if (number === "4242424242424242") {
      processPayment("success");
    } else if (number === "4000000000000002") {
      processPayment("failed");
    } else {
  toast.error("Invalid card number. Please check and try again.");
}
  };

  return (
    <>
      <Header />

      <main className="demo-payment-page">
        <div className="demo-payment-card">

          <div className="demo-payment-icon">
            <span>🔒</span>
          </div>

          <h1>Online Payment</h1>

          <p className="demo-payment-subtitle">
            AutoParts Connect - Demo Payment Gateway
          </p>

          <div className="demo-payment-amount">
            <span>Total Amount</span>
            <h2>
              LKR{" "}
              {Number(order.totalAmount).toLocaleString("en-US", {
                minimumFractionDigits: 2,
              })}
            </h2>
          </div>

          <div className="demo-payment-details">
            <p><strong>Order ID:</strong> {order._id}</p>
            <p><strong>Customer:</strong> {order.customerName}</p>
            <p><strong>Payment Method:</strong> Online Payment</p>
            <p><strong>Payment Status:</strong> Pending</p>
          </div>

          

          <form className="demo-card-form" onSubmit={handlePayNow}>

            <h3>Card Details</h3>

            <label>Cardholder Name</label>
            <input
              type="text"
              placeholder="Enter cardholder name"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              autoComplete="off"
            />

            <label>Card Number</label>
            <input
              type="text"
              placeholder="XXXX XXXX XXXX XXXX"
              value={cardNumber}
              onChange={(e) => handleCardNumber(e.target.value)}
              inputMode="numeric"
              autoComplete="off"
            />

            <div className="demo-card-row">
              <div>
                <label>Expiry Date</label>
                <input
                  type="text"
                  placeholder="MM/YY"
                  value={expiry}
                  onChange={(e) => handleExpiry(e.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                />
              </div>

              <div>
                <label>CVV</label>
                <input
                  type="password"
                  placeholder="XXX"
                  value={cvv}
                  onChange={(e) =>
                    setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  inputMode="numeric"
                  autoComplete="off"
                />
              </div>
            </div>

            <button
              type="submit"
              className="demo-pay-btn"
              disabled={loading}
            >
              {loading ? "Processing Payment..." : "Pay Now"}
            </button>

            <button
              type="button"
              className="demo-cancel-btn"
              disabled={loading}
              onClick={() => navigate("/checkout")}
            >
              Cancel Payment
            </button>

          </form>

          

        </div>
      </main>

      <Footer />
    </>
  );
};

export default DemoPaymentPage;
