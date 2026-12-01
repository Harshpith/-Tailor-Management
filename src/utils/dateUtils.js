
export function getDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getDefaultReportRange() {
  const endDate = new Date();

  const startDate = new Date(
    endDate.getFullYear(),
    endDate.getMonth() - 5,
    1
  );

  return {
    startDate: getDateInputValue(startDate),
    endDate: getDateInputValue(endDate),
  };
}

export function getDashboardGreeting(date = new Date()) {
  const currentHour = date.getHours();

  const greeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 17
        ? "Good afternoon"
        : "Good evening";

  const formattedDate = date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const formattedDay = date
    .toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    })
    .toUpperCase();

  return {
    greeting,
    formattedDate,
    formattedDay,
  };
}
