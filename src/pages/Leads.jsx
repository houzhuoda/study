import { useState, useEffect } from "react";
import { Loader2, Download } from "lucide-react";
import { api, formatDate } from "../api";

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ intent: "", status: "" });

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.intent) params.set("intent", filters.intent);
    if (filters.status) params.set("status", filters.status);
    api(`/interaction/leads?${params}`).then((d) => { if (d.success) setLeads(d.leads); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleUpdate = async (id, field, value) => {
    await api(`/interaction/leads/${id}`, { method: "PUT", body: { [field]: value } });
    load();
  };

  const intentColor = { high: "bg-red-50 text-red-600", medium: "bg-yellow-50 text-yellow-600", low: "bg-gray-100 text-gray-500" };
  const intentText = { high: "高", medium: "中", low: "低" };
  const statusText = { new: "新线索", following: "跟进中", closed: "已成交", lost: "已流失" };
  const statusColor = { new: "status-pending", following: "status-draft", closed: "status-approved", lost: "status-rejected" };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">线索列表</h1>
        <button className="btn-secondary flex items-center gap-1 text-sm"><Download className="w-4 h-4" /> 导出</button>
      </div>
      <div className="flex gap-2">
        <select className="input max-w-[120px]" value={filters.intent} onChange={(e) => setFilters({ ...filters, intent: e.target.value })}>
          <option value="">全部意向</option><option value="high">高意向</option><option value="medium">中等</option><option value="low">低</option>
        </select>
        <select className="input max-w-[120px]" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">全部状态</option><option value="new">新线索</option><option value="following">跟进中</option><option value="closed">已成交</option><option value="lost">已流失</option>
        </select>
        <button onClick={load} className="btn-secondary">搜索</button>
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500"><tr><th className="text-left px-4 py-3 font-medium">来源</th><th className="text-left px-4 py-3 font-medium">联系方式</th><th className="text-left px-4 py-3 font-medium">需求</th><th className="text-left px-4 py-3 font-medium">意向</th><th className="text-left px-4 py-3 font-medium">状态</th><th className="text-left px-4 py-3 font-medium">时间</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{l.source}</td>
                  <td className="px-4 py-3 font-medium">{l.contact || l.name || "-"}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{l.demand}</td>
                  <td className="px-4 py-3"><span className={`badge ${intentColor[l.intent]}`}>{intentText[l.intent]}</span></td>
                  <td className="px-4 py-3"><select className="text-xs border-0 bg-transparent" value={l.status} onChange={(e) => handleUpdate(l.id, "status", e.target.value)}><option value="new">{statusText.new}</option><option value="following">{statusText.following}</option><option value="closed">{statusText.closed}</option><option value="lost">{statusText.lost}</option></select></td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(l.ctime)}</td>
                </tr>
              ))}
              {leads.length === 0 && <tr><td colSpan={6} className="text-center py-12 text-gray-400">暂无线索</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
