import { useState, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { api, formatDate } from "../api";

export default function PublishTasks() {
  const [videos, setVideos] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ videoId: "", accountIds: [], type: "immediate", scheduledTime: "", copywriting: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/videos?status=completed").then((d) => { if (d.success) { setVideos(d.videos); if (d.videos[0]) setForm((f) => ({ ...f, videoId: d.videos[0].id })); } });
    api("/publish/accounts").then((d) => { if (d.success) setAccounts(d.accounts); });
    loadTasks();
  }, []);

  const loadTasks = () => {
    api("/publish/tasks").then((d) => { if (d.success) setTasks(d.tasks); });
  };

  const toggleAccount = (id) => {
    setForm((f) => ({ ...f, accountIds: f.accountIds.includes(id) ? f.accountIds.filter((x) => x !== id) : [...f.accountIds, id] }));
  };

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
          <label className="block text-xs text-gray-500 mb-2">选择账号（可多选）</label>
          <div className="flex flex-wrap gap-2">
            {accounts.map((a) => (
              <button key={a.id} onClick={() => toggleAccount(a.id)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${form.accountIds.includes(a.id) ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600"}`}>
                {a.platform} - {a.username}
              </button>
            ))}
            {accounts.length === 0 && <span className="text-sm text-gray-400">请先绑定账号</span>}
          </div>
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
