import { useEffect, useState } from "react";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

import { Bar } from "react-chartjs-2";
import "./Reports.css";
import AdminSidebar from "../../components/admin/AdminSidebar";
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

function Reports() {
  const [dashboardData, setDashboardData] = useState({
  totalCustomers: 0,
  totalVendors: 0,
  totalVehicles: 0,
  totalParts: 0,
  totalOrders: 0,
  totalRevenue: 0,
});
const [monthlyData, setMonthlyData] = useState({
  labels: [],
  data: [],
});

const [recentOrders, setRecentOrders] = useState([]);
const [statusSummary, setStatusSummary] = useState([]);

useEffect(() => {
  fetchDashboardData();
  fetchMonthlyOrders();
  fetchRecentOrders();
  fetchStatusSummary();
}, []);

const fetchStatusSummary = async () => {
  try {
    const response = await axios.get(
      "http://localhost:5000/api/orders/status-summary"
    );

    setStatusSummary(response.data);
  } catch (error) {
    console.error("Error loading order status:", error);
  }
};

const fetchRecentOrders = async () => {
  try {
    const response = await axios.get(
      "http://localhost:5000/api/orders"
    );

    setRecentOrders(response.data);
  } catch (error) {
    console.error("Error loading recent orders:", error);
  }
};

const fetchMonthlyOrders = async () => {
  try {
    const response = await axios.get(
      "http://localhost:5000/api/admin/monthly-orders"
    );
console.log(response.data);
    setMonthlyData(response.data);
  } catch (error) {
    console.error("Error loading monthly orders:", error);
  }
};

const chartData = {
  labels: monthlyData.labels,
  datasets: [
    {
      label: "Orders",
      data: monthlyData.data,
      backgroundColor: "#f59e0b",
      borderRadius: 6,
    },
  ],
};

const chartOptions = {
  responsive: true,
  plugins: {
    legend: {
      display: false,
    },
  },
};

const fetchDashboardData = async () => {
  try {
    const response = await axios.get(
      "http://localhost:5000/api/admin/dashboard"
    );

    setDashboardData(response.data);
  } catch (error) {
    console.error("Error loading dashboard data:", error);
  }
};

const exportPDF = () => {
  const doc = new jsPDF();
  const generatedDate = new Date().toLocaleDateString("en-GB");

  const formatMoney = (amount) =>
    `LKR ${Number(amount || 0).toLocaleString("en-US")}`;

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    return isNaN(parsedDate.getTime())
      ? "N/A"
      : parsedDate.toLocaleDateString("en-GB");
  };

  const totalUsers =
    Number(dashboardData.totalCustomers || 0) +
    Number(dashboardData.totalVendors || 0);

  const completedOrders = recentOrders.filter(
    (order) => order.status === "Completed"
  );

  const completedRevenue = completedOrders.reduce(
    (total, order) => total + Number(order.totalAmount || 0),
    0
  );

  const statuses = [
    "Pending",
    "Processing",
    "Ready for Pickup",
    "Completed",
    "Cancelled",
  ];

  const statusCounts = statuses.map((status) => {
    const found = statusSummary.find(
      (item) => item._id === status
    );

    return [
      status,
      found ? found.count : 0,
    ];
  });

  // REPORT HEADER
  doc.setFillColor(20, 27, 51);
  doc.rect(0, 0, 210, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(21);
  doc.setFont("helvetica", "bold");
  doc.text("AutoParts Connect", 14, 17);

  doc.setFontSize(14);
  doc.text("Reports & Analytics", 14, 27);

  doc.setFontSize(9);
  doc.text(`Generated Date: ${generatedDate}`, 145, 27);

  // BUSINESS SUMMARY
  doc.setTextColor(30, 40, 60);
  doc.setFontSize(15);
  doc.setFont("helvetica", "bold");
  doc.text("1. Business Summary", 14, 51);

  autoTable(doc, {
    startY: 57,
    head: [["Metric", "Value"]],
    body: [
      ["Total Users", totalUsers.toLocaleString("en-US")],
      ["Total Parts", Number(dashboardData.totalParts || 0).toLocaleString("en-US")],
      ["Total Orders", Number(dashboardData.totalOrders || 0).toLocaleString("en-US")],
      ["Total Revenue", formatMoney(dashboardData.totalRevenue)],
    ],
    theme: "grid",
    headStyles: {
      fillColor: [245, 158, 11],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
  });

  // MONTHLY SALES / ORDER ANALYSIS
  let currentY = doc.lastAutoTable.finalY + 13;

  doc.setFontSize(15);
  doc.setTextColor(30, 40, 60);
  doc.text("2. Monthly Sales Analysis", 14, currentY);

  currentY += 7;

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(
    "Monthly order trend based on the currently available monthly data.",
    14,
    currentY
  );

  currentY += 5;

  // Add the existing monthly chart to PDF
  const chartCanvas = document.querySelector(
    ".report-card canvas"
  );

  if (chartCanvas) {
    try {
      const chartImage = chartCanvas.toDataURL("image/png", 1.0);

      doc.addImage(
        chartImage,
        "PNG",
        14,
        currentY,
        180,
        75
      );

      currentY += 82;
    } catch (error) {
      console.error("Chart image export error:", error);
    }
  }

  autoTable(doc, {
    startY: currentY,
    head: [["Month", "Number of Orders"]],
    body: monthlyData.labels.map((month, index) => [
      month,
      Number(monthlyData.data[index] || 0),
    ]),
    theme: "striped",
    headStyles: {
      fillColor: [20, 27, 51],
      textColor: 255,
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
  });

  // ORDER STATUS SUMMARY
  currentY = doc.lastAutoTable.finalY + 13;

  if (currentY > 240) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFontSize(15);
  doc.setFont("helvetica", "bold");
  doc.text("3. Order Status Summary", 14, currentY);

  autoTable(doc, {
    startY: currentY + 6,
    head: [["Order Status", "Number of Orders"]],
    body: statusCounts,
    theme: "grid",
    headStyles: {
      fillColor: [245, 158, 11],
      textColor: 255,
    },
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
  });

  // DETAILED ORDER REPORT
  doc.addPage();

  doc.setFontSize(16);
  doc.setTextColor(30, 40, 60);
  doc.setFont("helvetica", "bold");
  doc.text("4. Detailed Order Report", 14, 20);

  autoTable(doc, {
    startY: 28,
    head: [[
      "Order ID",
      "Customer Name",
      "Order Date",
      "Payment Method",
      "Status",
      "Total (LKR)",
    ]],
    body: recentOrders.map((order) => [
      String(order._id || "").slice(-6).toUpperCase(),
      order.customerName || "N/A",
      formatDate(order.createdAt),
      order.paymentMethod || "N/A",
      order.status || "Pending",
      Number(order.totalAmount || 0).toLocaleString("en-US"),
    ]),
    theme: "striped",
    headStyles: {
      fillColor: [20, 27, 51],
      textColor: 255,
      fontSize: 8,
    },
    styles: {
      fontSize: 7,
      cellPadding: 3,
      overflow: "linebreak",
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 38 },
      2: { cellWidth: 24 },
      3: { cellWidth: 27 },
      4: { cellWidth: 30 },
      5: { cellWidth: 32 },
    },
  });

  // REVENUE SUMMARY
  currentY = doc.lastAutoTable.finalY + 15;

  if (currentY > 260) {
    doc.addPage();
    currentY = 25;
  }

  doc.setFontSize(15);
  doc.setTextColor(30, 40, 60);
  doc.setFont("helvetica", "bold");
  doc.text("5. Revenue Summary", 14, currentY);

  autoTable(doc, {
    startY: currentY + 7,
    head: [["Revenue Description", "Amount"]],
    body: [
      ["Revenue from Completed Orders", formatMoney(completedRevenue)],
      ["Number of Completed Orders", completedOrders.length.toString()],
    ],
    theme: "grid",
    headStyles: {
      fillColor: [245, 158, 11],
      textColor: 255,
    },
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
  });

  // FOOTER ON ALL PAGES
  const pageCount = doc.internal.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);

    doc.text(
      `AutoParts Connect | Page ${i} of ${pageCount}`,
      105,
      290,
      { align: "center" }
    );
  }

  doc.save("AutoParts_Connect_Report.pdf");
};


