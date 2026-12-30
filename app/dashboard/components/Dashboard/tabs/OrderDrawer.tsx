import { getVariantLabel } from "../../../../utils/cartLine";
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  Image,
  Input,
  Select,
  Text,
  Textarea,
  useBreakpointValue,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { format } from "date-fns";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import {
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiDollarSign,
  FiGift,
  FiMapPin,
  FiPackage,
  FiPhone,
  FiPrinter,
  FiTruck,
  FiX,
} from "react-icons/fi";
import BottomSheetDrawer from "../../../../component/common/Drawer/BottomSheetDrawer";
import CustomDrawer from "../../../../component/common/Drawer/CustomDrawer";
import stores from "../../../../store/stores";
import {
  getOrderStatusMeta,
  normalizeOrderItemStatusKey,
  normalizeOrderStatusKey,
  ORDER_ITEM_STATUS_OPTIONS,
  canTransitionOrderStatus,
  canTransitionOrderItemStatus,
} from "../../../../utils/orderStatus";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  onOrderUpdated?: () => void;
}

const flow = ["created", "processing", "ready_to_ship", "shipped", "out_for_delivery", "delivered"];
const selectableStatuses = [
  "created",
  "processing",
  "ready_to_ship",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
];
const SELECTABLE_STATUS_LABELS: Record<string, string> = {
  created: "Placed",
  processing: "Processing",
  ready_to_ship: "Ready to Ship",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const normalizeFulfillmentStatus = (status?: string) =>
  ORDER_ITEM_STATUS_OPTIONS.some((option) => option.value === normalizeOrderItemStatusKey(status))
    ? normalizeOrderItemStatusKey(status)
    : "processing";

const fmt = (amount: any) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatPrintableDateTime = (value?: string) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return format(date, "d MMM yyyy, h:mm a");
};

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const cleanItemName = (name?: string) =>
  String(name || "")
    .replace(/^\[FREE\]\s*/i, "")
    .replace(/\s*\(Freebie\)\s*$/i, "")
    .trim();

const truncateWords = (value: string, maxWords: number = 10) => {
  const words = String(value || "").split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) {
    return words.join(" ");
  }

  return `${words.slice(0, maxWords).join(" ")}...`;
};

const getOrderItemHistoryLabel = (order: any, itemKey: string) => {
  const items = Array.isArray(order?.items) ? order.items : [];
  const matchedItem = items.find(
    (item: any) =>
      String(item?.fulfillment_id || "") === String(itemKey) ||
      String(item?.item_id || "") === String(itemKey) ||
      String(item?.productId || "") === String(itemKey),
  );

  return truncateWords(cleanItemName(matchedItem?.productName || ""), 10) || "Item";
};

const parseHistoryStatus = (order: any, status: string) => {
  const rawStatus = String(status || "").trim();
  const legacyItemMatch = rawStatus.match(
    /^Item\s+(.+)\s+(pending|in-progress|processing|shipped|delivered|cancelled)$/i,
  );
  const namedItemMatch = rawStatus.match(
    /^(.+?)\s+marked\s+(processing|shipped|delivered|cancelled)$/i,
  );

  if (legacyItemMatch) {
    const [, itemKey, itemStatus] = legacyItemMatch;
    const normalizedItemStatus = normalizeFulfillmentStatus(itemStatus);
    return {
      title: getOrderItemHistoryLabel(order, itemKey),
      status: normalizedItemStatus,
      isItemStatus: true,
    };
  }

  if (namedItemMatch) {
    const [, itemLabel, itemStatus] = namedItemMatch;
    return {
      title: truncateWords(cleanItemName(itemLabel), 10) || "Item",
      status: normalizeFulfillmentStatus(itemStatus),
      isItemStatus: true,
    };
  }

  return {
    title: rawStatus,
    status: "",
    isItemStatus: false,
  };
};

