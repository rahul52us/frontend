/** The same product in two sizes or colours is two separate cart lines. */
export const getVariantKey = (variant: any): string => {
  if (!variant) return "";
  if (typeof variant !== "object") return String(variant).trim();
  return Object.entries(variant)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
    .map(([name, value]) => `${name.trim().toLowerCase()}:${String(value).trim()}`)
    .sort()
    .join("|");
};

export const getCartProductId = (product: any): string => String(product?._id || product?.id || "");

export const getCartLineKey = (product: any): string => {
  const variantKey = getVariantKey(product?.variant);
  return variantKey ? `${getCartProductId(product)}::${variantKey}` : getCartProductId(product);
};

/** "Red, XL" */
export const getVariantLabel = (variant: any): string => {
  if (!variant) return "";
  if (typeof variant !== "object") return String(variant);
  return Object.values(variant)
    .filter((value) => typeof value === "string" || typeof value === "number")
    .map((value) => String(value).trim())
    .filter(Boolean)
    .join(", ");
};
