"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

// Özel teklifi (paketi) olan restoranların kimlikleri. Tüm kartlar tek bir istek paylaşır.
let cache: Promise<Set<string>> | null = null;

function load(): Promise<Set<string>> {
  if (!cache) {
    cache = Promise.resolve(
      supabase
        .from("bundles")
        .select("restaurant_id")
        .eq("active", true)
        .then(({ data, error }) =>
          error ? new Set<string>() : new Set<string>((data ?? []).map((r) => r.restaurant_id as string))
        )
    ).catch(() => new Set<string>());
  }
  return cache;
}

export function useOfferRestaurants(): Set<string> {
  const [ids, setIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    let alive = true;
    load().then((s) => {
      if (alive) setIds(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  return ids;
}