const buildOrderInvoiceHtml = ({
  order,
  companyName,
  addressStr,
  totalValue,
  taxValue,
  isOnline,
  isPaid,
}: {
  order: any;
  companyName: string;
  addressStr: string;
  totalValue: number;
  taxValue: number;
  isOnline: boolean;
  isPaid: boolean;
}) => {
  const items = Array.isArray(order?.items) ? order.items : [];
  const fulfillments = Array.isArray(order?.fulfillments) ? order.fulfillments : [];
  const isOrderCancelled = String(order?.orderStatus || "").toLowerCase() === "cancelled";
  const normalizedItems = items
    .filter((item: any) => {
      if (isOrderCancelled) return true;
      const matched = fulfillments.find(
        (f: any) =>
          (item?.fulfillment_id && f.id === item.fulfillment_id) ||
          (item?.item_id && f.item_id === item.item_id)
      );
      return String(matched?.status || "").toLowerCase() !== "cancelled";
    })
    .map((item: any) => {
      const quantity = Number(item?.quantity || 0);
      const unitPrice = Number(item?.unitPrice || 0);
      const isFreebie = unitPrice === 0 || String(item?.productName || "").startsWith("[FREE]");
      const lineTotal = isFreebie ? 0 : quantity * unitPrice;

      return {
        name: cleanItemName(item?.productName) || "Unnamed item",
        quantity,
        unitPrice,
        lineTotal,
        isFreebie,
      };
    });

  const subtotal = normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const deliveryCharge = (Array.isArray(order?.quote?.breakup) ? order.quote.breakup : [])
    .filter((b: any) => b?.title_type === "delivery")
    .reduce((s: number, b: any) => s + parseFloat(b?.price?.value || "0"), 0);
  const offerDiscount = normalizedItems.reduce(
    (s: number, _item: any, idx: number) => s + Number(items[idx]?.discount || 0),
    0
  );
  const couponDiscount = Number(order?.couponDiscount || 0);
  const walletDiscount = Number(order?.walletDiscount || 0);
  const customerName = order?.user?.name || "Unknown";
  const customerPhone = order?.user?.phone || "";
  const orderDate = formatPrintableDateTime(order?.createdAt);
  const paymentMethod = isOnline ? "Online" : order?.paymentMethod || "COD";
  const paymentState = isPaid ? "Paid" : "Pending";
  const shopTitle = companyName || "Store";
  const grandTotal = Number.isFinite(totalValue) ? totalValue : subtotal + taxValue;
  const statusLabel = getOrderStatusMeta(order?.orderStatus).label;

  const itemsRows = normalizedItems.length
    ? normalizedItems
        .map(
          (item, index) => `
            <tr>
              <td>${index + 1}</td>
              <td>${escapeHtml(item.name)}${item.isFreebie ? ' <span class="badge">FREE</span>' : ""}</td>
              <td class="right">${escapeHtml(item.quantity)}</td>
              <td class="right">${item.isFreebie ? "FREE" : escapeHtml(fmt(item.unitPrice))}</td>
              <td class="right">${item.isFreebie ? "FREE" : escapeHtml(fmt(item.lineTotal))}</td>
            </tr>
          `,
        )
        .join("")
    : `
      <tr>
        <td colspan="5" class="empty">No items available for this order.</td>
      </tr>
    `;

  return `<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>${escapeHtml(order?.orderId || "Order Invoice")}</title>
      <style>
        :root {
          color-scheme: light;
          --ink: #101828;
          --muted: #667085;
          --line: #d0d5dd;
          --soft: #f8fafc;
          --accent: var(--color-primary, #065F68);
          --success: #027a48;
        }
        * { box-sizing: border-box; }
        body {
          margin: 0;
          padding: 32px;
          font-family: var(--font-body), Arial, Helvetica, sans-serif;
          color: var(--ink);
          background: #ffffff;
        }
        .sheet {
          max-width: 860px;
          margin: 0 auto;
        }
        .header {
          display: flex;
          justify-content: space-between;
          gap: 24px;
          padding-bottom: 20px;
          border-bottom: 2px solid var(--ink);
        }
        .brand h1 {
          margin: 0;
          font-size: 28px;
          line-height: 1.1;
        }
        .brand p {
          margin: 8px 0 0;
          color: var(--muted);
          font-size: 13px;
        }
        .invoice-meta {
          text-align: right;
        }
        .invoice-meta h2 {
          margin: 0 0 10px;
          font-size: 24px;
          letter-spacing: 0.04em;
        }
        .invoice-meta p {
          margin: 4px 0;
          font-size: 13px;
          color: var(--muted);
        }
        .grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-top: 24px;
        }
        .card {
          border: 1px solid var(--line);
          border-radius: 14px;
          padding: 16px;
          background: var(--soft);
        }
        .label {
          margin: 0 0 8px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--muted);
        }
        .value {
          margin: 0;
          font-size: 14px;
          line-height: 1.6;
          white-space: pre-line;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 24px;
        }
        th, td {
          padding: 12px 10px;
          border-bottom: 1px solid var(--line);
          font-size: 13px;
          text-align: left;
          vertical-align: top;
        }
        th {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--muted);
        }
        .right {
          text-align: right;
        }
        .empty {
          text-align: center;
          color: var(--muted);
          padding: 20px 10px;
        }
        .badge {
          display: inline-block;
          margin-left: 8px;
          padding: 2px 8px;
          border-radius: 999px;
          background: #ecfdf3;
          color: var(--success);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.05em;
        }
        .totals {
          width: 320px;
          margin-left: auto;
          margin-top: 24px;
          border: 1px solid var(--line);
          border-radius: 14px;
          overflow: hidden;
        }
        .totals-row {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          padding: 12px 16px;
          font-size: 13px;
          border-bottom: 1px solid var(--line);
        }
        .totals-row:last-child {
          border-bottom: 0;
        }
        .totals-row.total {
          background: var(--soft);
          font-size: 16px;
          font-weight: 800;
        }
        .footer {
          margin-top: 32px;
          padding-top: 16px;
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 12px;
        }
        @media print {
          body { padding: 0; }
          .sheet { max-width: none; }
        }
        @media (max-width: 640px) {
          body { padding: 16px; }
          .header { display: block; }
          .invoice-meta { text-align: left; margin-top: 20px; }
          .grid { grid-template-columns: 1fr; }
          .totals { width: 100%; }
        }
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="header">
          <div class="brand">
            <h1>${escapeHtml(shopTitle)}</h1>
            <p>Order invoice</p>
          </div>
          <div class="invoice-meta">
            <h2>Invoice</h2>
            <p><strong>Order ID:</strong> ${escapeHtml(order?.orderId || "-")}</p>
            <p><strong>Date:</strong> ${escapeHtml(orderDate)}</p>
            <p><strong>Status:</strong> ${escapeHtml(statusLabel)}</p>
            <p><strong>Payment:</strong> ${escapeHtml(paymentMethod)} · ${escapeHtml(paymentState)}</p>
          </div>
        </div>

        <div class="grid">
          <div class="card">
            <p class="label">Customer</p>
            <p class="value">${escapeHtml(customerName)}${customerPhone ? `\n${escapeHtml(customerPhone)}` : ""}</p>
          </div>
          <div class="card">
            <p class="label">Shipping address</p>
            <p class="value">${escapeHtml(addressStr || "No address provided")}</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th class="right">Qty</th>
              <th class="right">Unit price</th>
              <th class="right">Line total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>

        <div class="totals">
          <div class="totals-row">
            <span>Subtotal</span>
            <strong>${escapeHtml(fmt(subtotal))}</strong>
          </div>
          <div class="totals-row">
            <span>Tax & charges</span>
            <strong>${escapeHtml(fmt(taxValue))}</strong>
          </div>
          ${
            deliveryCharge > 0
              ? `<div class="totals-row"><span>Delivery Charge</span><strong>${escapeHtml(fmt(deliveryCharge))}</strong></div>`
              : ""
          }
          ${
            offerDiscount > 0
              ? `<div class="totals-row"><span>Offer Discount</span><strong>- ${escapeHtml(fmt(offerDiscount))}</strong></div>`
              : ""
          }
          ${
            couponDiscount > 0
              ? `<div class="totals-row"><span>Coupon Discount</span><strong>- ${escapeHtml(fmt(couponDiscount))}</strong></div>`
              : ""
          }
          ${
            walletDiscount > 0
              ? `<div class="totals-row"><span>Wallet Redeemed</span><strong>- ${escapeHtml(fmt(walletDiscount))}</strong></div>`
              : ""
          }
          <div class="totals-row total">
            <span>Total</span>
            <span>${escapeHtml(fmt(grandTotal))}</span>
          </div>
        </div>

        <div class="footer">
          Generated from dashboard order details on ${escapeHtml(formatPrintableDateTime(new Date().toISOString()))}.
        </div>
      </div>
    </body>
  </html>`;
};

const stepIcon: Record<string, any> = {
  created: FiClock,
  processing: FiPackage,
  shipped: FiTruck,
  delivered: FiCheck,
};

function SectionLabel({
  children,
  right,
  muted,
}: {
  children: string;
  right?: React.ReactNode;
  muted: string;
}) {
  return (
    <Flex align="center" justify="space-between" mb={3}>
      <Text fontSize="10px" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={muted}>
        {children}
      </Text>
      {right}
    </Flex>
  );
}

