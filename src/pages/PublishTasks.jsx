import { useState, useEffect } from "react";
import { Send, Loader2, Plus, Trash2, X } from "lucide-react";
import { api, formatDate } from "../api";

const PLATFORMS = [
  { value: "抖音", icon: "🎵", color: "bg-black" },
  { value: "视频号", icon: "📹", color: "bg-green-600" },
  { value: "小红书", icon: "📕", color: "bg-red-500" },
  { value: "B站", icon: "📺", color: "bg-pink-500" },
  { value: "微博", icon: "🐦", color: "bg-orange-500" },
  { value: "快手", icon: "🎬", color: "bg-orange-600" },
  { value: "TikTok", icon: "🎵", color: "bg-black" },
  { value: "Instagram", icon: "📷", color: "bg-purple-600" },
  { value: "Facebook", icon: "👥", color: "bg-blue-600" },
  { value: "YouTube", icon: "▶️", color: "bg-red-600" },
  { value: "X", icon: "𝕏", color: "bg-black" },
  { value: "LinkedIn", icon: "💼", color: "bg-blue-700" },
];

export default function PublishTasks() {
  const [videos, setVideos] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ videoId: "", accountIds: [], type: "immediate", scheduledTime: "", copywriting: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showBindForm, setShowBindForm] = useState(false);
  const [bindForm, setBindForm] = useState({ platform: "抖音", username: "", group: "国内" });
  const [binding, setBinding] = useState(false);

  useEffect(() => {
    api("/videos?status=completed").then((d) => { if (d.success) { setVideos(d.videos); if (d.videos[0]) setForm((f) => ({ ...f, videoId: d.videos[0].id })); } });
    loadAccounts();
    loadTasks();
  }, []);

  const loadAccounts = () => {
    api("/publish/accounts").then((d) => { if (d.success) setAccounts(d.accounts); });
  };

  const loadTasks = () => {
    api("/publish/tasks").then((d) => { if (d.success) setTasks(d.tasks); });
  };

  const toggleAccount = (id) => {
    setForm((f) => ({ ...f, accountIds: f.accountIds.includes(id) ? f.accountIds.filter((x) => x !== id) : [...f.accountIds, id] }));
  };

  const handleBind = async () => {
    if (!bindForm.username.trim()) { alert("请输入账号名"); return; }
    setBinding(true);
    const data = await api("/publish/accounts", { method: "POST", body: bindForm });
    setBinding(false);
    if (data.success) {
      setShowBindForm(false);
      setBindForm({ platform: "抖音", username: "", group: "国内" });
      loadAccounts();
    } else {
      alert(data.message || "绑定失败");
    }
  };

  const handleUnbind = async (id) => {
    if (!confirm("确认解绑该账号？")) return;
    await api(`/publish/accounts/${id}`, { method: "DELETE" });
    setForm((f) => ({ ...f, accountIds: f.accountIds.filter((x) => x !== id) }));
    loadAccounts();
  };

  // 按平台分组账号
  const groupedAccounts = PLATFORMS.map((p) => ({
    ...p,
    accounts: accounts.filter((a) => a.platform === p.value),
  })).filter((g) => g.accounts.length > 0);

  const handleSubmit = async () => {
    if (!form.videoId) { setError("请选择视频"); return; }
    if (form.accountIds.length === 0) { setError("请选择账号"); return; }
    setLoading(true); setError("");
    const data = await api("/publish/tasks", { method: "POST", body: form });
    setLoading(false);
    if (data.success) { setForm({ videoId: videos[0]?.id || "", accountIds: [], type: "immediate", scheduledTime: "", copywriting: "" }); loadTasks(); } else { setError(data.message); }
  };

  const statusText = { publishing: "发布中", published: "已发布", scheduled: "已排期", failed: "失败" };
  const statusClass = { publishing: "status-pending", published: "status-approved", scheduled: "status-draft", failed: "status-rejected" };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">发布任务</h1>

      <div className="card p-5 space-y-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">选择视频</label>
          <select className="input" value={form.videoId} onChange={(e) => setForm({ ...form, videoId: e.target.value })}>
            <option value="">请选择</option>
            {videos.map((v) => <option key={v.id} value={v.id}>{v.productName} - {v.duration}s</option>)}
          </select>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-gray-500">选择账号（可多选，同一平台可绑定多个账号）</label>
            <button onClick={() => setShowBindForm(true)} className="text-xs text-brand-600 flex items-center gap-0.5 hover:underline">
              <Plus className="w-3.5 h-3.5" /> 绑定新账号
            </button>
          </div>

          {/* 绑定表单 */}
          {showBindForm && (
            <div className="mb-3 p-3 bg-gray-50 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">绑定新账号</span>
                <button onClick={() => setShowBindForm(false)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">平台</label>
                  <select className="input" value={bindForm.platform} onChange={(e) => setBindForm({ ...bindForm, platform: e.target.value })}>
                    {PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.icon} {p.value}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">账号名</label>
                  <input className="input" placeholder="输入账号名称" value={bindForm.username} onChange={(e) => setBindForm({ ...bindForm, username: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">分组</label>
                  <select className="input" value={bindForm.group} onChange={(e) => setBindForm({ ...bindForm, group: e.target.value })}>
                    <option>国内</option><option>海外</option><option>品牌</option><option>区域</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowBindForm(false)} className="btn-secondary text-sm">取消</button>
                <button onClick={handleBind} disabled={binding} className="btn-primary text-sm flex items-center gap-1">
                  {binding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} 绑定
                </button>
              </div>
            </div>
          )}

          {/* 按平台分组显示账号 */}
          {groupedAccounts.length === 0 ? (
            <div className="text-center py-6 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-400 mb-2">暂无绑定账号</p>
              <button onClick={() => setShowBindForm(true)} className="text-sm text-brand-600 hover:underline">点击绑定第一个账号</button>
            </div>
          ) : (
            <div className="space-y-3">
              {groupedAccounts.map((g) => (
                <div key={g.value}>
                  <div className="text-xs text-gray-400 mb-1.5 flex items-center gap-1">
                    <span>{g.icon}</span> {g.value}
                    <span className="text-gray-300">({g.accounts.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {g.accounts.map((a) => {
                      const selected = form.accountIds.includes(a.id);
                      return (
                        <div key={a.id} className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${selected ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                          <button onClick={() => toggleAccount(a.id)} className="flex items-center gap-1.5">
                            {a.username}
                          </button>
                          <button onClick={() => handleUnbind(a.id)} className={`opacity-0 group-hover:opacity-100 transition-opacity ${selected ? "text-white/70 hover:text-white" : "text-gray-400 hover:text-red-500"}`} title="解绑">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {form.accountIds.length > 0 && (
            <p className="text-xs text-brand-600 mt-2">已选择 {form.accountIds.length} 个账号</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">发布方式</label>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="immediate">立即发布</option><option value="scheduled">定时发布</option>
            </select>
          </div>
          {form.type === "scheduled" && (
            <div><label className="block text-xs text-gray-500 mb-1">定时时间</label><input type="datetime-local" className="input" value={form.scheduledTime} onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })} /></div>
          )}
        </div>
        <div><label className="block text-xs text-gray-500 mb-1">发布文案（可选）</label><textarea className="input" rows={2} placeholder="社媒发布文案" value={form.copywriting} onChange={(e) => setForm({ ...form, copywriting: e.target.value })} /></div>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button onClick={handleSubmit} disabled={loading} className="btn-primary flex items-center gap-1">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} 创建发布任务</button>
      </div>

      <div className="card overflow-hidden">
        <h3 className="px-4 py-3 font-semibold border-b border-gray-50">最近任务</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr><th className="text-left px-4 py-2 font-medium">内容</th><th className="text-left px-4 py-2 font-medium">方式</th><th className="text-left px-4 py-2 font-medium">状态</th><th className="text-left px-4 py-2 font-medium">时间</th></tr></thead>
          <tbody className="divide-y divide-gray-50">
            {tasks.map((t) => (<tr key={t.id} className="hover:bg-gray-50"><td className="px-4 py-2 font-medium">{t.videoTitle}</td><td className="px-4 py-2 text-gray-500">{t.type === "immediate" ? "立即" : "定时"}</td><td className="px-4 py-2"><span className={statusClass[t.status]}>{statusText[t.status]}</span></td><td className="px-4 py-2 text-gray-400">{formatDate(t.ctime)}</td></tr>))}
            {tasks.length === 0 && <tr><td colSpan={4} className="text-center py-8 text-gray-400">暂无任务</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
