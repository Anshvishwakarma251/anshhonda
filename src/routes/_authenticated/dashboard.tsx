import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bike, Receipt, Wrench, Package, Users, IndianRupee, TrendingUp, AlertTriangle } from "lucide-react";
import { formatINR, SHOP } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [
    { title: "Dashboard | Ansh Honda" },
    { name: "description", content: "View daily sales, monthly revenue, inventory, and recent service activity at Ansh Honda." },
    { property: "og:title", content: "Dashboard | Ansh Honda" },
    { property: "og:description", content: "View daily sales, monthly revenue, inventory, and recent service activity at Ansh Honda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type Stats = {
  bikesInStock: number;
  spareItems: number;
  customers: number;
  todaySales: number;
  monthRevenue: number;
  pendingLowStock: number;
  recentSales: any[];
  recentServices: any[];
};

function Dashboard() {
  const [s, setS] = useState<Stats | null>(null);

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);

    const [bikes, spares, customers, todayBikes, todayServ, todaySpare, monthBikes, monthServ, monthSpare, low, recentS, recentV] = await Promise.all([
      supabase.from("bike_stock").select("id", { count: "exact", head: true }).eq("status", "available"),
      supabase.from("spares_stock").select("id", { count: "exact", head: true }),
      supabase.from("customers").select("id", { count: "exact", head: true }),
      supabase.from("bike_sales").select("total").gte("sold_at", startOfDay.toISOString()),
      supabase.from("services").select("total").gte("service_date", startOfDay.toISOString()),
      supabase.from("spare_sales").select("total").gte("sold_at", startOfDay.toISOString()),
      supabase.from("bike_sales").select("total").gte("sold_at", startOfMonth.toISOString()),
      supabase.from("services").select("total").gte("service_date", startOfMonth.toISOString()),
      supabase.from("spare_sales").select("total").gte("sold_at", startOfMonth.toISOString()),
      supabase.from("spares_stock").select("id, name, quantity, min_quantity"),
      supabase.from("bike_sales").select("invoice_no, bike_model, total, sold_at").order("sold_at", { ascending: false }).limit(5),
      supabase.from("services").select("invoice_no, customer_name, total, service_date").order("service_date", { ascending: false }).limit(5),
    ]);

    const sum = (rows?: any[] | null) => (rows ?? []).reduce((a, b) => a + Number(b.total ?? 0), 0);
    setS({
      bikesInStock: bikes.count ?? 0,
      spareItems: spares.count ?? 0,
      customers: customers.count ?? 0,
      todaySales: sum(todayBikes.data) + sum(todayServ.data) + sum(todaySpare.data),
      monthRevenue: sum(monthBikes.data) + sum(monthServ.data) + sum(monthSpare.data),
      pendingLowStock: (low.data ?? []).filter((r: any) => r.quantity <= (r.min_quantity ?? 5)).length,
      recentSales: recentS.data ?? [],
      recentServices: recentV.data ?? [],
    });
  }

  const cards = [
    { label: "Today’s Sales", value: formatINR(s?.todaySales ?? 0), icon: IndianRupee, color: "text-success" },
    { label: "This Month’s Revenue", value: formatINR(s?.monthRevenue ?? 0), icon: TrendingUp, color: "text-primary" },
    { label: "Bikes in Stock", value: s?.bikesInStock ?? 0, icon: Bike, color: "text-foreground" },
    { label: "Spare Items", value: s?.spareItems ?? 0, icon: Package, color: "text-foreground" },
    { label: "Total Customers", value: s?.customers ?? 0, icon: Users, color: "text-foreground" },
    { label: "Low Stock Alert", value: s?.pendingLowStock ?? 0, icon: AlertTriangle, color: "text-warning" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome! 👋</h1>
        <p className="text-muted-foreground text-sm">{SHOP.name} — today’s business overview</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-accent flex items-center justify-center">
                <c.icon className={`h-6 w-6 ${c.color}`} />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">{c.label}</p>
                <p className="text-2xl font-bold">{c.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="text-base flex items-center gap-2"><Receipt className="h-4 w-4" /> Recent Bike Sales</CardTitle><Link to="/sales" className="text-xs text-primary hover:underline">View all</Link></CardHeader>
          <CardContent className="space-y-2">
            {(s?.recentSales ?? []).length === 0 && <p className="text-sm text-muted-foreground">No sales yet.</p>}
            {s?.recentSales.map((r) => (
              <div key={r.invoice_no} className="flex justify-between text-sm border-b pb-2 last:border-0">
                <div>
                  <p className="font-medium">{r.bike_model}</p>
                  <p className="text-xs text-muted-foreground">{r.invoice_no} • {new Date(r.sold_at).toLocaleDateString()}</p>
                </div>
                <p className="font-semibold">{formatINR(r.total)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="text-base flex items-center gap-2"><Wrench className="h-4 w-4" /> Recent Services</CardTitle><Link to="/service" className="text-xs text-primary hover:underline">View all</Link></CardHeader>
          <CardContent className="space-y-2">
            {(s?.recentServices ?? []).length === 0 && <p className="text-sm text-muted-foreground">No recent services.</p>}
            {s?.recentServices.map((r) => (
              <div key={r.invoice_no} className="flex justify-between text-sm border-b pb-2 last:border-0">
                <div>
                  <p className="font-medium">{r.customer_name}</p>
                  <p className="text-xs text-muted-foreground">{r.invoice_no} • {new Date(r.service_date).toLocaleDateString()}</p>
                </div>
                <p className="font-semibold">{formatINR(r.total)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
