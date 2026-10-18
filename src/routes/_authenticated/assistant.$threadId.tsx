import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, MessageSquare, Send, Sparkles, Trash2, Loader2, Wrench } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

export const Route = createFileRoute("/_authenticated/assistant/$threadId")({
  component: AssistantChat,
  head: () => ({ meta: [
    { title: "Assistant Chat | Ansh Honda" },
    { name: "description", content: "Chat with the Ansh Honda assistant about showroom stock, sales, customers, and services." },
    { property: "og:title", content: "Assistant Chat | Ansh Honda" },
    { property: "og:description", content: "Chat with the Ansh Honda assistant about showroom stock, sales, customers, and services." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type Thread = { id: string; title: string; updated_at: string };

function AssistantChat() {
  const { threadId } = Route.useParams();
  return <ChatShell key={threadId} threadId={threadId} />;
}

function ChatShell({ threadId }: { threadId: string }) {
  const navigate = useNavigate();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [initialMessages, setInitialMessages] = useState<UIMessage[] | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => { void loadThreads(); }, []);
  useEffect(() => { void loadMessages(); /* eslint-disable-next-line */ }, [threadId]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setToken(data.session?.access_token ?? null));
  }, []);

  async function loadThreads() {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;
    const { data } = await supabase.from("chat_threads").select("id, title, updated_at")
      .eq("user_id", user.user.id).order("updated_at", { ascending: false });
    setThreads(data ?? []);
  }

  async function loadMessages() {
    const { data } = await supabase.from("chat_messages").select("message").eq("thread_id", threadId).order("created_at");
    setInitialMessages((data ?? []).map((r: any) => r.message as UIMessage));
  }

  async function newThread() {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;
    const { data } = await supabase.from("chat_threads").insert({ user_id: user.user.id, title: "New chat" }).select().single();
    if (data) { await loadThreads(); navigate({ to: "/assistant/$threadId", params: { threadId: data.id } }); }
  }

  async function deleteThread(id: string) {
    if (!confirm("Delete this chat?")) return;
    await supabase.from("chat_threads").delete().eq("id", id);
    await loadThreads();
    if (id === threadId) {
      const remaining = threads.filter((t) => t.id !== id);
      if (remaining[0]) navigate({ to: "/assistant/$threadId", params: { threadId: remaining[0].id } });
      else navigate({ to: "/assistant" });
    }
  }

  if (initialMessages === null || !token) {
    return <div className="flex items-center justify-center h-[80vh]"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 h-[calc(100vh-7rem)]">
      <Card className="p-3 flex flex-col overflow-hidden">
        <Button onClick={newThread} className="w-full mb-3"><Plus className="h-4 w-4" /> New Chat</Button>
        <ScrollArea className="flex-1 -mx-1">
          <div className="space-y-1 px-1">
            {threads.length === 0 && <p className="text-xs text-muted-foreground p-2">No chats yet</p>}
            {threads.map((t) => (
              <div key={t.id} className={`group flex items-center gap-1 rounded-md text-sm hover:bg-accent ${t.id === threadId ? "bg-accent" : ""}`}>
                <Link
                  to="/assistant/$threadId"
                  params={{ threadId: t.id }}
                  className="flex-1 flex items-center gap-2 px-2 py-2 min-w-0"
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.title}</span>
                </Link>
                <button onClick={() => deleteThread(t.id)} className="p-1.5 opacity-0 group-hover:opacity-100 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </Card>
      <ChatPane threadId={threadId} initialMessages={initialMessages} token={token} onThreadsChange={loadThreads} />
    </div>
  );
}

function ChatPane({ threadId, initialMessages, token, onThreadsChange }: {
  threadId: string; initialMessages: UIMessage[]; token: string; onThreadsChange: () => void;
}) {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const persistedRef = useRef<Set<string>>(new Set(initialMessages.map((m) => m.id)));

  const transport = useRef(new DefaultChatTransport({
    api: "/api/chat",
    headers: { Authorization: `Bearer ${token}` },
  })).current;

  const { messages, sendMessage, status } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
    onError: (e) => toast.error(e.message),
  });

  useEffect(() => { inputRef.current?.focus(); }, [threadId, status]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // persist new messages
  useEffect(() => {
    void (async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;
      const toSave = messages.filter((m) => !persistedRef.current.has(m.id) && (status === "ready" || m.role === "user"));
      if (toSave.length === 0) return;
      for (const m of toSave) {
        await supabase.from("chat_messages").insert({ thread_id: threadId, user_id: user.user.id, message: m as any });
        persistedRef.current.add(m.id);
      }
      await supabase.from("chat_threads").update({ updated_at: new Date().toISOString() }).eq("id", threadId);
      // First user message becomes title
      const firstUser = messages.find((m) => m.role === "user");
      if (firstUser && initialMessages.length === 0) {
        const text = firstUser.parts.map((p: any) => p.type === "text" ? p.text : "").join("").slice(0, 60);
        if (text) {
          await supabase.from("chat_threads").update({ title: text }).eq("id", threadId);
          onThreadsChange();
        }
      }
    })();
  }, [messages, status]); // eslint-disable-line

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = input.trim();
    if (!t || status === "submitted" || status === "streaming") return;
    sendMessage({ text: t });
    setInput("");
  }

  const isLoading = status === "submitted" || status === "streaming";

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="border-b px-4 py-2 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">Ansh Honda AI Assistant</span>
      </div>
      <ScrollArea className="flex-1 px-4 py-4">
        {messages.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Sparkles className="h-10 w-10 mx-auto text-primary mb-3" />
            <p className="text-base font-medium text-foreground">Hello! I’m your showroom assistant.</p>
            <p className="text-sm mt-1">How can I help with your showroom today?</p>
            <div className="grid sm:grid-cols-2 gap-2 mt-6 max-w-md mx-auto text-left">
              {[
                "How many bikes were sold this month?",
                "Which spare parts are running low?",
                "How many Activa scooters are in stock?",
                "Show services from the last 7 days",
              ].map((s) => (
                <button key={s} onClick={() => { setInput(s); inputRef.current?.focus(); }}
                  className="text-xs p-3 rounded-md border hover:bg-accent text-left">{s}</button>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-4 max-w-3xl mx-auto">
          {messages.map((m) => <Message key={m.id} m={m} />)}
          {isLoading && <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Thinking...</div>}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>
      <form onSubmit={submit} className="border-t p-3 flex gap-2">
        <Input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question..." disabled={isLoading} autoFocus />
        <Button type="submit" disabled={isLoading || !input.trim()} size="icon"><Send className="h-4 w-4" /></Button>
      </form>
    </Card>
  );
}

function Message({ m }: { m: UIMessage }) {
  const isUser = m.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm ${isUser ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
        {m.parts.map((p: any, i) => {
          if (p.type === "text") {
            return isUser
              ? <div key={i} className="whitespace-pre-wrap">{p.text}</div>
              : <div key={i} className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-table:text-xs prose-table:my-2 prose-ul:my-1"><ReactMarkdown>{p.text}</ReactMarkdown></div>;
          }
          if (p.type?.startsWith("tool-")) {
            const name = p.type.replace("tool-", "");
            return (
              <div key={i} className="my-1 text-xs flex items-center gap-1 text-muted-foreground italic">
                <Wrench className="h-3 w-3" /> {name === "get_stats" ? "Fetching statistics" :
                  name === "list_bikes_in_stock" ? "Checking bike stock" :
                  name === "list_spares" ? "Checking spare parts" :
                  name === "search_customers" ? "Searching customers" :
                  name === "recent_bike_sales" ? "Fetching sales records" :
                  name === "recent_services" ? "Checking services" : name}...
              </div>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}
