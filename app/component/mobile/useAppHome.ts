"use client";

import axios from "axios";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import stores from "../../store/stores";

export interface AppHome {
  order: { _id: string; status: string; isPickup: boolean; title: string; more: number; count: number } | null;
  booking: { _id: string; name: string; status: string; startAt: string; needsAnswer: boolean } | null;
  shop: { name: string; newOrders: number; openJobs: number } | null;
  technician: { openJobs: number } | null;
}

const FRESH_MS = 30000;
let data: AppHome | null = null;
let owner = "";
let loadedAt = 0;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

export const loadAppHome = async (token: string, isForced = false) => {
  if (owner !== token) {
    owner = token;
    data = null;
    loadedAt = 0;
    tell();
  }
  if (!token || (!isForced && Date.now() - loadedAt < FRESH_MS)) return;
  loadedAt = Date.now();
  try {
    const response = await axios.get("/app/home");
    if (owner !== token) return;
    data = response.data.data;
    tell();
  } catch {
    // The page works without it, so the next visit just tries again
    loadedAt = 0;
  }
};

/** What is going on now for this login as customer, shop and technician. Shared by every place that shows it. */
export const useAppHome = () => {
  const pathname = usePathname();
  const token = String((stores.auth as any).token || "");
  const current = useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => data, () => null);
  useEffect(() => {
    void loadAppHome(token);
    const refresh = () => { if (!document.hidden) void loadAppHome(token); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [token, pathname]);
  return token ? current : null;
};
