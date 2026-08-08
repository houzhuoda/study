import { useState, useEffect } from "react";
import { Loader2, MousePointerClick, Eye, UserPlus, TrendingUp } from "lucide-react";
import { api } from "../api";

export default function TrafficStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/traffic/stats").then((d) => { if (d.success) setStats(d.stats); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  if (!stats) return null;

  const cards = [
    { label: "点击量", value: stats.clicks, icon: MousePointerClick, color: "bg-blue-50 text-blue-600" },
    { label: "访问量", value: stats.visits, icon: Eye, color: "bg-green-50 text-green-600" },
    { label: "订阅量", value: stats.subscribes, icon: UserPlus, color: "bg-orange-50 text-orange-600" },
    { label: "转化率", value: stats.conversionRate, icon: TrendingUp, color: "bg-purple-50 text-purple-600" },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">转化数据</h1>
      <div className="grid grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="flex items-center justify-between">
              <div><div className="text-2xl font-bold">{c.value}</div><div className="text-sm text-gray-400 mt-1">{c.label}</div></div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${c.color}`}><c.icon className="w-5 h-5" /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
