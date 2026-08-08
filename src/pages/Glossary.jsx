import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { api, formatDate } from "../api";

export default function Glossary() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ word: "", type: "banned", category: "" });

  const load = () => {
    setLoading(true);
    api(`/system/glossary${filter ? `?type=${filter}` : ""}`).then((d) => { if (d.success) setItems(d.glossary); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await api("/system/glossary", { method: "POST", body: form });
    setShowForm(false); setForm({ word: "", type: "banned", category: "" });
    load();
  };

  const handleDelete = async (id) => {
    await api(`/system/glossary/${id}`, { method: "DELETE" });
    load();
  };

  const typeText = { banned: "违禁词", brand: "品牌词", faq: "FAQ话术" };
  const typeColor = { banned: "status-rejected", brand: "status-approved", faq: "status-draft" };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">话术库 / 违禁词</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-1"><Plus className="w-4 h-4" /> 添加</button>
      </div>
      {showForm && (
        <form onSubmit={handleAdd} className="card p-4 flex gap-3 items-end">
          <div><label className="block text-xs text-gray-500 mb-1">词条</label><input className="input" value={form.word} onChange={(e) => setForm({ ...form, word: e.target.value })} required /></div>
          <div><label className="block text-xs text-gray-500 mb-1">类型</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="banned">违禁词</option><option value="brand">品牌词</option><option value="faq">FAQ话术</option></select></div>
          <div><label className="block text-xs text-gray-500 mb-1">分类</label><input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <button type="submit" className="btn-primary">添加</button>
          <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">取消</button>
        </form>
      )}
      <div className="flex gap-2">
        <select className="input max-w-[120px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">全部</option><option value="banned">违禁词</option><option value="brand">品牌词</option><option value="faq">FAQ话术</option>
        </select>
        <button onClick={load} className="btn-secondary">搜索</button>
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500"><tr><th className="text-left px-4 py-3 font-medium">词条</th><th className="text-left px-4 py-3 font-medium">类型</th><th className="text-left px-4 py-3 font-medium">分类</th><th className="text-left px-4 py-3 font-medium">时间</th><th className="text-right px-4 py-3 font-medium">操作</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((g) => (<tr key={g.id} className="hover:bg-gray-50"><td className="px-4 py-3 font-medium">{g.word}</td><td className="px-4 py-3"><span className={typeColor[g.type]}>{typeText[g.type]}</span></td><td className="px-4 py-3 text-gray-500">{g.category || "-"}</td><td className="px-4 py-3 text-gray-400">{formatDate(g.ctime)}</td><td className="px-4 py-3 text-right"><button onClick={() => handleDelete(g.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button></td></tr>))}
              {items.length === 0 && <tr><td colSpan={5} className="text-center py-12 text-gray-400">暂无词条</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
