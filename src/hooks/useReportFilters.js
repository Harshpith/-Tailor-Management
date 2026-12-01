
import { useState, useCallback } from "react";
import { getDefaultReportRange } from "../utils/dateUtils";

export function useReportFilters() {
  const [reportDateRange, setReportDateRange] = useState(
    () => getDefaultReportRange()
  );

  const [appliedReportDateRange, setAppliedReportDateRange] = useState(
    () => getDefaultReportRange()
  );

  const [reportRangeError, setReportRangeError] = useState("");

  // APPLY REPORT DATE RANGE
  const handleApplyReportRange = useCallback(() => {
    const start = new Date(
      `${reportDateRange.startDate}T00:00:00`
    );

    const end = new Date(
      `${reportDateRange.endDate}T23:59:59.999`
    );

    if (
      !reportDateRange.startDate ||
      !reportDateRange.endDate ||
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start > end
    ) {
      setReportRangeError(
        "Please choose a valid date range. The start date must be on or before the end date."
      );
      return;
    }

    setAppliedReportDateRange({ ...reportDateRange });
    setReportRangeError("");
  }, [reportDateRange]);

  // RESET REPORT DATE RANGE
  const handleResetReportRange = useCallback(() => {
    const defaultRange = getDefaultReportRange();

    setReportDateRange(defaultRange);
    setAppliedReportDateRange(defaultRange);
    setReportRangeError("");
  }, []);

  return {
    reportDateRange,
    setReportDateRange,
    appliedReportDateRange,
    reportRangeError,
    handleApplyReportRange,
    setReportRangeError, 
    handleResetReportRange,
  };
}
