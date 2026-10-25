import { createFileRoute } from "@tanstack/react-router";
import { generateImage, imageSettings, productPhotoPrompt } from "@/lib/image-gateway.server";

export const Route = createFileRoute("/api/generate-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Only signed-in staff/owner may generate; token is validated by Supabase below.
        const auth = request.headers.get("authorization");
        if (!auth?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });

        const { createClient } = await import("@supabase/supabase-js");
        const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
          global: { headers: { Authorization: auth } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: isStaff } = await supabase.rpc("is_staff", { _user_id: (await supabase.auth.getUser()).data.user?.id ?? "" });
        if (!isStaff) return new Response("Forbidden", { status: 403 });

        const body = (await request.json()) as { name?: string; category?: string; stream?: boolean };
        const name = (body.name ?? "").trim();
        if (!name) return new Response("Product name is required", { status: 400 });

        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const prompt = productPhotoPrompt(name.slice(0, 200), body.category?.slice(0, 100));
        const upstream = await generateImage({ ...imageSettings, apiKey }, prompt, body.stream !== false);
        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
