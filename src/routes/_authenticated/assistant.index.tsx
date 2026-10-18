import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/assistant/")({
  head: () => ({ meta: [
    { title: "AI Assistant | Ansh Honda" },
    { name: "description", content: "Open your Ansh Honda showroom assistant for stock, sales, customers, and services." },
    { property: "og:title", content: "AI Assistant | Ansh Honda" },
    { property: "og:description", content: "Open your Ansh Honda showroom assistant for stock, sales, customers, and services." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AssistantIndex,
});

function AssistantIndex() {
  const navigate = useNavigate();
  useEffect(() => { void bootstrap(); }, []);

  async function bootstrap() {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;
    const { data: existing } = await supabase.from("chat_threads")
      .select("id").eq("user_id", user.user.id).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (existing) {
      navigate({ to: "/assistant/$threadId", params: { threadId: existing.id }, replace: true });
      return;
    }
    const { data: created } = await supabase.from("chat_threads")
      .insert({ user_id: user.user.id, title: "New chat" }).select().single();
    if (created) navigate({ to: "/assistant/$threadId", params: { threadId: created.id }, replace: true });
  }

  return <div className="p-8 text-sm text-muted-foreground">Loading assistant...</div>;
}
