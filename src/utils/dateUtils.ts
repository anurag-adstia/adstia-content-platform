export const formatDateToEST = (dateString: string | undefined): string => {
  if (!dateString) return "";

  // Storyblok's '2025-12-25 00:00' format needs conversion to standard ISO if it's not already.
  // Replacing space with 'T' and adding 'Z' if it's missing to treat it as UTC.
  let normalizedDateString = dateString.trim();
  if (normalizedDateString.includes(" ") && !normalizedDateString.includes("T")) {
    normalizedDateString = normalizedDateString.split(" ").join("T") + ":00Z";
  }

  const date = new Date(normalizedDateString);

  if (isNaN(date.getTime())) return "";

  // Convert to EST (Eastern Standard Time)
  // Note: 'America/New_York' handles both EST and EDT automatically
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: true,
  }).format(date);
};
