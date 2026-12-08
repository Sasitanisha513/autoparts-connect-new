import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

import "./SupplierDashboard.css";
import SupplierSidebar from "../components/SupplierSidebar";

function SupplierDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
const navigate = useNavigate();
  const totalParts = products.length;

  const inStock = products.filter(
    (product) => Number(product.stock) > 10
  ).length;

  const lowStockProducts = products.filter((product) => {
    const stock = Number(product.stock);
    return stock > 0 && stock <= 10;
  });

  const lowStock = lowStockProducts.length;

  const outOfStock = products.filter(
    (product) => Number(product.stock) === 0
  ).length;

  const totalOrders = orders.length;

  useEffect(() => {
    const getDashboardData = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await axios.get(
          "http://localhost:5000/api/parts/my-products",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setProducts(
          Array.isArray(response.data) ? response.data : []
        );
      } catch (error) {
        console.log(
          "Dashboard data loading error:",
          error.response?.data || error
        );
      }
    };

    getDashboardData();
  }, []);

  useEffect(() => {
    const getOrders = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await axios.get(
  "http://localhost:5000/api/orders/vendor-orders",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setOrders(
          Array.isArray(response.data)
            ? response.data
            : response.data.orders || []
        );
      } catch (error) {
        console.error(
          "Orders loading error:",
          error.response?.data || error
        );
      }
    };

    getOrders();
  }, []);

  const inventoryItems = [
    {
      label: "In Stock",
      count: inStock,
      color: "green",
    },
    {
      label: "Low Stock",
      count: lowStock,
      color: "orange",
    },
    {
      label: "Out of Stock",
      count: outOfStock,
      color: "red",
    },
  ];

  const getStatusClass = (status) => {
    return String(status || "Pending")
      .toLowerCase()
      .replace(/\s+/g, "-");
  };
  const getProductImage = (product) => {
  const image =
    product.image ||
    product.imageUrl ||
    product.partImage ||
    product.images?.[0]?.url ||
    product.images?.[0] ||
    null;

  if (!image) return null;

  // Already a full URL
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  // Load uploaded images from backend
  return `http://localhost:5000/${image.replace(/^\/+/, "")}`;
};

  return (
   <div className="vendor-dashboard-container">
      <SupplierSidebar />

     <main className="vendor-dashboard-content">
        <div className="vendor-dashboard-header">
  <div>
    <h1>Vendor Dashboard</h1>
    <p>
      Welcome back! Here's an overview of your store.
    </p>
  </div>

  <div className="vendor-role-badge">
    Vendor
  </div>
</div>

        {/* SUMMARY CARDS */}

      <div className="vendor-summary-cards">

  <div className="vendor-summary-card">
    <div className="vendor-card-icon parts-icon">
      <span>▣</span>
    </div>
    <h2>{totalParts}</h2>
    <p>Total Parts Listed</p>
  </div>

  <div className="vendor-summary-card">
    <div className="vendor-card-icon stock-icon">
      <span>✓</span>
    </div>
    <h2>{inStock}</h2>
    <p>In Stock</p>
  </div>

  <div className="vendor-summary-card">
    <div className="vendor-card-icon low-icon">
      <span>⚠</span>
    </div>
    <h2>{lowStock}</h2>
    <p>Low Stock</p>
  </div>

  <div className="vendor-summary-card">
    <div className="vendor-card-icon out-icon">
      <span>!</span>
    </div>
    <h2>{outOfStock}</h2>
    <p>Out of Stock</p>
  </div>

  <div className="vendor-summary-card">
    <div className="vendor-card-icon orders-icon">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="27"
    height="27"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#ffffff"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
</div>
    <h2>{totalOrders}</h2>
    <p>Total Orders</p>
  </div>

</div>

        {/* INVENTORY STATUS AND QUICK ACTIONS */}

<div className="dashboard-top-grid">

  <section className="dashboard-section inventory-section">
    <div className="section-heading">
      <div>
        <h2>Inventory Status</h2>
        <p>Overview of your available spare parts</p>
      </div>

      <span className="section-tag">
        {totalParts} Products
      </span>
    </div>

    <div className="inventory-list">
      {inventoryItems.map((item) => {
        const percentage =
          totalParts > 0
            ? (item.count / totalParts) * 100
            : 0;

        return (
          <div className="inventory-item" key={item.label}>
            <div className="inventory-info">
              <span className={`inventory-dot ${item.color}`}></span>
              <span>{item.label}</span>
              <strong>{item.count}</strong>
            </div>

            <div className="inventory-progress">
              <div
                className={`inventory-progress-fill ${item.color}`}
                style={{ width: `${percentage}%` }}
              ></div>
            </div>
          </div>
        );
      })}
    </div>
  </section>

  {/* QUICK ACTIONS */}

  <section className="dashboard-section quick-actions-section">

    <div className="section-heading">
      <div>
        <h2>Quick Actions</h2>
        <p>Manage your store easily</p>
      </div>
    </div>

    <div className="quick-actions-list">

      <button
        className="quick-action-btn"
        onClick={() => navigate("/inventory")}
      >
        <span className="quick-action-icon add-product-icon">
          +
        </span>

        <span>
          <strong>Add New Product</strong>
          <small>Add spare parts to your store</small>
        </span>

        <span className="quick-action-arrow">›</span>
      </button>

      <button
        className="quick-action-btn"
        onClick={() => navigate("/orders")}
      >
        <span className="quick-action-icon view-orders-icon">
          ↗
        </span>

        <span>
          <strong>View Orders</strong>
          <small>Manage customer orders</small>
        </span>

        <span className="quick-action-arrow">›</span>
      </button>

    </div>

  </section>

</div>



        {/* RECENT ORDERS AND LOW STOCK */}

        <div className="dashboard-bottom-grid">
          <section className="dashboard-section recent-orders-section">
            <div className="section-heading">
              <div>
                <h2>Recent Orders</h2>
                <p>Latest orders from your customers</p>
              </div>
              <span className="section-tag">
                {totalOrders} Orders
              </span>
            </div>

            {orders.length > 0 ? (
              <div className="recent-orders-list">
                {orders.slice(0, 5).map((order, index) => (
                  <div
                    className="recent-order-item"
                    key={order._id || index}
                  >
                   <div className="order-icon">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="23"
    height="23"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#ffffff"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3Z" />
    <path d="M3.5 7.5V17L12 21l8.5-4V7.5" />
    <path d="M12 12v9" />
    <path d="m7.5 5.5 8.5 4.5" />
  </svg>
</div>

                    <div className="order-details">
                      <strong>
                        Order #{String(order._id || index + 1).slice(-6)}
                      </strong>
                      <span>
                        {order.items?.length || 0} Items
                      </span>
                    </div>

                    <span
                      className={`order-status ${getStatusClass(
                        order.status
                      )}`}
                    >
                      {order.status || "Pending"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="dashboard-empty">
                <span>📋</span>
                <h3>No Orders Yet</h3>
                <p>Your recent orders will appear here.</p>
              </div>
            )}
          </section>

          <section className="dashboard-section low-stock-section">
            <div className="section-heading">
              <div>
                <h2>Low Stock Alerts</h2>
                <p>Products that need restocking</p>
              </div>
              <span className="alert-count">
                {lowStock}
              </span>
            </div>

            {lowStockProducts.length > 0 ? (
              <div className="low-stock-list">
                {lowStockProducts.slice(0, 5).map((product, index) => (
                  <div
                    className="low-stock-item"
                    key={product._id || index}
                  >
                    <div className="low-stock-product-icon">
  {getProductImage(product) ? (
    <img
      src={getProductImage(product)}
      alt={product.partName || "Spare Part"}
      className="low-stock-product-image"
    />
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#ffffff"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3Z" />
      <path d="M3.5 7.5V17L12 21l8.5-4V7.5" />
      <path d="M12 12v9" />
    </svg>
  )}
</div>

                    <div className="low-stock-product-details">
                      <strong>
                        {product.partName || "Unnamed Part"}
                      </strong>
                      <span>
                        {product.stock} units remaining
                      </span>
                    </div>

                    <span className="stock-warning">
                      Low
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="dashboard-empty">
                <span>✓</span>
                <h3>All Good!</h3>
                <p>No low-stock products at the moment.</p>
              </div>
            )}

            {outOfStock > 0 && (
              <div className="out-stock-notice">
                ⚠ {outOfStock} product(s) are currently out of stock.
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default SupplierDashboard;
