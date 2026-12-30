const normalizeDigits = (value: string) => value.replace(/\D/g, "");

export const createCompanyCode = (name: string, phone: string, attempt = 0) => {
  const alpha = name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "SHOP";
  const phoneSuffix = normalizeDigits(phone).slice(-4) || "0000";
  if (attempt === 0) return `${alpha}${phoneSuffix}`;
  // Codes hold 10 characters, so a retry shortens the name to make room for a new ending
  const retrySuffix = Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, "0");
  return `${alpha.slice(0, 4)}${phoneSuffix}${retrySuffix}`;
};
