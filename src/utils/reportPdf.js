
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { formatINR } from "./currencyUtils";

export function generateBusinessReportPDF({
  reportOrders,
  reportCustomers,
  monthlyReports,
  businessInsights,
  appliedReportDateRange,
}) {
  const doc = new jsPDF();
  const reportDate = new Date().toLocaleDateString("en-IN");

  // BUSINESS SUMMARY CALCULATIONS

  const pdfTotalOrders = reportOrders.length;

  const pdfTotalOrderValue = reportOrders.reduce(
    (total, order) =>
      total +
      Number(order.price || 0) * Number(order.quantity || 0),
    0
  );

  const pdfPendingOrders = reportOrders.filter(
    (order) => order.status === "Pending"
  ).length;

  const pdfDeliveredOrders = reportOrders.filter(
    (order) => order.status === "Delivered"
  ).length;

  // GARMENT PERFORMANCE

  const garmentSummary = [
    "Shirt",
    "Pant",
    "Shirt & Pant",
    "Other",
  ].map((garment) => {
    const matchingOrders = reportOrders.filter(
      (order) => order.garment === garment
    );

    return [
      garment,
      matchingOrders.length,
      formatINR(
        matchingOrders.reduce(
          (total, order) =>
            total +
            Number(order.price || 0) *
              Number(order.quantity || 0),
          0
        )
      ),
    ];
  });

  // ORDER DETAILS

  const orderRows = reportOrders.map((order) => [
    order.orderNumber || "—",
    order.customer?.name || order.customerName || "—",
    order.garment || "—",
    order.orderDate
      ? new Date(order.orderDate).toLocaleDateString("en-IN")
      : "—",
    order.deliveryDate
      ? new Date(order.deliveryDate).toLocaleDateString("en-IN")
      : "—",
    order.quantity || 0,
    formatINR(
      Number(order.price || 0) * Number(order.quantity || 0)
    ),
    order.status || "—",
  ]);

  // REPORT HEADING

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("THREAD & NEEDLE", 14, 20);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(
    "Tailor Management System - Business Report",
    14,
    28
  );
  doc.text(`Generated on: ${reportDate}`, 14, 35);
  doc.text(
    `Report period: ${appliedReportDateRange.startDate} to ${appliedReportDateRange.endDate}`,
    14,
    42
  );

  // BUSINESS SUMMARY

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Business Summary", 14, 53);

  autoTable(doc, {
    startY: 58,
    head: [["Business Metric", "Value"]],
    body: [
      ["New Customers", reportCustomers.length],
      ["Total Orders", pdfTotalOrders],
      ["Total Order Value", formatINR(pdfTotalOrderValue)],
      ["Pending Orders", pdfPendingOrders],
      ["Delivered Orders", pdfDeliveredOrders],
    ],
    theme: "grid",
    headStyles: { fillColor: [91, 75, 57] },
  });

  // MONTHLY PERFORMANCE

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 12,
    head: [["Month", "Orders", "Order Value", "New Customers"]],
    body: monthlyReports.map((month) => [
      month.label,
      month.orderCount,
      formatINR(month.orderValue),
      month.customerCount,
    ]),
    theme: "grid",
    headStyles: { fillColor: [91, 75, 57] },
  });

  // GARMENT PERFORMANCE

  doc.addPage();
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Garment Performance", 14, 20);

  autoTable(doc, {
    startY: 26,
    head: [["Garment", "Number of Orders", "Order Value"]],
    body: garmentSummary,
    theme: "grid",
    headStyles: { fillColor: [91, 75, 57] },
  });

  // ORDER DETAILS

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Order Details", 14, doc.lastAutoTable.finalY + 16);

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 21,
    head: [[
      "Order ID",
      "Customer",
      "Garment",
      "Order Date",
      "Delivery",
      "Qty",
      "Value",
      "Status",
    ]],
    body: orderRows.length
      ? orderRows
      : [["No orders found", "", "", "", "", "", "", ""]],
    theme: "grid",
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [91, 75, 57] },
  });

  // BUSINESS INSIGHTS

  doc.addPage();
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Business Insights", 14, 20);

  const insightRows = businessInsights.length
    ? businessInsights.map((insight) => [insight])
    : [["No business insights available"]];

  autoTable(doc, {
    startY: 26,
    head: [["Insight"]],
    body: insightRows,
    theme: "grid",
    headStyles: { fillColor: [91, 75, 57] },
  });

  // PAGE NUMBERS

  const pageCount = doc.internal.getNumberOfPages();

  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");

    doc.text(
      `THREAD & NEEDLE | Page ${page} of ${pageCount}`,
      14,
      doc.internal.pageSize.height - 10
    );
  }

  // DOWNLOAD PDF

  doc.save(
    `tailor-business-report-${appliedReportDateRange.startDate}-to-${appliedReportDateRange.endDate}.pdf`
  );
}
