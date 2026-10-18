import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { deleteAppUser } from "@/lib/admin-users.functions";

import { useEffect, useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMyRole } from "@/hooks/useMyRole";
import { useShopSettings, DEFAULT_SHOP } from "@/hooks/useShopSettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Crown, User, Users, BarChart3, Store, ShieldCheck, ShieldOff, Loader2, Bike, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/shop";
import { ModelCatalogTab } from "@/components/ModelCatalogTab";


export const Route = createFileRoute("/_authenticated/owner")({
  head: () => ({ meta: [
    { title: "Owner Section | Ansh Honda" },
    { name: "description", content: "Manage owner details, reports, team accounts, Honda models, and showroom settings." },
    { property: "og:title", content: "Owner Section | Ansh Honda" },
    { property: "og:description", content: "Manage owner details, reports, team accounts, Honda models, and showroom settings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: OwnerPage,
});

function OwnerPage() {
  const { role, userId, isLoading } = useMyRole();

  if (isLoading) {
    return <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>;
  }

  if (role !== "owner") {
    return (
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldOff className="h-5 w-5" /> Access Denied</CardTitle>
          <CardDescription>This section is for owners only. Your role: <Badge>{role ?? "none"}</Badge></CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
          <Crown className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Owner Section</h1>
          <p className="text-sm text-muted-foreground">Profile, reports, team, and showroom settings.</p>
        </div>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid grid-cols-5 w-full max-w-3xl">
          <TabsTrigger value="profile"><User className="h-4 w-4 mr-1" /> Profile</TabsTrigger>
          <TabsTrigger value="reports"><BarChart3 className="h-4 w-4 mr-1" /> Reports</TabsTrigger>
          <TabsTrigger value="staff"><Users className="h-4 w-4 mr-1" /> Staff</TabsTrigger>
          <TabsTrigger value="models"><Bike className="h-4 w-4 mr-1" /> Models</TabsTrigger>
          <TabsTrigger value="settings"><Store className="h-4 w-4 mr-1" /> Shop</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <ProfileTab userId={userId!} />
        </TabsContent>
        <TabsContent value="reports" className="mt-4">
          <ReportsTab />
        </TabsContent>
        <TabsContent value="staff" className="mt-4">
          <StaffTab currentUserId={userId!} />
        </TabsContent>
        <TabsContent value="models" className="mt-4">
          <ModelCatalogTab />
        </TabsContent>
        <TabsContent value="settings" className="mt-4">
          <ShopSettingsTab />
        </TabsContent>
      </Tabs>

    </div>
  );
}

function ProfileTab({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({ full_name: "", phone: "", photo_url: "", email: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm({
      full_name: data.full_name ?? "",
      phone: (data as any).phone ?? "",
      photo_url: (data as any).photo_url ?? "",
      email: (data as any).email ?? "",
    });
  }, [data]);

  async function save() {
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      full_name: form.full_name,
      phone: form.phone,
      photo_url: form.photo_url,
    } as any).eq("id", userId);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    qc.invalidateQueries({ queryKey: ["profile", userId] });
  }

  if (isLoading) return <Loader2 className="h-4 w-4 animate-spin" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Owner Profile</CardTitle>
        <CardDescription>Owner contact details and photo.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2 max-w-3xl">
        <div className="md:col-span-2 flex items-center gap-4">
          <img
            src={form.photo_url || "https://api.dicebear.com/9.x/initials/svg?seed=" + encodeURIComponent(form.full_name || "Owner")}
            alt=""
            className="h-20 w-20 rounded-full object-cover border"
          />
          <div className="flex-1">
            <Label>Photo URL</Label>
            <Input value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://..." />
          </div>
        </div>
        <div>
          <Label>Full Name</Label>
          <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        </div>
        <div>
          <Label>Phone</Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="md:col-span-2">
          <Label>Email (read-only)</Label>
          <Input value={form.email} disabled />
        </div>
        <div className="md:col-span-2">
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Profile
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ReportsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["owner_reports"],
    queryFn: async () => {
      const [bikes, services, spares] = await Promise.all([
        supabase.from("bike_sales").select("total, sold_at"),
        supabase.from("services").select("total, parts_cost, labor_cost, service_date"),
        supabase.from("spare_sales").select("total, sold_at"),
      ]);
      return {
        bikes: bikes.data ?? [],
        services: services.data ?? [],
        spares: spares.data ?? [],
      };
    },
  });

  const stats = useMemo(() => {
    const sum = (arr: any[], k: string) => arr.reduce((a, b) => a + Number(b[k] ?? 0), 0);
    const b = data?.bikes ?? [], s = data?.services ?? [], sp = data?.spares ?? [];
    const bikeRev = sum(b, "total");
    const svcRev = sum(s, "total");
    const spareRev = sum(sp, "total");
    const totalRev = bikeRev + svcRev + spareRev;

    // this month
    const now = new Date();
    const inThisMonth = (d: string) => {
      const x = new Date(d);
      return x.getFullYear() === now.getFullYear() && x.getMonth() === now.getMonth();
    };
    const monthRev =
      sum(b.filter((r: any) => inThisMonth(r.sold_at)), "total") +
      sum(s.filter((r: any) => inThisMonth(r.service_date)), "total") +
      sum(sp.filter((r: any) => inThisMonth(r.sold_at)), "total");

    return {
      bikeRev, svcRev, spareRev, totalRev, monthRev,
      bikeCount: b.length, svcCount: s.length, spareCount: sp.length,
    };
  }, [data]);

  if (isLoading) return <Loader2 className="h-4 w-4 animate-spin" />;

  const tiles = [
    { label: "Total Revenue", value: formatINR(stats.totalRev), sub: "All-time" },
    { label: "This Month", value: formatINR(stats.monthRev), sub: new Date().toLocaleString("en-IN", { month: "long", year: "numeric" }) },
    { label: "Bike Sales", value: formatINR(stats.bikeRev), sub: `${stats.bikeCount} bikes sold` },
    { label: "Service Revenue", value: formatINR(stats.svcRev), sub: `${stats.svcCount} services` },
    { label: "Spares Revenue", value: formatINR(stats.spareRev), sub: `${stats.spareCount} bills` },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {tiles.map((t) => (
        <Card key={t.label}>
          <CardHeader className="pb-2">
            <CardDescription>{t.label}</CardDescription>
            <CardTitle className="text-2xl">{t.value}</CardTitle>
          </CardHeader>
          <CardContent><p className="text-xs text-muted-foreground">{t.sub}</p></CardContent>
        </Card>
      ))}
    </div>
  );
}

function StaffTab({ currentUserId }: { currentUserId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["staff_list"],
    queryFn: async () => {
      const [profilesRes, rolesRes] = await Promise.all([
        supabase.from("profiles").select("id, full_name, email, phone, photo_url"),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      const roles = new Map<string, string[]>();
      (rolesRes.data ?? []).forEach((r: any) => {
        const arr = roles.get(r.user_id) ?? [];
        arr.push(r.role);
        roles.set(r.user_id, arr);
      });
      return (profilesRes.data ?? []).map((p: any) => ({
        ...p,
        roles: roles.get(p.id) ?? [],
      }));
    },
  });

  const [deleting, setDeleting] = useState<string | null>(null);
  const removeUser = useServerFn(deleteAppUser);

  async function promote(uid: string) {
    const { error } = await supabase.from("user_roles").insert({ user_id: uid, role: "owner" });
    if (error) return toast.error(error.message);
    toast.success("Promoted to owner");
    qc.invalidateQueries({ queryKey: ["staff_list"] });
  }
  async function demote(uid: string) {
    const { error } = await supabase.from("user_roles").delete().eq("user_id", uid).eq("role", "owner");
    if (error) return toast.error(error.message);
    toast.success("Owner role removed");
    qc.invalidateQueries({ queryKey: ["staff_list"] });
  }
  async function removeAccount(uid: string, label: string) {
    if (!confirm(`Permanently delete the account for "${label}"?`)) return;
    setDeleting(uid);
    try {
      await removeUser({ data: { userId: uid } });
      toast.success("User deleted");
      qc.invalidateQueries({ queryKey: ["staff_list"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Deletion failed");
    } finally {
      setDeleting(null);
    }
  }


  return (
    <Card>
      <CardHeader>
        <CardTitle>Team / Staff</CardTitle>
        <CardDescription>
          Team members and customer accounts.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
          <div className="space-y-2">
            {(data ?? []).map((u) => {
              const isOwner = u.roles.includes("owner");
              const isMe = u.id === currentUserId;
              return (
                <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg border">
                  <img
                    src={u.photo_url || "https://api.dicebear.com/9.x/initials/svg?seed=" + encodeURIComponent(u.full_name || u.email || "U")}
                    alt=""
                    className="h-10 w-10 rounded-full border object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{u.full_name || u.email} {isMe && <span className="text-xs text-muted-foreground">(you)</span>}</p>
                    <p className="text-xs text-muted-foreground truncate">{u.email} {u.phone && `· ${u.phone}`}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {u.roles.map((r: string) => (
                      <Badge key={r} variant={r === "owner" ? "default" : "secondary"}>{r}</Badge>
                    ))}
                    {!isMe && (
                      <>
                        {isOwner
                          ? <Button size="sm" variant="outline" onClick={() => demote(u.id)}><ShieldOff className="h-3.5 w-3.5 mr-1" /> Demote</Button>
                          : <Button size="sm" variant="outline" onClick={() => promote(u.id)}><ShieldCheck className="h-3.5 w-3.5 mr-1" /> Make Owner</Button>}
                        <Button size="sm" variant="ghost" disabled={deleting === u.id} onClick={() => removeAccount(u.id, u.full_name || u.email || "User")}>
                          {deleting === u.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-4 w-4 text-destructive" />}
                        </Button>
                      </>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ShopSettingsTab() {
  const qc = useQueryClient();
  const { shop } = useShopSettings();
  const [form, setForm] = useState(DEFAULT_SHOP);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(shop); }, [shop]);

  async function save() {
    setSaving(true);
    const { error } = await supabase.from("shop_settings").upsert({
      id: 1,
      name: form.name,
      tagline: form.tagline,
      address: form.address,
      landmark: form.landmark,
      phone: form.phone,
      logo_url: form.logo_url,
    }).eq("id", 1);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Shop settings updated");
    qc.invalidateQueries({ queryKey: ["shop_settings"] });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Shop Settings</CardTitle>
        <CardDescription>Showroom contact and billing details.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2 max-w-3xl">
        <div><Label>Shop Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><Label>Tagline</Label><Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></div>
        <div className="md:col-span-2"><Label>Address</Label><Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        <div><Label>Landmark</Label><Input value={form.landmark} onChange={(e) => setForm({ ...form, landmark: e.target.value })} /></div>
        <div><Label>Contact Number</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="md:col-span-2"><Label>Logo URL (optional)</Label><Input value={form.logo_url ?? ""} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." /></div>
        <div className="md:col-span-2">
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Shop Details
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
