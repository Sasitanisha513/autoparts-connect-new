
import { Link, useLocation } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "./OrderSuccessPage.css";

function OrderSuccessPage() {
  const location = useLocation();

  const order = location.state?.order;

  const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <>
      <Header />

      <div className="success-page">
        <div className="success-card">
          <div className="success-icon">✔</div>

          <h1>Order Placed Successfully!</h1>

          <p>
            Thank you for shopping with
            <strong> AutoParts Connect.</strong>
          </p>

          {order ? (
            <div className="success-details">
              <h3>Order Details</h3>

              <p>
                <strong>Order ID:</strong>{" "}
                #{String(order._id).slice(-6).toUpperCase()}
              </p>

              <p>
                <strong>Customer:</strong> {order.customerName}
              </p>

              <p>
                <strong>Email:</strong> {order.customerEmail}
              </p>

              <p>
                <strong>Phone:</strong> {order.customerPhone}
              </p>

              <p>
                <strong>Address:</strong> {order.address}
              </p>

              <p>
                <strong>Payment:</strong> {order.paymentMethod}
              </p>

              <p>
                <strong>Status:</strong> {order.status}
              </p>

              <h3>Products</h3>

              {(order.items || []).map((item, index) => (
                <p key={item._id || index}>
                  {item.partName} × {item.quantity} -
                  LKR {formatMoney(item.price * item.quantity)}
                </p>
              ))}

              <h3>
                Total: LKR {formatMoney(order.totalAmount)}
              </h3>
            </div>
          ) : (
            <p>Order details are not available. Please check your orders.</p>
          )}

          <div className="success-buttons">
            <Link to="/my-orders" className="primary-btn">
              View My Orders
            </Link>

            <Link to="/parts" className="secondary-btn">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default OrderSuccessPage;
