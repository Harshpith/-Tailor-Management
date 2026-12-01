
import { generateBusinessReportCSV } from "../utils/reportAnalytics";
import { generateBusinessReportPDF } from "../utils/reportPdf";

export function useReportExport() {
  function handleExportCSV({
    monthlyReports,
    garmentPerformance,
    deliveryPerformance,
    reportOrders,
    businessInsights,
    appliedReportDateRange,
  }) {
    const csvContent = generateBusinessReportCSV({
      monthlyReports,
      garmentPerformance,
      deliveryPerformance,
      reportOrders,
      businessInsights,
      appliedReportDateRange,
    });

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = `tailor-business-report-${appliedReportDateRange.startDate}-to-${appliedReportDateRange.endDate}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(downloadUrl);
  }

  function handleExportPDF({
    reportOrders,
    reportCustomers,
    monthlyReports,
    businessInsights,
    appliedReportDateRange,
  }) {
    generateBusinessReportPDF({
      reportOrders,
      reportCustomers,
      monthlyReports,
      businessInsights,
      appliedReportDateRange,
    });
  }

  return {
    handleExportCSV,
    handleExportPDF,
  };
}
