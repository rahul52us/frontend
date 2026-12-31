"use client";

import { useToast } from "@chakra-ui/react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import stores from "../store/stores";

/** `skuKey` is the chosen size/colour when the product keeps stock for each one. */
export function useStockAlert(product: any, skuKey?: string) {
  const { auth: authStore } = stores;
  const router = useRouter();
  const toast = useToast();

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const targetProductId = String(product?.productId || product?._id || product?.id || "").trim();
  const alertUrl = `/product/${encodeURIComponent(targetProductId)}/stock-alert${skuKey ? `?sku=${encodeURIComponent(skuKey)}` : ""}`;
  const isOutOfStock = Number(product?.stock ?? 1) <= 0;

  useEffect(() => {
    if (!isOutOfStock || !authStore.user || !targetProductId) {
      setIsSubscribed(false);
      return;
    }
    let cancelled = false;
    axios
      .get(alertUrl)
      .then((res) => {
        if (!cancelled) {
          setIsSubscribed(Boolean(res?.data?.data?.subscribed));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [alertUrl, authStore.user, isOutOfStock, targetProductId]);

  const toggleStockAlert = useCallback(async () => {
    if (!targetProductId || isLoading) return;
    if (!authStore.user) {
      toast({
        title: "Please login to get notified",
        description: "Sign in so we can alert you as soon as this item is back in stock.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }
    try {
      setIsLoading(true);
      if (isSubscribed) {
        await axios.delete(alertUrl);
        setIsSubscribed(false);
        toast({
          title: "Stock alert removed",
          status: "info",
          duration: 2500,
          isClosable: true,
        });
      } else {
        const res = await axios.post(alertUrl);
        const data = res?.data?.data;
        if (data?.alreadyInStock) {
          toast({
            title: "Already back in stock!",
            description: "Refreshing availability...",
            status: "success",
            duration: 3000,
            isClosable: true,
          });
          router.refresh();
          return;
        }
        setIsSubscribed(true);
        toast({
          title: "You're on the list!",
          description: data?.message || "We'll notify you as soon as it's back in stock.",
          status: "success",
          duration: 3500,
          isClosable: true,
        });
      }
    } catch (err: any) {
      toast({
        title: "Could not update stock alert",
        description: err?.response?.data?.message || err?.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  }, [alertUrl, authStore.user, isLoading, isSubscribed, targetProductId, router, toast]);

  return {
    isOutOfStock,
    isAlertSubscribed: isSubscribed,
    isAlertLoading: isLoading,
    handleToggleStockAlert: toggleStockAlert,
  };
}
