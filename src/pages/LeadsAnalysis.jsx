import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

const COLORS = ["#1d61f2", "#22c55e", "#f97316", "#a855f7", "#ef4444"];

export default function LeadsAnalysis() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/analytics/leads").then((d) => { if (d.success) setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  if (!data) return null;

  const intentData = Object.entries(data.byIntent).map(([name, value]) => ({ name, value }));
  const statusData = Object.entries(data.byStatus).map(([name, value]) => ({ name, value }));
  const sourceData = Object.entries(data.bySource).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">线索分析</h1>
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-5">
          <h3 className="font-semibold mb-3 text-sm">意向分布</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart><Pie data={intentData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>{intentData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}</Pie><Tooltip /></PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold mb-3 text-sm">跟进状态</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart><Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>{statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}</Pie><Tooltip /></PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold mb-3 text-sm">来源分布</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={sourceData}><CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="value" fill="#1d61f2" /></BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card p-5 text-center">
        <div className="text-3xl font-bold text-brand-600">{data.total}</div>
        <div className="text-sm text-gray-400 mt-1">线索总数</div>
      </div>
    </div>
  );
}
