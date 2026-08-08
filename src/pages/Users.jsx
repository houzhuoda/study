import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { api, formatDate } from "../api";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", name: "", role: "operator" });

  const load = () => {
    setLoading(true);
    api("/system/users").then((d) => { if (d.success) setUsers(d.users); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await api("/system/users", { method: "POST", body: form });
    setShowForm(false); setForm({ username: "", password: "", name: "", role: "operator" });
    load();
  };

  const handleDelete = async (id) => {
    if (!confirm("确认删除？")) return;
    await api(`/system/users/${id}`, { method: "DELETE" });
    load();
  };

  const roleText = { admin: "管理员", operator: "运营", reviewer: "审核", sales: "销售", leader: "领导" };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">权限管理</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-1"><Plus className="w-4 h-4" /> 添加用户</button>
      </div>
      {showForm && (
        <form onSubmit={handleAdd} className="card p-4 flex gap-3 items-end">
          <div><label className="block text-xs text-gray-500 mb-1">用户名</label><input className="input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></div>
          <div><label className="block text-xs text-gray-500 mb-1">密码</label><input className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>
          <div><label className="block text-xs text-gray-500 mb-1">姓名</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="block text-xs text-gray-500 mb-1">角色</label><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="admin">管理员</option><option value="operator">运营</option><option value="reviewer">审核</option><option value="sales">销售</option><option value="leader">领导</option></select></div>
          <button type="submit" className="btn-primary">添加</button>
          <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">取消</button>
        </form>
      )}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500"><tr><th className="text-left px-4 py-3 font-medium">用户名</th><th className="text-left px-4 py-3 font-medium">姓名</th><th className="text-left px-4 py-3 font-medium">角色</th><th className="text-left px-4 py-3 font-medium">状态</th><th className="text-left px-4 py-3 font-medium">创建时间</th><th className="text-right px-4 py-3 font-medium">操作</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{u.username}</td>
                  <td className="px-4 py-3">{u.name}</td>
                  <td className="px-4 py-3"><span className="badge bg-brand-50 text-brand-600">{roleText[u.role] || u.role}</span></td>
                  <td className="px-4 py-3"><span className="status-approved">正常</span></td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(u.ctime)}</td>
                  <td className="px-4 py-3 text-right">{u.username !== "admin" && <button onClick={() => handleDelete(u.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
