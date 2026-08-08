import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { api, formatDate } from "../api";

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ platform: "抖音", username: "", group: "国内" });

  const load = () => {
    setLoading(true);
    api("/publish/accounts").then((d) => { if (d.success) setAccounts(d.accounts); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await api("/publish/accounts", { method: "POST", body: form });
    setShowForm(false); setForm({ platform: "抖音", username: "", group: "国内" });
    load();
  };

  const handleDelete = async (id) => {
    if (!confirm("确认解绑？")) return;
    await api(`/publish/accounts/${id}`, { method: "DELETE" });
    load();
  };

  const platforms = ["抖音", "视频号", "小红书", "B站", "微博", "快手", "TikTok", "Instagram", "Facebook", "YouTube", "X", "LinkedIn"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">账号管理</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-1"><Plus className="w-4 h-4" /> 绑定账号</button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="card p-4 flex gap-3 items-end">
          <div><label className="block text-xs text-gray-500 mb-1">平台</label><select className="input" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>{platforms.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div><label className="block text-xs text-gray-500 mb-1">账号名</label><input className="input" placeholder="账号名称" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></div>
          <div><label className="block text-xs text-gray-500 mb-1">分组</label><select className="input" value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })}><option>国内</option><option>海外</option><option>品牌</option><option>区域</option></select></div>
          <button type="submit" className="btn-primary">添加</button>
          <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">取消</button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr><th className="text-left px-4 py-3 font-medium">平台</th><th className="text-left px-4 py-3 font-medium">账号名</th><th className="text-left px-4 py-3 font-medium">分组</th><th className="text-left px-4 py-3 font-medium">状态</th><th className="text-left px-4 py-3 font-medium">绑定时间</th><th className="text-right px-4 py-3 font-medium">操作</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {accounts.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{a.platform}</td>
                  <td className="px-4 py-3">{a.username}</td>
                  <td className="px-4 py-3 text-gray-500">{a.group}</td>
                  <td className="px-4 py-3"><span className="status-approved">已授权</span></td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(a.ctime)}</td>
                  <td className="px-4 py-3 text-right"><button onClick={() => handleDelete(a.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button></td>
                </tr>
              ))}
              {accounts.length === 0 && <tr><td colSpan={6} className="text-center py-12 text-gray-400">暂无绑定账号</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