const exportExcel = () => {
  const workbook = XLSX.utils.book_new();

  const generatedDate = new Date().toLocaleDateString("en-GB");

  const totalUsers =
    Number(dashboardData.totalCustomers || 0) +
    Number(dashboardData.totalVendors || 0);

  const completedOrders = recentOrders.filter(
    (order) => order.status === "Completed"
  );

  const completedRevenue = completedOrders.reduce(
    (total, order) =>
      total + Number(order.totalAmount || 0),
    0
  );

  // 1. BUSINESS SUMMARY
  const summaryData = [
    ["AutoParts Connect - Reports & Analytics"],
    ["Generated Date", generatedDate],
    [],
    ["Metric", "Value"],
    ["Total Users", totalUsers],
    ["Total Parts", dashboardData.totalParts || 0],
    ["Total Orders", dashboardData.totalOrders || 0],
    ["Total Revenue (LKR)", dashboardData.totalRevenue || 0],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet["!cols"] = [{ wch: 30 }, { wch: 25 }];

  XLSX.utils.book_append_sheet(
    workbook,
    summarySheet,
    "Business Summary"
  );

  // 2. MONTHLY SALES
  const monthlySalesData = [
    ["Monthly Sales Analysis"],
    ["Year", monthlyData.year || new Date().getFullYear()],
    [],
    ["Month", "Sales Revenue (LKR)"],
    ...monthlyData.labels.map((month, index) => [
      month,
      Number(monthlyData.data[index] || 0),
    ]),
  ];

  const monthlySheet = XLSX.utils.aoa_to_sheet(monthlySalesData);
  monthlySheet["!cols"] = [{ wch: 20 }, { wch: 25 }];

  XLSX.utils.book_append_sheet(
    workbook,
    monthlySheet,
    "Monthly Sales"
  );

  // 3. ORDER STATUS SUMMARY
  const statuses = [
    "Pending",
    "Processing",
    "Ready for Pickup",
    "Completed",
    "Cancelled",
  ];

  const statusData = [
    ["Order Status Summary"],
    [],
    ["Status", "Number of Orders"],
    ...statuses.map((status) => {
      const found = statusSummary.find(
        (item) => item._id === status
      );

      return [status, found ? found.count : 0];
    }),
  ];

  const statusSheet = XLSX.utils.aoa_to_sheet(statusData);
  statusSheet["!cols"] = [{ wch: 25 }, { wch: 22 }];

  XLSX.utils.book_append_sheet(
    workbook,
    statusSheet,
    "Order Status"
  );

  // 4. DETAILED ORDER REPORT
  const orderData = [
    [
      "Order ID",
      "Customer Name",
      "Order Date",
      "Payment Method",
      "Status",
      "Total Amount (LKR)",
    ],
    ...recentOrders.map((order) => [
      String(order._id || "").slice(-6).toUpperCase(),
      order.customerName || "N/A",
      order.createdAt
        ? new Date(order.createdAt).toLocaleDateString("en-GB")
        : "N/A",
      order.paymentMethod || "N/A",
      order.status || "Pending",
      Number(order.totalAmount || 0),
    ]),
  ];

  const ordersSheet = XLSX.utils.aoa_to_sheet(orderData);
  ordersSheet["!cols"] = [
    { wch: 15 },
    { wch: 25 },
    { wch: 18 },
    { wch: 20 },
    { wch: 22 },
    { wch: 23 },
  ];

  XLSX.utils.book_append_sheet(
    workbook,
    ordersSheet,
    "Detailed Orders"
  );

  // 5. REVENUE SUMMARY
  const revenueData = [
    ["Revenue Summary"],
    [],
    ["Description", "Value"],
    ["Revenue from Completed Orders (LKR)", completedRevenue],
    ["Number of Completed Orders", completedOrders.length],
  ];

  const revenueSheet = XLSX.utils.aoa_to_sheet(revenueData);
  revenueSheet["!cols"] = [{ wch: 42 }, { wch: 25 }];

  XLSX.utils.book_append_sheet(
    workbook,
    revenueSheet,
    "Revenue Summary"
  );

  // EXPORT EXCEL FILE
  XLSX.writeFile(
    workbook,
    "AutoParts_Connect_Report.xlsx"
  );
};


  return (

    <div className="reports-page">

      <AdminSidebar />

      <div className="reports-content">

        {/* Header */}

     <div className="reports-header">

  <div>
    <h1>Reports & Analytics</h1>
    <p>Monitor system performance and business insights.</p>
  </div>

  <div className="export-buttons">
   <button
  className="pdf-btn"
  onClick={exportPDF}
>
  📄 Export PDF
</button>

<button
  className="excel-btn"
  onClick={exportExcel}
>
  📊 Export Excel
</button>
  </div>

</div>
{/* Statistics Cards */}

<div className="stats-grid">

  <div className="stat-card">

    <span className="stat-icon">👥</span>

    <h4>Total Users</h4>

  <h2>{dashboardData.totalCustomers + dashboardData.totalVendors}</h2>

  </div>

  <div className="stat-card">

    <span className="stat-icon">🚗</span>

   <h4>Total Parts</h4>

  <h2>{dashboardData.totalParts}</h2>

  </div>

  <div className="stat-card">

    <span className="stat-icon">📦</span>

    <h4>Total Orders</h4>
<h2>{dashboardData.totalOrders}</h2>

  </div>

  <div className="stat-card">

    <span className="stat-icon">💰</span>

    <h4>Total Revenue</h4>

  <h2>LKR {dashboardData.totalRevenue.toLocaleString()}</h2>

  </div>

</div>
{/* ================= REPORT SECTIONS ================= */}

<div className="reports-grid">

  {/* Monthly Sales */}

  <div className="report-card">

    <h2>Monthly Sales</h2>

   <Bar
  data={chartData}
  options={chartOptions}
/>

  </div>

  {/* Order Status */}

  <div className="report-card">

    <h2>Order Status</h2>

   <div className="status-list">
  {statusSummary.map((status) => (
    <div className="status-item" key={status._id}>
      <span>{status._id}</span>
      <strong>{status.count}</strong>
    </div>
  ))}
</div>

  </div>

</div>
{/* ================= BOTTOM SECTION ================= */}

<div className="bottom-grid">

  {/* Recent Orders */}

  <div className="report-card">

    <h2>Recent Orders</h2>

    <table className="recent-table">

      <thead>

        <tr>
          <th>Order</th>
          <th>Customer</th>
          <th>Status</th>
        </tr>

      </thead>

    <tbody>
  {recentOrders.slice(0, 5).map((order) => (
    <tr key={order._id}>
      <td>{order._id.slice(-6).toUpperCase()}</td>

      <td>{order.customerName}</td>

      <td>
        <span
          className={
            order.status === "Completed"
              ? "delivered"
              : order.status === "Pending"
              ? "pending"
              : "pickup"
          }
        >
          {order.status}
        </span>
      </td>
    </tr>
  ))}
</tbody>

    </table>

  </div>



</div>
      </div>

    </div>

  );

}

export default Reports;