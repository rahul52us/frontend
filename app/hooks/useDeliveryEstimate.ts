"use client";

import axios from "axios";
import { useEffect, useMemo, useRef, useState } from "react";

export interface DeliveryEstimateState {
  deliveryFee: number;
  isFreeDelivery: boolean;
  freeDeliveryAbove: number;
  freeDeliveryEligible: boolean;
  amountToFreeDelivery: number;
  distanceKm: number | null;
  deliveryPartner?: "platform" | "seller" | "pickup";
}

export function useDeliveryEstimate(
  cartItems: any[],
  shippingAddress: any,
  fulfillmentMode: "delivery" | "pickup" = "delivery"
) {
  const { estimateItems, totalSubtotal } = useMemo(() => {
    const itemsList: Array<{ productId: string; quantity: number }> = [];
    let sum = 0;
    for (const item of cartItems || []) {
      const prod = item?.product || item;
      if (!prod) continue;
      const base = Number(prod.price ?? item?.unitPrice) || 0;
      const disc = Number(prod.discountPrice);
      const price = Number.isFinite(disc) && disc > 0 && disc < base ? disc : base;
      const qty = Math.max(1, Number(item?.quantity || 1));
      sum += price * qty;
      const pid = String(prod._id || prod.id || item?.productId || "");
      if (/^[a-fA-F0-9]{24}$/.test(pid)) {
        itemsList.push({ productId: pid, quantity: qty });
      }
    }
    return {
      estimateItems: itemsList,
      totalSubtotal: sum,
    };
  }, [cartItems]);

  const fallbackState: DeliveryEstimateState = useMemo(() => {
    if (fulfillmentMode === "pickup" || totalSubtotal <= 0) {
      return {
        deliveryFee: 0,
        isFreeDelivery: true,
        freeDeliveryAbove: 500,
        freeDeliveryEligible: true,
        amountToFreeDelivery: 0,
        distanceKm: null,
      };
    }
    const isFree = totalSubtotal > 500;
    return {
      deliveryFee: isFree ? 0 : 50,
      isFreeDelivery: isFree,
      freeDeliveryAbove: 500,
      freeDeliveryEligible: true,
      amountToFreeDelivery: isFree ? 0 : Math.max(1, Math.ceil(501 - totalSubtotal)),
      distanceKm: null,
    };
  }, [fulfillmentMode, totalSubtotal]);

  const [estimate, setEstimate] = useState<DeliveryEstimateState>(fallbackState);

  const addressKey = useMemo(() => {
    if (!shippingAddress) return "";
    return JSON.stringify({
      point: shippingAddress.location?.coordinates ?? "",
      lat: shippingAddress.latitude ?? shippingAddress.lat ?? shippingAddress.coordinates?.[1] ?? "",
      lng: shippingAddress.longitude ?? shippingAddress.lng ?? shippingAddress.coordinates?.[0] ?? "",
      id: shippingAddress._id || shippingAddress.id || "",
    });
  }, [shippingAddress]);

  const itemsKey = useMemo(() => JSON.stringify(estimateItems), [estimateItems]);
  const latestPayloadRef = useRef({ estimateItems, shippingAddress, fallbackState });
  latestPayloadRef.current = { estimateItems, shippingAddress, fallbackState };

  useEffect(() => {
    const {
      estimateItems: curItems,
      shippingAddress: curAddr,
      fallbackState: curFallback,
    } = latestPayloadRef.current;
    if (!curItems.length || totalSubtotal <= 0 || fulfillmentMode === "pickup") {
      setEstimate(curFallback);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      axios
        .post("/order/delivery-estimate", {
          items: curItems,
          shippingAddress: curAddr || undefined,
          fulfillmentMode,
        })
        .then((res) => {
          const data = res?.data?.data;
          if (!cancelled && data && typeof data.deliveryFee === "number") {
            setEstimate({
              deliveryFee: Number(data.deliveryFee || 0),
              isFreeDelivery: Boolean(data.isFreeDelivery),
              freeDeliveryAbove: Number(data.freeDeliveryAbove ?? 500),
              freeDeliveryEligible: data.freeDeliveryEligible !== false,
              amountToFreeDelivery: Number(data.amountToFreeDelivery || 0),
              distanceKm:
                data.distanceKm !== null && data.distanceKm !== undefined
                  ? Number(data.distanceKm)
                  : null,
              deliveryPartner: data.deliveryPartner || "platform",
            });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setEstimate(curFallback);
          }
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [addressKey, fulfillmentMode, itemsKey, totalSubtotal]);

  return estimate;
}
