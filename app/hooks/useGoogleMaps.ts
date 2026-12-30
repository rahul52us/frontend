"use client";

import { useEffect, useState } from "react";

export type GoogleMapsState = "loading" | "ready" | "failed";

const SCRIPT_ID = "google-maps-script";
const LOAD_TIMEOUT_MS = 12000;

const isReady = () => typeof (window as any).google?.maps?.Map === "function";

/** Loads Google Maps once per page and shares the script with the other location screens. */
export const useGoogleMaps = (): GoogleMapsState => {
  const [state, setState] = useState<GoogleMapsState>("loading");

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.replace(/['"]/g, "");
    if (!isReady() && !apiKey) {
      setState("failed");
      return;
    }

    let finished = false;
    const startedAt = Date.now();
    const finish = (next: GoogleMapsState) => {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      setState(next);
    };
    const check = async () => {
      if (isReady()) {
        const maps = (window as any).google.maps;
        // Another page may have loaded the map without the search library
        if (!maps.places && maps.importLibrary) await maps.importLibrary("places").catch(() => {});
        finish("ready");
      } else if (Date.now() - startedAt > LOAD_TIMEOUT_MS) {
        finish("failed");
      }
    };
    const timer = setInterval(() => void check(), 200);

    // Google calls this when the key is wrong or not allowed on this site
    const previousAuthFailure = (window as any).gm_authFailure;
    const onAuthFailure = () => {
      previousAuthFailure?.();
      finished = true;
      clearInterval(timer);
      setState("failed");
    };
    (window as any).gm_authFailure = onAuthFailure;

    let script = document.querySelector<HTMLScriptElement>(
      'script[src*="maps.googleapis.com/maps/api/js"]'
    );
    if (!isReady() && !script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      document.head.appendChild(script);
    }
    const onError = () => {
      script?.remove(); // lets the next open try again
      finish("failed");
    };
    script?.addEventListener("error", onError);
    void check();

    return () => {
      finished = true;
      clearInterval(timer);
      script?.removeEventListener("error", onError);
      if ((window as any).gm_authFailure === onAuthFailure) {
        (window as any).gm_authFailure = previousAuthFailure;
      }
    };
  }, []);

  return state;
};
