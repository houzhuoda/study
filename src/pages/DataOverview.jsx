import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";

export default function DataOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/analytics/overview").then((d) => { if (d.success) setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  if (!data) return null;

  const { overview, trends } = data;
  const cards = [
    { label: "产品总数", value: overview.totalProducts },
    { label: "脚本总数", value: overview.totalScripts },
    { label: "视频总数", value: overview.totalVideos },
    { label: "发布总数", value: overview.totalPublishes },
    { label: "线索总数", value: overview.totalLeads },
    { label: "今日发布", value: overview.todayPublishes },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">数据概览</h1>
      <div className="grid grid-cols-6 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="card p-4 text-center">
            <div className="text-2xl font-bold text-brand-600">{c.value}</div>
            <div className="text-xs text-gray-400 mt-1">{c.label}</div>
          </div>
        ))}
      </div>
      <div className="card p-5">
        <h3 className="font-semibold mb-4">7日趋势</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Line type="monotone" dataKey="views" stroke="#1d61f2" name="播放量" strokeWidth={2} />
            <Line type="monotone" dataKey="leads" stroke="#f97316" name="线索数" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
