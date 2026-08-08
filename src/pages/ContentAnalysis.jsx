import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function ContentAnalysis() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/analytics/content").then((d) => { if (d.success) setData(d.contentStats); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;

  const top10 = (data || []).slice(0, 10);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">内容分析</h1>
      <div className="card p-5">
        <h3 className="font-semibold mb-4">内容播放量排行 TOP10</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={top10} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis type="number" tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="title" tick={{ fontSize: 11 }} width={120} />
            <Tooltip />
            <Bar dataKey="views" fill="#1d61f2" name="播放量" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr><th className="text-left px-4 py-3 font-medium">标题</th><th className="text-left px-4 py-3 font-medium">平台</th><th className="text-left px-4 py-3 font-medium">播放</th><th className="text-left px-4 py-3 font-medium">点赞</th><th className="text-left px-4 py-3 font-medium">评论</th><th className="text-left px-4 py-3 font-medium">转发</th></tr></thead>
          <tbody className="divide-y divide-gray-50">
            {(data || []).map((c) => (<tr key={c.id} className="hover:bg-gray-50"><td className="px-4 py-3 font-medium">{c.title}</td><td className="px-4 py-3 text-gray-500">{c.platform}</td><td className="px-4 py-3">{c.views}</td><td className="px-4 py-3 text-gray-500">{c.likes}</td><td className="px-4 py-3 text-gray-500">{c.comments}</td><td className="px-4 py-3 text-gray-500">{c.shares}</td></tr>))}
            {(!data || data.length === 0) && <tr><td colSpan={6} className="text-center py-12 text-gray-400">暂无数据</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
