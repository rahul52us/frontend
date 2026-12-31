import { getVariantLabel } from "../../../utils/cartLine";

export type StockStatus = "out" | "urgent" | "soon" | "low" | "slow" | "ok";

export interface StockPlanRow {
  productId: string;
  name: string;
  image?: string;
  skuKey: string;
  variant?: Record<string, string> | null;
  variantLabel?: string;
  price: number;
  stock: number;
  sold7: number;
  sold30: number;
  onOrder: number;
  waiting: number;
  lastSupplier?: { name: string; phone?: string } | null;
  lastCostPrice: number;
  soldPerDay: number;
  daysLeft: number | null;
  status: StockStatus;
  suggestedQuantity: number;
}

export interface SupplierOrderLine {
  _id?: string;
  product: string;
  productName: string;
  skuKey: string;
  variant?: Record<string, string>;
  quantity: number;
  receivedQuantity?: number;
  costPrice: number;
}

export interface SupplierOrder {
  _id: string;
  poNumber: string;
  supplier: { name: string; phone?: string };
  items: SupplierOrderLine[];
  receipts?: any[];
  status: "draft" | "ordered" | "partially_received" | "received" | "cancelled";
  notes?: string;
  expectedDate?: string | null;
  createdAt?: string;
}

export const rowKey = (row: { productId?: string; product?: string; skuKey: string }) =>
  `${row.productId || row.product}::${row.skuKey}`;

export const getLineName = (line: SupplierOrderLine) =>
  `${line.productName}${line.variant ? ` (${getVariantLabel(line.variant)})` : ""}`;

export const getOrderTotal = (order: { items: SupplierOrderLine[] }) =>
  order.items.reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.costPrice || 0), 0);

export const formatRupees = (value: number) =>
  `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;

export const getErrorMessage = (error: any) =>
  error?.response?.data?.message || error?.message || "Please try again.";

/** Opens WhatsApp with the order written out, so the seller only has to press send. */
export const getSupplierWhatsAppLink = (order: SupplierOrder, shopName?: string) => {
  const lines = order.items.map((line, index) => `${index + 1}. ${getLineName(line)} - ${line.quantity} pcs`);
  const message = [
    `Hello ${order.supplier.name},`,
    `Please send this order (${order.poNumber}):`,
    "",
    ...lines,
    ...(order.expectedDate ? ["", `Needed by: ${new Date(order.expectedDate).toLocaleDateString("en-IN")}`] : []),
    ...(order.notes ? ["", order.notes] : []),
    "",
    shopName ? `Thank you,\n${shopName}` : "Thank you",
  ].join("\n");
  const phone = String(order.supplier.phone || "").replace(/\D/g, "").slice(-10);
  return `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(message)}`;
};

/** One id per delivery: sending the same delivery twice never adds the stock twice. */
export const newReceiptId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;
