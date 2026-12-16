export const coin = (value) => Number(value || 0).toLocaleString("en-US");

export const signedCoin = (value) => {
  const amount = Number(value || 0);
  return `${amount > 0 ? "+" : ""}${amount.toLocaleString("en-US")}`;
};

export const formatStamp = (value) =>
  value
    ? `${new Date(value).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/New_York",
      })} ET`
    : "—";

export const formatDay = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "America/New_York",
      })
    : "—";

export const dayKey = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-CA", { timeZone: "America/New_York" })
    : "";