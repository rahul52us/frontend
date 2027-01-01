import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";

export const SERVICE_CATEGORIES = [
  { key: "electrician", name: "Electrician", emoji: "💡" },
  { key: "plumber", name: "Plumber", emoji: "🚰" },
  { key: "ac_repair", name: "AC & Fridge", emoji: "❄️" },
  { key: "appliance", name: "Appliance Repair", emoji: "🔧" },
  { key: "parlour", name: "Parlour at Home", emoji: "💇" },
];

export const getCategoryName = (key?: string) => SERVICE_CATEGORIES.find((item) => item.key === key)?.name || "Service";

export type BookingStatus =
  | "pending_payment" | "expired" | "booked" | "on_the_way" | "in_progress" | "work_done" | "disputed" | "completed" | "cancelled";

export interface BookingLine {
  _id: string;
  kind: "service" | "urgent" | "extra" | "part";
  title: string;
  price: number;
  quantity: number;
  note?: string;
  photo?: string;
  status: "held" | "proposed" | "approved" | "declined" | "removed";
  stock?: string;
}

export interface ProofPhoto { url: string; at: string; metersAway?: number }

export interface ServiceBooking {
  _id: string;
  bookingNo: string;
  status: BookingStatus;
  startAt: string;
  isUrgent?: boolean;
  company: string;
  offering: string;
  service: { name: string; category: string; priceType: string; durationMinutes: number; guaranteeDays: number };
  shop?: { _id: string; name: string; phone?: string } | null;
  technician?: { _id: string; name: string; phone?: string; photo?: string } | null;
  address: { fullName?: string; phone?: string; text: string; landmark?: string; lat?: number; lng?: number };
  problem?: { text?: string; photos?: string[]; diagnosis?: Diagnosis | null };
  lines: BookingLine[];
  total: number;
  due: number;
  paidOnline: number;
  paidCash: number;
  paymentMode: "online" | "cash" | "free";
  lateCancelFee: number;
  refund?: { amount: number; status: string; error?: string };
  startOtp?: string;
  beforePhotos: ProofPhoto[];
  afterPhotos: ProofPhoto[];
  guaranteeUntil?: string;
  guaranteeOf?: string;
  dispute?: { reason?: string; photos?: string[]; answer?: string };
  cancelReason?: string;
  cancelledBy?: string;
  settlement?: { status: string; total: number; commission: number; payable: number };
  isLate?: boolean;
  canClaimGuarantee?: boolean;
  payBefore?: string;
  autoAcceptAt?: string;
}

export interface Diagnosis {
  category: string;
  problem: string;
  urgency: "low" | "medium" | "high";
  safetyTip: string;
  estimateMin: number;
  estimateMax: number;
  parts: string[];
  source: "ai" | "rules";
}

export const STATUS_VIEW: Record<BookingStatus, { label: string; color: string; note: string }> = {
  pending_payment: { label: "Payment pending", color: "orange", note: "Pay to confirm. Your time is held for 15 minutes." },
  expired: { label: "Not paid", color: "gray", note: "The time was released because it was not paid for." },
  booked: { label: "Booked", color: "blue", note: "The technician will come at the booked time." },
  on_the_way: { label: "On the way", color: "purple", note: "Give the start code only after the technician reaches you." },
  in_progress: { label: "Work going on", color: "purple", note: "Nothing is added to your bill without your yes." },
  work_done: { label: "Check the work", color: "orange", note: "Look at the work, then accept it or report a problem." },
  disputed: { label: "Problem reported", color: "red", note: "The shop has been told. Your payment is on hold." },
  completed: { label: "Completed", color: "green", note: "Work accepted. Thank you!" },
  cancelled: { label: "Cancelled", color: "red", note: "This booking was cancelled." },
};

export const formatRupees = (value: number) =>
  `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;

export const formatWhen = (value?: string | Date | null) =>
  value
    ? new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "";

export const formatDay = (value?: string | Date | null) =>
  value ? new Date(value).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }) : "";

export const formatTime = (value: string | Date) =>
  new Date(value).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

export const formatMinutes = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr${minutes % 60 ? ` ${minutes % 60} min` : ""}`;

