"use client";

import axios from "axios";
import { useEffect, useMemo, useState } from "react";

export interface DeliveryEstimateState {
  deliveryFee: number;
  isFreeDelivery: boolean;
  freeDeliveryAbove: number;
  freeDeliveryEligible: boolean;
  amountToFreeDelivery: number;
  distanceKm: number | null;
}

export function useDeliveryEstimate(
  cartItems: any[],
  shippingAddress: any,
  fulfillmentMode: "delivery" | "pickup" = "delivery"
) {
  const { groups, totalSubtotal } = useMemo(() => {
    const map = new Map<string, number>();
    let sum = 0;
    for (const item of cartItems || []) {
      const prod = item?.product;
      if (!prod) continue;
      const price = Number(prod.discountPrice ?? prod.price) || 0;
      const qty = Math.max(1, Number(item.quantity || 1));
      const lineTotal = price * qty;
      sum += lineTotal;
      const cid = String(prod.company?._id || prod.company || "");
      if (cid) {
        map.set(cid, (map.get(cid) || 0) + lineTotal);
      }
    }
    return {
      groups: Array.from(map.entries()).map(([companyId, subtotal]) => ({
        companyId,
        subtotal,
      })),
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
      lat: shippingAddress.latitude ?? shippingAddress.lat ?? shippingAddress.coordinates?.[1] ?? "",
      lng: shippingAddress.longitude ?? shippingAddress.lng ?? shippingAddress.coordinates?.[0] ?? "",
      id: shippingAddress._id || shippingAddress.id || "",
    });
  }, [shippingAddress]);

  const groupsKey = useMemo(() => JSON.stringify(groups), [groups]);

  useEffect(() => {
    setEstimate(fallbackState);
    if (!groups.length || totalSubtotal <= 0 || fulfillmentMode === "pickup") {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      axios
        .post("/order/delivery-estimate", {
          groups,
          shippingAddress: shippingAddress || undefined,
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
            });
          }
        })
        .catch(() => {});
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [addressKey, fallbackState, fulfillmentMode, groups, groupsKey, shippingAddress, totalSubtotal]);

  return estimate;
}
