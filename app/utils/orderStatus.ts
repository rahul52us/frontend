export const ORDER_STATUS_ALIAS_MAP: Record<string, string> = {
  pending: "created",
  confirmed: "created",
  "in-progress": "processing",
};

export const ORDER_ITEM_STATUS_ALIAS_MAP: Record<string, string> = {
  pending: "processing",
  "in-progress": "processing",
};

export const ORDER_STATUS_META: Record<
  string,
  { label: string; colorScheme: string; dot: string }
> = {
  initialized: { label: "Draft", colorScheme: "gray", dot: "gray.500" },
  created: { label: "Placed", colorScheme: "blue", dot: "blue.500" },
  processing: { label: "Processing", colorScheme: "orange", dot: "orange.500" },
  ready_to_ship: { label: "Ready to Ship", colorScheme: "cyan", dot: "cyan.500" },
  shipped: { label: "Shipped", colorScheme: "purple", dot: "purple.500" },
  out_for_delivery: { label: "Out for Delivery", colorScheme: "teal", dot: "teal.500" },
  delivered: { label: "Delivered", colorScheme: "green", dot: "green.500" },
  cancelled: { label: "Cancelled", colorScheme: "red", dot: "red.500" },
  rto_initiated: { label: "RTO Initiated", colorScheme: "red", dot: "red.400" },
  rto_delivered: { label: "RTO Returned", colorScheme: "red", dot: "red.600" },
  return_requested: { label: "Return Requested", colorScheme: "yellow", dot: "yellow.500" },
  return_approved: { label: "Return Approved", colorScheme: "orange", dot: "orange.500" },
  return_rejected: { label: "Return Rejected", colorScheme: "red", dot: "red.500" },
  return_picked_up: { label: "Return Picked Up", colorScheme: "purple", dot: "purple.500" },
  returned: { label: "Returned", colorScheme: "gray", dot: "gray.500" },
};

export const BUYER_CANCELLABLE_STATUSES = [
  "initialized",
  "pending",
  "created",
  "confirmed",
  "processing",
  "in-progress",
  "ready_to_ship",
] as const;

export const ALLOWED_ORDER_TRANSITIONS: Record<string, string[]> = {
  initialized: ["created", "cancelled"],
  pending: ["created", "processing", "cancelled"],
  created: ["processing", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready_to_ship", "cancelled"],
  "in-progress": ["ready_to_ship", "cancelled"],
  ready_to_ship: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "rto_initiated"],
  out_for_delivery: ["delivered", "rto_initiated"],
  delivered: ["return_requested"],
  return_requested: ["return_approved", "return_rejected"],
  return_approved: ["return_picked_up"],
  return_picked_up: ["returned"],
  rto_initiated: ["rto_delivered"],
  cancelled: [],
  returned: [],
  rto_delivered: [],
  return_rejected: [],
};

/** Store pickup has no courier leg: a ready order is handed over at the counter. */
const isPickupHandover = (from: string, to: string, fulfillmentMode?: string) =>
  fulfillmentMode === "pickup" && from === "ready_to_ship" && to === "delivered";

export const canTransitionOrderStatus = (
  fromStatus?: string,
  toStatus?: string,
  fulfillmentMode?: string
): boolean => {
  const from = String(fromStatus || "").trim().toLowerCase();
  const to = String(toStatus || "").trim().toLowerCase();
  if (isPickupHandover(from, to, fulfillmentMode)) return true;
  const allowed = ALLOWED_ORDER_TRANSITIONS[from];
  return Boolean(allowed && allowed.includes(to));
};

export const getPaymentStatusMeta = (paymentStatus?: string) => {
  switch (String(paymentStatus || "").toLowerCase()) {
    case "paid":
      return { label: "Paid", colorScheme: "green" };
    case "refund_initiated":
      return { label: "Refund Initiated", colorScheme: "orange" };
    case "refunded":
      return { label: "Refunded", colorScheme: "teal" };
    case "failed":
      return { label: "Failed", colorScheme: "red" };
    default:
      return { label: "Pending", colorScheme: "yellow" };
  }
};

export const COMPANY_ORDER_FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "created", label: "Placed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export const COMPANY_ORDER_STATUS_QUERY_MAP: Record<string, string[]> = {
  all: [],
  created: ["created"],
  processing: ["processing"],
  shipped: ["shipped"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

export const ORDER_ITEM_STATUS_OPTIONS = [
  { value: "processing", label: "Processing" },
  { value: "ready_to_ship", label: "Ready to Ship" },
  { value: "shipped", label: "Shipped" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export const ALLOWED_ORDER_ITEM_TRANSITIONS: Record<string, string[]> = {
  pending: ["processing", "cancelled"],
  "in-progress": ["ready_to_ship", "cancelled"],
  processing: ["ready_to_ship", "cancelled"],
  ready_to_ship: ["shipped", "cancelled"],
  shipped: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const canTransitionOrderItemStatus = (
  fromStatus?: string,
  toStatus?: string,
  fulfillmentMode?: string
): boolean => {
  const from = String(fromStatus || "").trim().toLowerCase();
  const to = String(toStatus || "").trim().toLowerCase();
  if (isPickupHandover(from, to, fulfillmentMode)) return true;
  const allowed = ALLOWED_ORDER_ITEM_TRANSITIONS[from];
  return Boolean(allowed && allowed.includes(to));
};

export const normalizeOrderStatusKey = (status?: string) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (!normalized) {
    return "";
  }

  return ORDER_STATUS_ALIAS_MAP[normalized] || normalized;
};

export const normalizeOrderItemStatusKey = (status?: string) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (!normalized) {
    return "";
  }

  return ORDER_ITEM_STATUS_ALIAS_MAP[normalized] || normalized;
};

export const getOrderStatusMeta = (status?: string) => {
  const normalized = normalizeOrderStatusKey(status);
  return (
    ORDER_STATUS_META[normalized] || {
      label: status || "Unknown",
      colorScheme: "gray",
      dot: "gray.500",
    }
  );
};
