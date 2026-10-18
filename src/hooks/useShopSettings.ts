import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SHOP } from "@/lib/shop";

export type ShopSettings = {
  id: number;
  name: string;
  tagline: string;
  address: string;
  landmark: string;
  phone: string;
  logo_url: string | null;
};

export const DEFAULT_SHOP: ShopSettings = {
  id: 1,
  name: SHOP.name,
  tagline: SHOP.tagline,
  address: SHOP.address,
  landmark: SHOP.landmark,
  phone: SHOP.phone,
  logo_url: null,
};

export function useShopSettings() {
  const q = useQuery({
    queryKey: ["shop_settings"],
    queryFn: async (): Promise<ShopSettings> => {
      const { data, error } = await supabase
        .from("shop_settings")
        .select("id,name,tagline,address,landmark,phone,logo_url")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      const settings = (data as ShopSettings) ?? DEFAULT_SHOP;
      return {
        ...settings,
        landmark: settings.landmark.replace("Indian Oil Petrol Pump ke saamne", "Opposite Indian Oil Petrol Pump"),
      };
    },
    staleTime: 60_000,
  });
  return { shop: q.data ?? DEFAULT_SHOP, isLoading: q.isLoading, refetch: q.refetch };
}