/** 2027-01-05, counted in Indian time whatever the phone is set to. */
export const indianDay = (offsetDays = 0) =>
  new Date(Date.now() + 5.5 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const getErrorMessage = (error: any) =>
  error?.response?.data?.message || (typeof error?.message === "string" && error.message) || "Please try again.";

export const newRequestId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;

// ---------------------------------------------------------------- photos

const MAX_SIDE = 1280;
const VIDEO_FRAMES = 3;

const toJpeg = (source: CanvasImageSource, width: number, height: number): string => {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.75);
};

const readImage = (url: string) =>
  new Promise<string>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(toJpeg(image, image.naturalWidth, image.naturalHeight));
    image.onerror = () => reject(new Error("This photo could not be opened. Please try another one."));
    image.src = url;
  });

/** A short video is turned into three still pictures on the phone, so nothing heavy is uploaded. */
const readVideo = (url: string) =>
  new Promise<string[]>((resolve, reject) => {
    const video = document.createElement("video");
    const fail = () => reject(new Error("This video could not be opened. Please add a photo instead."));
    const timer = setTimeout(fail, 20000);
    const frames: string[] = [];
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const next = () => {
      const length = Number.isFinite(video.duration) ? video.duration : 1;
      video.currentTime = Math.max(0.01, (length * (frames.length + 0.5)) / VIDEO_FRAMES);
    };
    video.onloadeddata = next;
    video.onseeked = () => {
      frames.push(toJpeg(video, video.videoWidth, video.videoHeight));
      if (frames.length < VIDEO_FRAMES) next();
      else {
        clearTimeout(timer);
        resolve(frames);
      }
    };
    video.onerror = () => {
      clearTimeout(timer);
      fail();
    };
    video.src = url;
  });

/** Small JPEG pictures of the chosen photos and videos, ready to send. */
export const readPhotos = async (files: File[]): Promise<string[]> => {
  const photos: string[] = [];
  for (const file of files) {
    const url = URL.createObjectURL(file);
    try {
      if (file.type.startsWith("video/")) photos.push(...(await readVideo(url)));
      else photos.push(await readImage(url));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return photos;
};

/** Where the phone is now. Null when the user says no; the work can still go on. */
export const readPlace = async (): Promise<{ lat: number; lng: number } | null> => {
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Geolocation")) {
    try {
      const perms = await Geolocation.checkPermissions();
      if (perms.location !== "granted" && perms.coarseLocation !== "granted") {
        const req = await Geolocation.requestPermissions();
        if (req.location !== "granted" && req.coarseLocation !== "granted") {
          return null;
        }
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      });
      if (pos?.coords) {
        return { lat: pos.coords.latitude, lng: pos.coords.longitude };
      }
    } catch {
      // fall through to browser geolocation
    }
  }

  return new Promise<{ lat: number; lng: number } | null>((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    const timer = setTimeout(() => resolve(null), 9000);
    const done = (place: { lat: number; lng: number } | null) => {
      clearTimeout(timer);
      resolve(place);
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => done({ lat: coords.latitude, lng: coords.longitude }),
      () => done(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
};

// ---------------------------------------------------------------- payment

const loadRazorpay = () =>
  new Promise<void>((resolve, reject) => {
    if ((window as any).Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("The payment page could not open. Check your internet and try again."));
    };
    document.body.appendChild(script);
  });

/** Opens Razorpay. Gives the payment details, or null when the user closes it without paying. */
export const openPayment = async (order: { id: string; amount: number; currency: string }, user: any, description: string): Promise<any | null> => {
  const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!key) throw new Error("Online payment is not set up yet.");
  const options: any = {
    key, amount: order.amount, currency: order.currency, order_id: order.id, name: "Business Sahayata", description,
    prefill: { name: user?.name || "", contact: user?.phone || "" },
  };
  const { Capacitor } = await import("@capacitor/core");
  if (Capacitor.isNativePlatform()) {
    const { Checkout } = await import("capacitor-razorpay");
    const result: any = await Checkout.open(options).catch(() => null);
    const paid = typeof result?.response === "string" ? JSON.parse(result.response) : result?.response || result;
    return paid?.razorpay_payment_id ? paid : null;
  }
  await loadRazorpay();
  return new Promise((resolve) => {
    const page = new (window as any).Razorpay({ ...options, handler: resolve, modal: { ondismiss: () => resolve(null) } });
    page.open();
  });
};