const OrderDrawer = observer(function OrderDrawer({ isOpen, onClose, order, onOrderUpdated }: Props) {
  const { orderStore, auth } = stores;
  const [isUpdating, setIsUpdating] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [pendingCancelItemId, setPendingCancelItemId] = useState<string | null>(null);
  const [itemCancelReason, setItemCancelReason] = useState("");
  const [retryingRefund, setRetryingRefund] = useState(false);
  const [pickupCodeInput, setPickupCodeInput] = useState("");
  const [showPickupPrompt, setShowPickupPrompt] = useState(false);
  // Set when the code is being asked for one item instead of the whole order
  const [pickupItemId, setPickupItemId] = useState<string | null>(null);
  const [codRefundMode, setCodRefundMode] = useState<"cash" | "upi" | "bank">("cash");
  const [codRefundReference, setCodRefundReference] = useState("");
  const [settlingCodRefund, setSettlingCodRefund] = useState(false);
  const [returnReviewNote, setReturnReviewNote] = useState("");
  const [returnCourierName, setReturnCourierName] = useState("");
  const [returnAwbNumber, setReturnAwbNumber] = useState("");
  const [returnTrackingUrl, setReturnTrackingUrl] = useState("");
  const [reviewingReturn, setReviewingReturn] = useState(false);
  const toast = useToast();

  useEffect(() => {
    setShowCancelForm(false);
    setCancelReason("");
    setPendingCancelItemId(null);
    setItemCancelReason("");
    setPickupCodeInput("");
    setShowPickupPrompt(false);
    setPickupItemId(null);
    setCodRefundMode("cash");
    setCodRefundReference("");
    setReturnReviewNote("");
    setReturnCourierName("");
    setReturnAwbNumber("");
    setReturnTrackingUrl("");
    setShowHistory(false);
  }, [order?._id, isOpen]);

  const isCompact = useBreakpointValue({ base: true, md: false });

  const bg        = useColorModeValue("white", "#0F1117");
  const sectionBg = useColorModeValue("#F7F8FA", "#181B24");
  const border    = useColorModeValue("#E8EAF0", "#252836");
  const text      = useColorModeValue("#0D1117", "#F0F2F8");
  const muted     = useColorModeValue("#6B7280", "#9CA3AF");
  const sub       = useColorModeValue("#9CA3AF", "#6B7280");
  const inputBg   = useColorModeValue("#F3F4F6", "#1E2130");
  const accent    = "var(--color-primary, #065F68)";
  const accentBg  = useColorModeValue("var(--color-primary-soft, rgba(6, 95, 104, 0.12))", "rgba(6, 95, 104, 0.22)");
  const accentTxt = useColorModeValue("var(--color-primary, #065F68)", "#4db8c4");
  const greenBg   = useColorModeValue("#ECFDF3", "rgba(52,211,153,0.1)");
  const greenTxt  = useColorModeValue("#027A48", "#34D399");
  const warnBg    = useColorModeValue("#FFFBEB", "rgba(251,191,36,0.1)");
  const warnTxt   = useColorModeValue("#92400E", "#FBBF24");

  if (!order) return null;

  const rawStatus     = String(order.orderStatus ?? "");
  const curStatus     = normalizeOrderStatusKey(rawStatus);
  const currentStatusValue = selectableStatuses.includes(curStatus) ? curStatus : "created";
  const meta          = getOrderStatusMeta(rawStatus);
  const stepIdx       = flow.indexOf(curStatus);
  const cancelled     = curStatus === "cancelled";
  const rawTotalValue = Number(order.quote?.price?.value || order.total || 0);
  const legacyPartialRefund =
    !order.quote?.originalValue &&
    String(order.paymentMethod || "").toLowerCase() === "online" &&
    !cancelled &&
    Array.isArray(order.refundDetails?.partialRefunds)
      ? order.refundDetails.partialRefunds.reduce(
          (s: number, pr: any) =>
            String(pr?.status || "").toLowerCase() === "failed"
              ? s
              : s + (Number(pr?.amount || 0) || 0),
          0
        )
      : 0;
  const totalValue    = Math.max(0, Math.round((rawTotalValue - legacyPartialRefund) * 100) / 100);
  const breakup: any[] = order.quote?.breakup ?? [];
  const taxValue      = breakup
    .filter((b: any) => b.title_type === "tax")
    .reduce((sum: number, b: any) => sum + Number(b.price?.value ?? 0), 0);
  const deliveryValue = breakup
    .filter((b: any) => b.title_type === "delivery")
    .reduce((sum: number, b: any) => sum + Number(b.price?.value ?? 0), 0);
  const discountValue = (order.items ?? []).reduce((sum: number, it: any) => {
    const matched = (order.fulfillments ?? []).find(
      (f: any) =>
        (it?.fulfillment_id && f.id === it.fulfillment_id) ||
        (it?.item_id && f.item_id === it.item_id)
    );
    if (!cancelled && String(matched?.status || "").toLowerCase() === "cancelled") {
      return sum;
    }
    return sum + Number(it?.discount ?? 0);
  }, 0);
  const couponDiscountValue = Number(order?.couponDiscount ?? 0);
  const walletDiscountValue = Number(order?.walletDiscount ?? 0);
  const hasFreebies   = breakup.some((b: any) => b.title_type === "item" && Number(b.price?.value) === 0);
  const isOnline      = order.paymentMethod?.toLowerCase() === "online";
  const isPaid        = order.paymentStatus === "paid";

  const isSuperAdmin  = auth?.user?.type === "superAdmin";
  // The shop needs the full address only when it delivers the order itself
  const isSelfDelivery = order.deliveryPartner === "seller" && order.fulfillmentMode !== "pickup";
  const deliveryPhone = order.shippingAddress?.phone || order.user?.phone || "";
  const codRefund = order.refundDetails?.codRefund;
  const addressStr = (
    isSuperAdmin || isSelfDelivery
      ? [
          order.shippingAddress?.addressLine1,
          order.shippingAddress?.addressLine2,
          order.shippingAddress?.landmark,
          order.shippingAddress?.city,
          order.shippingAddress?.state,
          order.shippingAddress?.postalCode,
        ]
      : [
          order.shippingAddress?.city,
          order.shippingAddress?.state,
          order.shippingAddress?.postalCode,
        ]
  ).filter(Boolean).join(", ");

  const companyName =
    (typeof order.company === "object" &&
      (order.company?.name || order.company?.companyName || order.company?.shopName)) ||
    (typeof auth.company === "object" && (auth.company?.name || auth.company?.companyName || auth.company?.shopName)) ||
    (typeof auth.user?.company === "object" &&
      (auth.user?.company?.name || auth.user?.company?.companyName || auth.user?.company?.shopName)) ||
    "";

  const initials = (order.user?.name || "UK")
    .split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase();

  const doStatusChange = async (s: string, reason?: string, pickupCode?: string) => {
    if (s === "cancelled" && !reason) {
      setShowCancelForm(true);
      return;
    }
    if (s === "delivered" && order?.fulfillmentMode === "pickup" && !isSuperAdmin && !pickupCode) {
      setPickupItemId(null);
      setShowPickupPrompt(true);
      return;
    }
    setIsUpdating(true);
    try {
      const d = await orderStore.updateOrderStatus(order._id, s, reason, pickupCode);
      if (d.success) {
        toast({ title: "Status updated", status: "success", duration: 2000 });
        setShowCancelForm(false);
        setCancelReason("");
        setShowPickupPrompt(false);
        setPickupCodeInput("");
        onOrderUpdated?.();
      } else {
        toast({ title: "Failed", description: d.message, status: "error" });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e?.message, status: "error" });
    } finally { setIsUpdating(false); }
  };

  const handleReviewReturn = async (decision: "approve" | "reject") => {
    setReviewingReturn(true);
    try {
      const res = await orderStore.reviewOrderReturn(
        order._id,
        decision,
        returnReviewNote.trim() || undefined,
        decision === "approve"
          ? {
              courierName: returnCourierName.trim() || undefined,
              awbNumber: returnAwbNumber.trim() || undefined,
              trackingUrl: returnTrackingUrl.trim() || undefined,
            }
          : undefined
      );
      if (res?.success) {
        toast({
          title: decision === "approve" ? "Return Approved" : "Return Rejected",
          status: decision === "approve" ? "success" : "info",
          duration: 2500,
        });
        setReturnReviewNote("");
        setReturnCourierName("");
        setReturnAwbNumber("");
        setReturnTrackingUrl("");
        onOrderUpdated?.();
      }
    } catch (e: any) {
      toast({ title: "Review failed", description: e?.message || "Try again", status: "error" });
    } finally {
      setReviewingReturn(false);
    }
  };

  const handleRetryRefund = async () => {
    setRetryingRefund(true);
    try {
      const d = await orderStore.retryOrderRefund(order._id);
      if (d.success) {
        toast({ title: "Refund status", description: d.message, status: "info", duration: 3000 });
        onOrderUpdated?.();
      }
    } catch (e: any) {
      toast({ title: "Refund retry failed", description: e?.message, status: "error" });
    } finally {
      setRetryingRefund(false);
    }
  };

  const handleSettleCodRefund = async () => {
    setSettlingCodRefund(true);
    try {
      const d = await orderStore.settleCodRefund(order._id, codRefundMode, codRefundReference.trim() || undefined);
      toast({ title: d?.message || "Refund marked as paid", status: "success", duration: 3000 });
      onOrderUpdated?.();
    } catch (e: any) {
      toast({ title: "Could not update refund", description: e?.message, status: "error" });
    } finally {
      setSettlingCodRefund(false);
    }
  };

  const doItemStatus = async (fid: string, s: string, reason?: string, pickupCode?: string) => {
    if (!fid) return;
    if (s === "delivered" && order?.fulfillmentMode === "pickup" && !isSuperAdmin && !pickupCode) {
      setPickupItemId(fid);
      setShowPickupPrompt(true);
      return;
    }
    if (s === "cancelled" && !reason) {
      setPendingCancelItemId(fid);
      return;
    }
    setIsUpdating(true);
    try {
      const d = await orderStore.updateOrderItemStatus(order._id, fid, s, reason, pickupCode);
      if (d.success) {
        toast({ title: "Item updated", status: "success", duration: 2000 });
        setPendingCancelItemId(null);
        setItemCancelReason("");
        setShowPickupPrompt(false);
        setPickupItemId(null);
        setPickupCodeInput("");
        onOrderUpdated?.();
      } else {
        toast({ title: "Failed", description: d.message, status: "error" });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e?.message, status: "error" });
    } finally { setIsUpdating(false); }
  };

  const handlePrintInvoice = async () => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      toast({
        title: "Printing is not available",
        description: "This environment does not support invoice printing.",
        status: "error",
      });
      return;
    }

    setIsPrinting(true);

    let iframe: HTMLIFrameElement | null = null;

    const cleanup = () => {
      if (iframe?.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
      setIsPrinting(false);
    };

    try {
      const invoiceHtml = buildOrderInvoiceHtml({
        order,
        companyName,
        addressStr,
        totalValue,
        taxValue,
        isOnline,
        isPaid,
      });

      iframe = document.createElement("iframe");
      iframe.setAttribute("aria-hidden", "true");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.style.opacity = "0";
      iframe.style.pointerEvents = "none";

      document.body.appendChild(iframe);
      const printWindow = iframe.contentWindow;
      const printDocument = printWindow?.document;

      if (!printWindow || !printDocument || typeof printWindow.print !== "function") {
        cleanup();
        toast({
          title: "Printing failed",
          description: "This browser could not open the print dialog.",
          status: "error",
        });
        return;
      }

      printDocument.open();
      printDocument.write(invoiceHtml);
      printDocument.close();

      window.setTimeout(() => {
        try {
          printWindow.focus();
          printWindow.print();
          printWindow.onafterprint = () => {
            window.setTimeout(cleanup, 200);
          };
          window.setTimeout(() => {
            if (iframe?.parentNode) {
              cleanup();
            }
          }, 1500);
        } catch (printError: any) {
          cleanup();
          toast({
            title: "Printing failed",
            description: printError?.message || "The invoice preview could not be printed.",
            status: "error",
          });
        }
      }, 300);
    } catch (error: any) {
      cleanup();
      toast({
        title: "Printing failed",
        description: error?.message || "Could not prepare the invoice.",
        status: "error",
      });
    }
  };

  const renderOrderContent = () => (
    <Box>
      <Box px={4} py={4}>
        {order?.isReplacementOrder && (
          <Flex
            align="center"
            justify="space-between"
            bg="purple.50"
            border="1px solid"
            borderColor="purple.200"
            borderRadius="xl"
            px={3.5}
            py={2.5}
            mb={3}
          >
            <Text fontSize="xs" fontWeight="800" color="purple.700">
              Exchange Replacement Order (₹0 — Dispatch New Item)
            </Text>
            <Badge colorScheme="purple" borderRadius="full" fontSize="10px">
              Exchange
            </Badge>
          </Flex>
        )}
        <SectionLabel muted={muted}>Fulfillment</SectionLabel>
        {cancelled ? (
          <Flex align="center" gap={3} bg="red.50" borderRadius="xl" px={3.5} py={3} color="red.600">
            <Icon as={FiX} boxSize={4} flexShrink={0} />
            <Text fontSize="sm" fontWeight="700">Order Cancelled</Text>
          </Flex>
        ) : (
          <Box overflowX="auto" css={{ "&::-webkit-scrollbar": { display: "none" } }}>
            <Flex align="flex-start" gap={0} minW="max-content">
              {flow.map((s, i) => {
                const done = i <= stepIdx;
                const active = i === stepIdx;
                const Ic = stepIcon[s] ?? FiClock;
                return (
                  <Flex key={s} align="center">
                    <Flex direction="column" align="center" gap={1.5} w="52px">
                      <Flex h={8} w={8} align="center" justify="center" borderRadius="full"
                        bg={done ? accent : inputBg}
                        color={done ? "white" : sub}
                        boxShadow={active ? `0 0 0 3px ${accent}28` : "none"}
                        transition="all 0.2s">
                        <Icon as={Ic} boxSize={3.5} strokeWidth={2.5} />
                      </Flex>
                      <Text fontSize="9px" fontWeight={active ? "700" : "500"}
                        color={done ? accent : sub} textAlign="center" textTransform="capitalize">
                        {getOrderStatusMeta(s).label}
                      </Text>
                    </Flex>
                    {i < flow.length - 1 && (
                      <Box h="1.5px" w="12px" mb="14px" borderRadius="full"
                        bg={done && i < stepIdx ? accent : border} flexShrink={0} transition="background 0.2s" />
                    )}
                  </Flex>
                );
              })}
            </Flex>
          </Box>
        )}

        {!["cancelled", "return_requested", "return_approved", "return_picked_up", "return_rejected", "returned"].includes(curStatus) && (
          <Flex align="center" gap={2.5} mt={4}>
            <Text fontSize="12px" fontWeight="600" color={muted} flexShrink={0}>Update to</Text>
            <Select value={currentStatusValue} onChange={(e) => doStatusChange(e.target.value)}
              isDisabled={isUpdating} bg={inputBg} border="1px solid" borderColor={border}
              borderRadius="xl" h="38px" fontSize="13px" fontWeight="600" color={text} flex={1}
              _focus={{ boxShadow: `0 0 0 3px ${accent}25`, borderColor: accent }}>
              {selectableStatuses.map((statusOption) => {
                const isCurrent = statusOption === currentStatusValue;
                const isAllowed = isCurrent || canTransitionOrderStatus(curStatus, statusOption, order.fulfillmentMode);
                return (
                  <option key={statusOption} value={statusOption} disabled={!isAllowed}>
                    {SELECTABLE_STATUS_LABELS[statusOption] || statusOption}
                  </option>
                );
              })}
            </Select>
          </Flex>
        )}

        {showPickupPrompt && (
          <Box mt={3} p={3} borderRadius="xl" bg={sectionBg} border="1px solid" borderColor="purple.300">
            <Text fontSize="12px" fontWeight="700" color={text} mb={1}>
              Store Pickup Verification
            </Text>
            <Text fontSize="11px" color={muted} mb={2}>
              Ask the customer for their 6-digit pickup code to complete handover.
            </Text>
            <Flex gap={2}>
              <Input
                size="sm"
                placeholder="6-digit code"
                maxLength={6}
                value={pickupCodeInput}
                onChange={(e) => setPickupCodeInput(e.target.value.replace(/\D/g, ""))}
                bg={inputBg}
                borderRadius="lg"
              />
              <Button
                size="sm"
                colorScheme="purple"
                isLoading={isUpdating}
                isDisabled={pickupCodeInput.trim().length < 4}
                onClick={() =>
                  pickupItemId
                    ? doItemStatus(pickupItemId, "delivered", undefined, pickupCodeInput.trim())
                    : doStatusChange("delivered", undefined, pickupCodeInput.trim())
                }
              >
                Verify
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowPickupPrompt(false)}>
                Cancel
              </Button>
            </Flex>
          </Box>
        )}

        {order.returnRequest?.reason && (
          <Box mt={3} p={3} borderRadius="xl" bg={sectionBg} border="1px solid" borderColor="orange.300">
            <Flex justify="space-between" align="center" mb={1.5}>
              <Text fontSize="12px" fontWeight="800" color="orange.500" textTransform="uppercase">
                {order.returnRequest.requestType === "replacement" ? "Replacement" : "Return"} Request
              </Text>
              <Badge
                colorScheme={
                  order.returnRequest.status === "approved"
                    ? "green"
                    : order.returnRequest.status === "rejected"
                    ? "red"
                    : "orange"
                }
                borderRadius="full"
                fontSize="10px"
              >
                {order.returnRequest.status || "pending"}
              </Badge>
            </Flex>
            <Text fontSize="12px" color={text} mb={2}>
              {order.returnRequest.reason}
            </Text>
            {Array.isArray(order.returnRequest.proofImages) && order.returnRequest.proofImages.length > 0 && (
              <Flex gap={2} flexWrap="wrap" mb={2}>
                {order.returnRequest.proofImages.map((img: string, idx: number) => (
                  <Image
                    key={idx}
                    src={img}
                    alt={`Proof ${idx + 1}`}
                    boxSize="52px"
                    objectFit="cover"
                    borderRadius="lg"
                    border="1px solid"
                    borderColor={border}
                  />
                ))}
              </Flex>
            )}
            {(order.returnRequest.courierName || order.returnRequest.awbNumber) && (
              <Box mt={2} p={2} borderRadius="lg" bg={inputBg} fontSize="11px">
                <Text fontWeight="700" color={text}>
                  Reverse Courier: {order.returnRequest.courierName || "Courier Partner"}
                </Text>
                {order.returnRequest.awbNumber && (
                  <Text color={muted}>AWB / Tracking #: {order.returnRequest.awbNumber}</Text>
                )}
              </Box>
            )}
            {curStatus === "return_requested" && (
              <Box mt={2}>
                <Flex gap={2} mb={2} direction={{ base: "column", sm: "row" }}>
                  <Input
                    size="xs"
                    placeholder="Courier (e.g. Delhivery, Shiprocket)"
                    value={returnCourierName}
                    onChange={(e) => setReturnCourierName(e.target.value)}
                    bg={inputBg}
                    borderRadius="lg"
                  />
                  <Input
                    size="xs"
                    placeholder="Reverse AWB / Tracking #"
                    value={returnAwbNumber}
                    onChange={(e) => setReturnAwbNumber(e.target.value)}
                    bg={inputBg}
                    borderRadius="lg"
                  />
                </Flex>
                <Input
                  size="xs"
                  placeholder="Courier Tracking URL (optional, https://...)"
                  value={returnTrackingUrl}
                  onChange={(e) => setReturnTrackingUrl(e.target.value)}
                  bg={inputBg}
                  borderRadius="lg"
                  mb={2}
                />
                <Input
                  size="xs"
                  placeholder="Optional review note for buyer..."
                  value={returnReviewNote}
                  onChange={(e) => setReturnReviewNote(e.target.value)}
                  bg={inputBg}
                  borderRadius="lg"
                  mb={2}
                />
                <Flex gap={2}>
                  <Button
                    size="xs"
                    colorScheme="green"
                    isLoading={reviewingReturn}
                    onClick={() => handleReviewReturn("approve")}
                  >
                    Approve {order.returnRequest.requestType === "replacement" ? "Exchange" : "Return"}
                  </Button>
                  <Button
                    size="xs"
                    colorScheme="red"
                    variant="outline"
                    isLoading={reviewingReturn}
                    onClick={() => handleReviewReturn("reject")}
                  >
                    Reject
                  </Button>
                </Flex>
              </Box>
            )}
            {curStatus === "return_approved" && (
              <Box mt={2.5} pt={2.5} borderTop="1px dashed" borderColor="orange.200">
                <Text fontSize="11px" color={muted} mb={2}>
                  Step 2: Mark once the item is picked up from the buyer.
                </Text>
                <Button
                  size="xs"
                  colorScheme="purple"
                  isLoading={isUpdating}
                  onClick={() => doStatusChange("return_picked_up", "Return item picked up from buyer")}
                >
                  Mark Return Picked Up
                </Button>
              </Box>
            )}
            {curStatus === "return_picked_up" && (
              <Box mt={2.5} pt={2.5} borderTop="1px dashed" borderColor="orange.200">
                <Text fontSize="11px" color={muted} mb={2}>
                  {order.returnRequest.requestType === "replacement"
                    ? "Step 3: Mark once replacement is completed."
                    : "Step 3: Mark once item is received back to process refund & restore stock."}
                </Text>
                <Button
                  size="xs"
                  colorScheme="teal"
                  isLoading={isUpdating}
                  onClick={() =>
                    doStatusChange(
                      "returned",
                      order.returnRequest.requestType === "replacement"
                        ? "Exchange completed"
                        : "Return item received; refund initiated"
                    )
                  }
                >
                  {order.returnRequest.requestType === "replacement"
                    ? "Complete Exchange"
                    : "Mark Returned & Process Refund"}
                </Button>
              </Box>
            )}
          </Box>
        )}

        {codRefund?.amount > 0 && (
          <Box mt={3} p={3} borderRadius="xl" bg={sectionBg} border="1px solid"
            borderColor={codRefund.status === "due" ? "orange.300" : "green.300"}>
            <Text fontSize="12px" fontWeight="800" color={text} mb={1}>
              {codRefund.status === "due"
                ? `Return ${fmt(codRefund.amount)} to the customer`
                : `${fmt(codRefund.amount)} returned to the customer`}
            </Text>
            {codRefund.status === "due" ? (
              <>
                <Text fontSize="11px" color={muted} mb={2}>
                  This was a cash order. Give the money back, then mark it here.
                </Text>
                <Flex gap={2} direction={{ base: "column", sm: "row" }}>
                  <Select size="sm" value={codRefundMode} bg={inputBg} borderRadius="lg" aria-label="Refund mode"
                    onChange={(e) => setCodRefundMode(e.target.value as "cash" | "upi" | "bank")}>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank">Bank transfer</option>
                  </Select>
                  <Input size="sm" placeholder="Reference (optional)" value={codRefundReference}
                    onChange={(e) => setCodRefundReference(e.target.value)} bg={inputBg} borderRadius="lg" />
                  <Button size="sm" colorScheme="green" flexShrink={0} isLoading={settlingCodRefund}
                    onClick={handleSettleCodRefund}>
                    Mark as paid
                  </Button>
                </Flex>
              </>
            ) : (
              <Text fontSize="11px" color={muted}>
                {[String(codRefund.mode || "").toUpperCase(), codRefund.reference].filter(Boolean).join(" · ")}
              </Text>
            )}
          </Box>
        )}

        {showCancelForm && (
          <Box mt={3} p={3} borderRadius="xl" bg={sectionBg} border="1px solid" borderColor="red.300">
            <Text fontSize="12px" fontWeight="700" color={text} mb={2}>
              Enter cancellation reason
            </Text>
            <Textarea
              size="sm"
              rows={2}
              placeholder="e.g. Out of stock, buyer requested cancel"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              mb={2}
            />
            <Flex gap={2}>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setShowCancelForm(false);
                  setCancelReason("");
                }}
                isDisabled={isUpdating}
              >
                Discard
              </Button>
              <Button
                size="xs"
                colorScheme="red"
                isLoading={isUpdating}
                onClick={() => {
                  const trimmed = cancelReason.trim();
                  if (trimmed.length < 3) {
                    toast({ title: "Reason required (min 3 chars)", status: "warning", duration: 2500 });
                    return;
                  }
                  doStatusChange("cancelled", trimmed);
                }}
              >
                Confirm Cancel
              </Button>
            </Flex>
          </Box>
        )}

        {(cancelled || Boolean(order.refundDetails?.partialRefunds?.length)) && (order.cancelReason || order.refundDetails?.refundId || Boolean(order.refundDetails?.partialRefunds?.length) || (isOnline && isPaid)) && (
          <Box mt={3} p={3} borderRadius="xl" bg={sectionBg} border="1px solid" borderColor={border}>
            {order.cancelReason && (
              <Text fontSize="12px" color={text} mb={1}>
                <Text as="span" fontWeight="700" color="red.400">Cancel Reason: </Text>
                {order.cancelReason}
              </Text>
            )}
            {order.refundDetails?.refundId && (
              <Text fontSize="11.5px" color={muted}>
                <Text as="span" fontWeight="700">Refund ID: </Text>
                {order.refundDetails.refundId} ({order.refundDetails.status || order.paymentStatus})
              </Text>
            )}
            {Array.isArray(order.refundDetails?.partialRefunds) && order.refundDetails.partialRefunds.length > 0 && (
              <Box mt={1}>
                <Text fontSize="11px" fontWeight="700" color={muted}>Partial Refunds:</Text>
                {order.refundDetails.partialRefunds.map((pr: any, idx: number) => (
                  <Text key={idx} fontSize="11px" color={muted}>
                    • {pr.refundId || "Refund"} — ₹{pr.amount} ({pr.status || "initiated"})
                  </Text>
                ))}
              </Box>
            )}
            {cancelled && isOnline && isPaid && order.returnRequest?.requestType !== "replacement" && (
              <Button
                mt={2}
                size="xs"
                colorScheme="orange"
                variant="outline"
                isLoading={retryingRefund}
                onClick={handleRetryRefund}
              >
                Retry Razorpay Refund
              </Button>
            )}
          </Box>
        )}
      </Box>

      <Box h="8px" bg={sectionBg} />

      {/* Customer */}
      <Box px={4} py={4}>
        <SectionLabel muted={muted}>Customer</SectionLabel>
        <Flex align="center" gap={3}>
          <Flex h={10} w={10} align="center" justify="center" borderRadius="xl"
            bg={accent} color="white" fontSize="13px" fontWeight="800" flexShrink={0}>
            {initials}
          </Flex>
          <Box flex={1} minW={0}>
            <Text fontSize="14px" fontWeight="700" color={text} isTruncated>
              {order.user?.name ?? "Unknown"}
            </Text>
            {(isSuperAdmin || isSelfDelivery) && deliveryPhone && (
              <Flex as="a" href={`tel:${deliveryPhone}`} align="center" gap={1.5} mt={0.5}>
                <Icon as={FiPhone} boxSize={3} color={sub} />
                <Text fontSize="12px" color={muted}>{deliveryPhone}</Text>
              </Flex>
            )}
          </Box>
        </Flex>
        {addressStr && (
          <Flex align="start" gap={2} mt={3}>
            <Icon as={FiMapPin} boxSize={3.5} color={sub} mt="2px" flexShrink={0} />
            <Text fontSize="12.5px" color={muted} lineHeight="1.6">{addressStr}</Text>
          </Flex>
        )}
        {(order.fulfillmentMode === "pickup" || order.deliverySlot?.label || order.deliveryPartner) && (
          <Flex gap={2} flexWrap="wrap" mt={2.5}>
            <Badge colorScheme={order.fulfillmentMode === "pickup" ? "purple" : "blue"} borderRadius="full" fontSize="10px" px={2.5} py={0.5}>
              {order.fulfillmentMode === "pickup" ? "Store Pickup (Free)" : "Home Delivery"}
            </Badge>
            {order.fulfillmentMode !== "pickup" && (
              <Badge
                colorScheme={order.deliveryPartner === "seller" ? "orange" : "green"}
                borderRadius="full"
                fontSize="10px"
                px={2.5}
                py={0.5}
              >
                {order.deliveryPartner === "seller" ? "Seller Self-Delivery" : "Platform Courier"}
              </Badge>
            )}
            {order.deliverySlot?.label && (
              <Badge colorScheme="teal" borderRadius="full" fontSize="10px" px={2.5} py={0.5}>
                Slot: {order.deliverySlot.label} ({order.deliverySlot.window})
              </Badge>
            )}
          </Flex>
        )}
      </Box>

      <Box h="8px" bg={sectionBg} />

      {/* Items */}
      <Box px={4} py={4}>
        <SectionLabel
          muted={muted}
          right={
            <Flex align="center" justify="center" h={5} minW={5} px={1.5} borderRadius="full" bg={accentBg}>
              <Text fontSize="10px" fontWeight="700" color={accentTxt}>{order.items?.length ?? 0}</Text>
            </Flex>
          }
        >
          Items
        </SectionLabel>

        <Flex direction="column">
          {order.items?.map((it: any, i: number) => {
            const fulfillment = order.fulfillments?.find((f: any) =>
              it.fulfillment_id ? f.id === it.fulfillment_id : f.item_id === it.item_id
            );
            const itemActionId = it.fulfillment_id || it.item_id;
            const itemStatus  = normalizeFulfillmentStatus(fulfillment?.status);
            const isItemCancelled = itemStatus === "cancelled";
            const isFreebie   = it.unitPrice === 0 || it.productName?.startsWith("[FREE]");
            const name        = it.productName
              ?.replace(/^\[FREE\]\s*/i, "")
              ?.replace(/\s*\(Freebie\)\s*$/i, "")
              ?.trim();
            const lineTotal   = isFreebie ? 0 : it.quantity * it.unitPrice;

            return (
              <Box key={i}>
                {i > 0 && <Box borderTop="1px solid" borderColor={border} my={3} />}
                <Flex gap={3} align="start" opacity={isItemCancelled ? 0.6 : 1}>
                  {/* Thumbnail */}
                  <Box h="52px" w="52px" borderRadius="12px" overflow="hidden"
                    flexShrink={0} border="1px solid" borderColor={border} bg={inputBg}>
                    {it.productImage
                      ? <Image src={it.productImage} alt="" h="100%" w="100%" objectFit="cover" />
                      : <Flex h="full" align="center" justify="center"><Icon as={FiPackage} boxSize={5} color={sub} /></Flex>}
                  </Box>

                  <Box flex={1} minW={0}>
                    {/* Name + total */}
                    <Flex align="start" justify="space-between" gap={2}>
                      <Flex align="center" gap={1.5} flex={1} minW={0}>
                        <Text fontSize="13px" fontWeight="700" color={text}
                          textDecoration={isItemCancelled ? "line-through" : undefined}
                          noOfLines={1} title={name} lineHeight="1.4">
                          {name}
                        </Text>
                        {isItemCancelled && (
                          <Badge colorScheme="red" borderRadius="full" fontSize="9px" px={1.5} flexShrink={0}>
                            Cancelled
                          </Badge>
                        )}
                      </Flex>
                      <Text fontSize="13px" fontWeight="800" flexShrink={0} letterSpacing="-0.02em"
                        color={isFreebie ? greenTxt : text}>
                        {isFreebie ? "FREE" : fmt(lineTotal)}
                      </Text>
                    </Flex>

                    {/* Qty + freebie badge */}
                    <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                      <Text fontSize="11.5px" color={muted}>
                        Qty {it.quantity}{it.unitPrice > 0 ? ` · ${fmt(it.unitPrice)}` : ""}
                        {getVariantLabel(it.variant) ? ` · ${getVariantLabel(it.variant)}` : ""}
                      </Text>
                      {isFreebie && (
                        <Flex align="center" gap={1} bg={greenBg} color={greenTxt}
                          borderRadius="full" px={1.5} py={0.5} fontSize="9px" fontWeight="700"
                          textTransform="uppercase" letterSpacing="0.05em">
                          <Icon as={FiGift} boxSize={2.5} />
                          Freebie
                        </Flex>
                      )}
                    </Flex>

                    {/* Status inline */}
                    <Flex align="center" gap={2} mt={1.5}>
                      <Text fontSize="11px" color={sub} fontWeight="500" flexShrink={0}>Status</Text>
                      <Select size="xs" value={itemStatus}
                        onChange={(e) => doItemStatus(itemActionId, e.target.value)}
                        isDisabled={isUpdating || !itemActionId}
                        bg={inputBg} border="1px solid" borderColor={border}
                        borderRadius="lg" h="26px" fontSize="11px" fontWeight="600"
                        color={text} flex={1} maxW="140px"
                        _focus={{ boxShadow: `0 0 0 2px ${accent}25` }}>
                        {ORDER_ITEM_STATUS_OPTIONS.map((option) => {
                          const isCurrent = option.value === itemStatus;
                          const isAllowed = isCurrent || canTransitionOrderItemStatus(itemStatus, option.value, order.fulfillmentMode);
                          return (
                            <option key={option.value} value={option.value} disabled={!isAllowed}>
                              {option.label}
                            </option>
                          );
                        })}
                      </Select>
                    </Flex>
                    {pendingCancelItemId === it.fulfillment_id && (
                      <Box mt={2} p={2.5} borderRadius="lg" bg={sectionBg} border="1px solid" borderColor="red.300">
                        <Text fontSize="11px" fontWeight="700" color={text} mb={1.5}>
                          Reason for cancelling item
                        </Text>
                        <Textarea
                          size="xs"
                          rows={2}
                          placeholder="e.g. Item out of stock"
                          value={itemCancelReason}
                          onChange={(e) => setItemCancelReason(e.target.value)}
                          mb={1.5}
                        />
                        <Flex gap={1.5}>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              setPendingCancelItemId(null);
                              setItemCancelReason("");
                            }}
                            isDisabled={isUpdating}
                          >
                            Discard
                          </Button>
                          <Button
                            size="xs"
                            colorScheme="red"
                            isLoading={isUpdating}
                            onClick={() => {
                              const trimmed = itemCancelReason.trim();
                              if (trimmed.length < 3) {
                                toast({ title: "Reason required (min 3 chars)", status: "warning", duration: 2500 });
                                return;
                              }
                              doItemStatus(it.fulfillment_id, "cancelled", trimmed);
                            }}
                          >
                            Confirm
                          </Button>
                        </Flex>
                      </Box>
                    )}
                  </Box>
                </Flex>
              </Box>
            );
          })}
        </Flex>
      </Box>

      <Box h="8px" bg={sectionBg} />

      {/* Payment */}
      <Box px={4} py={4}>
        <SectionLabel
          muted={muted}
          right={
            <Flex align="center" gap={1.5} bg={inputBg} borderRadius="full"
              px={2} py={0.5} fontSize="10.5px" fontWeight="600" color={muted}>
              <Icon as={isOnline ? FiCreditCard : FiDollarSign} boxSize={3} />
              {isOnline ? "Online" : "COD"}
            </Flex>
          }
        >
          Payment Summary
        </SectionLabel>

        <Flex direction="column" gap={0}>
          {(order.items ?? [])
            .filter((it: any) => Number(it?.unitPrice ?? 0) > 0)
            .map((it: any, i: number) => {
              const f = order.fulfillments?.find((ff: any) => ff.id === it.fulfillment_id);
              const isCancelledLine = normalizeFulfillmentStatus(f?.status) === "cancelled";
              return (
                <Flex key={it.fulfillment_id || i} justify="space-between" align="start" gap={3}
                  py={2.5} borderBottom="1px solid" borderColor={border} opacity={isCancelledLine ? 0.6 : 1}>
                  <Text fontSize="12.5px" color={muted} flex={1} noOfLines={1} title={it.productName}
                    textDecoration={isCancelledLine ? "line-through" : undefined}>
                    {it.productName} (×{it.quantity || 1}){isCancelledLine ? " • Cancelled" : ""}
                  </Text>
                  <Text fontSize="12.5px" fontWeight="700" color={text} flexShrink={0}
                    textDecoration={isCancelledLine ? "line-through" : undefined}>
                    {fmt(Number(it.unitPrice || 0) * Number(it.quantity || 1))}
                  </Text>
                </Flex>
              );
            })}

          {hasFreebies && (
            <Flex justify="space-between" align="center" py={2.5} borderBottom="1px solid" borderColor={border}>
              <Flex align="center" gap={1.5}>
                <Icon as={FiGift} boxSize={3.5} color={greenTxt} />
                <Text fontSize="12.5px" color={greenTxt} fontWeight="600">Freebie included</Text>
              </Flex>
              <Text fontSize="12.5px" fontWeight="700" color={greenTxt}>FREE</Text>
            </Flex>
          )}

          {discountValue > 0 && (
            <Flex justify="space-between" align="center" py={2.5} borderBottom="1px solid" borderColor={border}>
              <Text fontSize="12.5px" color={greenTxt}>Offer Discount</Text>
              <Text fontSize="12.5px" fontWeight="700" color={greenTxt}>-{fmt(discountValue)}</Text>
            </Flex>
          )}

          {couponDiscountValue > 0 && (
            <Flex justify="space-between" align="center" py={2.5} borderBottom="1px solid" borderColor={border}>
              <HStack spacing={2}>
                <Text fontSize="12.5px" color={greenTxt}>Coupon Discount</Text>
                {order?.couponCode && (
                  <Badge colorScheme="purple" borderRadius="full" fontSize="9px" px={2}>
                    {order.couponCode}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="12.5px" fontWeight="700" color={greenTxt}>-{fmt(couponDiscountValue)}</Text>
            </Flex>
          )}

          {walletDiscountValue > 0 && (
            <Flex justify="space-between" align="center" py={2.5} borderBottom="1px solid" borderColor={border}>
              <Text fontSize="12.5px" color={greenTxt}>Wallet Points Redeemed</Text>
              <Text fontSize="12.5px" fontWeight="700" color={greenTxt}>-{fmt(walletDiscountValue)}</Text>
            </Flex>
          )}

          {taxValue > 0 && (
            <Flex justify="space-between" align="center" py={2.5} borderBottom="1px solid" borderColor={border}>
              <Text fontSize="12.5px" color={muted}>Tax &amp; charges</Text>
              <Text fontSize="12.5px" fontWeight="700" color={text}>{fmt(taxValue)}</Text>
            </Flex>
          )}

          {deliveryValue > 0 && (
            <Flex justify="space-between" align="center" py={2.5} borderBottom="1px solid" borderColor={border}>
              <Text fontSize="12.5px" color={muted}>Delivery charges</Text>
              <Text fontSize="12.5px" fontWeight="700" color={text}>{fmt(deliveryValue)}</Text>
            </Flex>
          )}

          <Flex justify="space-between" align="center" pt={3}>
            <Text fontSize="14px" fontWeight="700" color={text}>Total</Text>
            <Text fontSize="22px" fontWeight="900" color={text} letterSpacing="-0.04em">
              {fmt(totalValue)}
            </Text>
          </Flex>

          <Flex mt={3} align="center" justify="space-between"
            bg={isPaid ? greenBg : warnBg} borderRadius="xl" px={3} py={2.5}>
            <Text fontSize="12.5px" fontWeight="700" color={isPaid ? greenTxt : warnTxt}>
              {order.paymentStatus === "refunded"
                ? "↩ Payment refunded"
                : order.paymentStatus === "refund_initiated"
                ? "⏳ Refund initiated"
                : isPaid
                ? "✓ Payment received"
                : "⏳ Payment pending"}
            </Text>
            <Text fontSize="10px" fontWeight="700" color={isPaid ? greenTxt : warnTxt}
              textTransform="uppercase" letterSpacing="0.08em">
              {order.paymentStatus}
            </Text>
          </Flex>
        </Flex>
      </Box>

      {/* Activity */}
      {order.statusHistory?.length > 0 && (
        <>
          <Box h="8px" bg={sectionBg} />
          <Box px={4} py={4}>
            <SectionLabel
              muted={muted}
              right={
                <Box as="button" onClick={() => setShowHistory(v => !v)}
                  fontSize="11px" fontWeight="600" color={accentTxt}>
                  {showHistory ? "Collapse" : "Show all"}
                </Box>
              }
            >
              Activity
            </SectionLabel>

            <Flex direction="column">
              {([...order.statusHistory].reverse().slice(0, showHistory ? undefined : 3) as any[])
                .map((h: any, i: number, arr: any[]) => {
                  const historyEntry = parseHistoryStatus(order, h.status);
                  const historyStatusMeta = historyEntry.isItemStatus
                    ? getOrderStatusMeta(historyEntry.status)
                    : null;

                  return (
                    <Flex key={i} gap={3}>
                    <Flex direction="column" align="center" flexShrink={0} w="22px">
                      <Flex h={6} w={6} align="center" justify="center" borderRadius="full"
                        bg={i === 0 ? accent : inputBg} color={i === 0 ? "white" : sub} flexShrink={0}>
                        <Icon as={FiArrowRight} boxSize={2.5} />
                      </Flex>
                      {i < arr.length - 1 && (
                        <Box w="1px" flex={1} minH="14px" bg={border} my={1} />
                      )}
                    </Flex>
                    <Box pb={i < arr.length - 1 ? 3 : 0} pt={0.5} flex={1} minW={0}>
                      {historyEntry.isItemStatus ? (
                        <Flex align="center" gap={2} minW={0} wrap="wrap">
                          <Text fontSize="12.5px" fontWeight="600" color={text} lineHeight="1.4" noOfLines={1}>
                            {historyEntry.title}
                          </Text>
                          {historyStatusMeta ? (
                            <Badge
                              colorScheme={historyStatusMeta.colorScheme}
                              borderRadius="full"
                              px={2}
                              py={0.5}
                              fontSize="10px"
                              fontWeight="700"
                              textTransform="capitalize"
                            >
                              {historyStatusMeta.label}
                            </Badge>
                          ) : null}
                        </Flex>
                      ) : (
                        <Text fontSize="12.5px" fontWeight="600" color={text} lineHeight="1.4" isTruncated>
                          {historyEntry.title}
                        </Text>
                      )}
                      <Text fontSize="11px" color={sub} mt={0.5}>
                        {h.timestamp ? format(new Date(h.timestamp), "d MMM yyyy · h:mm a") : "—"}
                      </Text>
                    </Box>
                    </Flex>
                  );
                })}
            </Flex>
          </Box>
        </>
      )}

      <Box h="4px" />
    </Box>
  );

  const headerContent = (
    <Box w="full">
      <Text mt={0.5} fontSize="17px" fontWeight="800" color={text} letterSpacing="-0.02em">
        Order Details
      </Text>
      <Text fontSize="11px" color={muted} mt={0.5}>
        {order.orderId}
      </Text>

      <Flex mt={2} gap={1.5} flexWrap="wrap">
        {[
          { icon: FiPackage, label: `${order.items?.length ?? 0} items`, warn: false },
          { icon: isOnline ? FiCreditCard : FiDollarSign, label: isOnline ? "Online" : "Cash on delivery", warn: false },
          {
            icon: isPaid ? FiCheck : FiClock,
            label:
              order.paymentStatus === "refunded"
                ? "Refunded"
                : order.paymentStatus === "refund_initiated"
                ? "Refund initiated"
                : isPaid
                ? "Payment received"
                : "Payment pending",
            warn: !isPaid,
          },
        ].map((c, i) => (
          <Flex key={i} align="center" gap={1.5}
            bg={c.warn ? warnBg : accentBg}
            color={c.warn ? warnTxt : accentTxt}
            borderRadius="full" px={2.5} py={0.5} fontSize="10px" fontWeight="600">
            <Icon as={c.icon} boxSize={3} />
            {c.label}
          </Flex>
        ))}
      </Flex>
    </Box>
  );

const footerButtons = (
  <Flex
    w="full"
    gap={2.5}
    justifyContent={{ base: "flex-end", md: "stretch" }}
  >
    <Button
      h="42px"
      variant="outline"
      borderRadius="xl"
      fontSize="13px"
      fontWeight="700"
      borderColor={border}
      color={text}
      bg="transparent"
      _hover={{ bg: inputBg }}
      onClick={onClose}
      px={5}
      flexShrink={0}
    >
      Close
    </Button>

    <Button
      flex={{ base: "0 0 auto", md: 1 }}
      h="42px"
      borderRadius="xl"
      fontSize="13px"
      fontWeight="700"
      bg="brand.500"
      color="white"
      _hover={{ bg: "brand.600" }}
      _active={{ bg: "brand.700" }}
      leftIcon={<Icon as={FiPrinter} boxSize={4} />}
      transition="background 0.15s"
      onClick={() => void handlePrintInvoice()}
      isLoading={isPrinting}
      px={5}
    >
      Print Invoice
    </Button>
  </Flex>
);

  if (isCompact) {
    return (
      <BottomSheetDrawer
        isOpen={isOpen}
        onClose={onClose}
        size="full"
        title="Order Details"
        bodyProps={{ p: 0 }}
        footer={footerButtons}
      >
        {renderOrderContent()}
      </BottomSheetDrawer>
    );
  }

  return (
    <CustomDrawer
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      width={{ base: "100%", md: "560px", lg: "620px" }}
      title={headerContent}
      bodyProps={{ p: 0 }}
      footer={footerButtons}
    >
      {renderOrderContent()}
    </CustomDrawer>
  );
});

export default OrderDrawer;
