export const INR_FORMATTER = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export const ORDER_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export const TIMELINE_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export const ORDER_PROGRESS_STEPS = [
  { key: "created", label: "Placed" },
  { key: "processing", label: "Processing" },
  { key: "ready_to_ship", label: "Ready to Ship" },
  { key: "shipped", label: "Shipped" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
] as const;

const ORDER_STAGE_MAP: Record<string, { owner: string; message: string }> = {
  initialized: { owner: "Buyer (Draft)", message: "Order is initialized and awaiting checkout confirmation." },
  created: { owner: "Pending with {seller}", message: "Order placed. Waiting for the seller to accept & start packing." },
  processing: { owner: "With {seller}", message: "Seller has accepted your order and is preparing/packing the items." },
  ready_to_ship: { owner: "With {seller} / Courier Pickup", message: "Order is packed and ready for courier handover." },
  shipped: { owner: "With Courier Partner", message: "Order has been shipped and is in transit to your city." },
  out_for_delivery: { owner: "With Delivery Executive", message: "Order is out for delivery and will reach you soon." },
  delivered: { owner: "Delivered to Buyer", message: "Order has been delivered successfully." },
  cancelled: { owner: "Order Closed", message: "This order has been cancelled." },
  rto_initiated: { owner: "With Courier (Return to Origin)", message: "Delivery failed; order is being returned to the seller." },
  rto_delivered: { owner: "Returned to {seller}", message: "Undelivered order was returned to the seller." },
  return_requested: { owner: "Pending with {seller}", message: "Return requested. Waiting for seller review." },
  return_approved: { owner: "With Courier Pickup", message: "Return approved. Courier pickup will be scheduled." },
  return_picked_up: { owner: "With Courier Partner", message: "Returned item picked up and in transit to seller." },
  return_rejected: { owner: "Return Closed", message: "Return request was rejected by the seller." },
  returned: { owner: "Returned to {seller}", message: "Return completed." },
};

export const getOrderStageSummary = (normalizedStatus: string, sellerName?: string) => {
  const sellerLabel = sellerName ? `${sellerName} (Seller)` : "Seller";
  const template = ORDER_STAGE_MAP[normalizedStatus] || {
    owner: "With {seller}",
    message: "Order is being processed.",
  };
  return {
    owner: template.owner.replace("{seller}", sellerLabel),
    message: template.message,
  };
};
