import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function ConversionAnalysis() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/analytics/conversion").then((d) => { if (d.success) setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  if (!data) return null;

  const chartData = Object.entries(data.platformData || {}).map(([platform, d]) => ({ platform, ...d }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">转化分析</h1>
      <div className="card p-5">
        <h3 className="font-semibold mb-4">各平台数据对比</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="platform" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="views" fill="#1d61f2" name="播放量" />
            <Bar dataKey="leads" fill="#f97316" name="线索数" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="card p-5 text-center">
        <div className="text-3xl font-bold text-brand-600">{data.totalLeads}</div>
        <div className="text-sm text-gray-400 mt-1">总线索数</div>
      </div>
    </div>
  );
}
