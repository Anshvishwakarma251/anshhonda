import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, tool, stepCountIs, type UIMessage } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { SHOP } from "@/lib/shop";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages } = (await request.json()) as { messages: UIMessage[] };
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const auth = request.headers.get("authorization");
        if (!auth?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });

        const { createClient } = await import("@supabase/supabase-js");
        const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
          global: { headers: { Authorization: auth } },
          auth: { persistSession: false, autoRefreshToken: false },
        });

        const gateway = createLovableAiGatewayProvider(key);
        const model = gateway("google/gemini-2.5-flash");

        const tools = {
          get_stats: tool({
            description: "Get overall showroom statistics: total customers, bikes in stock, spare items count, total sales this month, etc.",
            inputSchema: z.object({}),
            execute: async () => {
              const startMonth = new Date(); startMonth.setDate(1); startMonth.setHours(0, 0, 0, 0);
              const [c, bs, ss, bSales, srv, spSales] = await Promise.all([
                supabase.from("customers").select("id", { count: "exact", head: true }),
                supabase.from("bike_stock").select("id", { count: "exact", head: true }).eq("status", "available"),
                supabase.from("spares_stock").select("id, quantity, unit_price"),
                supabase.from("bike_sales").select("total").gte("sold_at", startMonth.toISOString()),
                supabase.from("services").select("total").gte("service_date", startMonth.toISOString()),
                supabase.from("spare_sales").select("total").gte("sold_at", startMonth.toISOString()),
              ]);
              const sum = (rows: any[] | null) => (rows ?? []).reduce((a, b) => a + Number(b.total ?? 0), 0);
              return {
                total_customers: c.count, bikes_available: bs.count,
                spare_items_count: ss.data?.length ?? 0,
                spare_stock_value: (ss.data ?? []).reduce((a, b) => a + Number(b.quantity) * Number(b.unit_price), 0),
                month_bike_sales: sum(bSales.data), month_service_revenue: sum(srv.data), month_spares_revenue: sum(spSales.data),
                month_total_revenue: sum(bSales.data) + sum(srv.data) + sum(spSales.data),
              };
            },
          }),
          list_bikes_in_stock: tool({
            description: "List bikes currently available in stock with model, color, chassis no, and price.",
            inputSchema: z.object({ model_filter: z.string().optional() }),
            execute: async ({ model_filter }) => {
              let q = supabase.from("bike_stock").select("model, variant, color, chassis_no, price").eq("status", "available");
              if (model_filter) q = q.ilike("model", `%${model_filter}%`);
              const { data } = await q.limit(50);
              return data ?? [];
            },
          }),
          list_spares: tool({
            description: "List spare parts in stock with quantity and price. Use to check low stock.",
            inputSchema: z.object({ low_stock_only: z.boolean().optional(), search: z.string().optional() }),
            execute: async ({ low_stock_only, search }) => {
              let q = supabase.from("spares_stock").select("name, part_no, category, quantity, unit_price, min_quantity");
              if (search) q = q.ilike("name", `%${search}%`);
              const { data } = await q.limit(100);
              const rows = data ?? [];
              return low_stock_only ? rows.filter((r: any) => r.quantity <= r.min_quantity) : rows;
            },
          }),
          search_customers: tool({
            description: "Search customers by name or phone. Returns purchase history.",
            inputSchema: z.object({ query: z.string() }),
            execute: async ({ query }) => {
              const { data } = await supabase.from("customers")
                .select("name, phone, email, address, created_at, bike_sales(invoice_no, bike_model, total, sold_at)")
                .or(`name.ilike.%${query}%,phone.ilike.%${query}%`).limit(20);
              return data ?? [];
            },
          }),
          recent_bike_sales: tool({
            description: "Get recent bike sales records.",
            inputSchema: z.object({ days: z.number().optional() }),
            execute: async ({ days = 30 }) => {
              const since = new Date(Date.now() - days * 86400000).toISOString();
              const { data } = await supabase.from("bike_sales")
                .select("invoice_no, bike_model, bike_variant, total, payment_mode, sold_at, customers(name, phone)")
                .gte("sold_at", since).order("sold_at", { ascending: false }).limit(50);
              return data ?? [];
            },
          }),
          recent_services: tool({
            description: "Get recent service entries.",
            inputSchema: z.object({ days: z.number().optional() }),
            execute: async ({ days = 30 }) => {
              const since = new Date(Date.now() - days * 86400000).toISOString();
              const { data } = await supabase.from("services")
                .select("invoice_no, customer_name, bike_model, service_type, total, service_date")
                .gte("service_date", since).order("service_date", { ascending: false }).limit(50);
              return data ?? [];
            },
          }),
        };

        const result = streamText({
          model,
          system: `Tum ${SHOP.name} showroom (${SHOP.address} ${SHOP.landmark}, Gorakhpur) ka AI assistant ho. Owner aur staff ki madad karte ho.

Tum Hinglish (Roman Hindi + English mix) me reply karte ho — friendly aur short. Jab numbers, lists, ya tables dikhana ho to clean markdown use karo.

Hamesha actual data dekho tool calls se — guess mat karo. Currency rupees (₹) me. Dates Indian format me (DD/MM/YYYY).

Available tools se aap stock, customers, sales, services check kar sakte ho.`,
          messages: await convertToModelMessages(messages),
          tools,
          stopWhen: stepCountIs(50),
        });

        return result.toUIMessageStreamResponse({ originalMessages: messages });
      },
    },
  },
});
