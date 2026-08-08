import { useState, useEffect } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { api, formatDate } from "../api";

export default function PublishRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  const load = () => {
    setLoading(true);
    api(`/publish/records${status ? `?status=${status}` : ""}`).then((d) => {
      if (d.success) setRecords(d.records);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const handleRetry = async (id) => {
    await api(`/publish/tasks/${id}/retry`, { method: "POST" });
    load();
  };

  const statusText = { publishing: "发布中", published: "已发布", scheduled: "已排期", failed: "失败" };
  const statusClass = { publishing: "status-pending", published: "status-approved", scheduled: "status-draft", failed: "status-rejected" };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">发布记录</h1>
      <div className="flex gap-2">
        <select className="input max-w-[120px]" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">全部状态</option><option value="published">已发布</option><option value="publishing">发布中</option><option value="failed">失败</option>
        </select>
        <button onClick={load} className="btn-secondary">刷新</button>
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500"><tr><th className="text-left px-4 py-3 font-medium">内容</th><th className="text-left px-4 py-3 font-medium">方式</th><th className="text-left px-4 py-3 font-medium">状态</th><th className="text-left px-4 py-3 font-medium">平台</th><th className="text-left px-4 py-3 font-medium">时间</th><th className="text-right px-4 py-3 font-medium">操作</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{r.videoTitle}</td>
                  <td className="px-4 py-3 text-gray-500">{r.type === "immediate" ? "立即" : "定时"}</td>
                  <td className="px-4 py-3"><span className={statusClass[r.status]}>{statusText[r.status]}</span></td>
                  <td className="px-4 py-3 text-gray-500">{r.results?.map((r) => r.platform).join("、") || "-"}</td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(r.ctime)}</td>
                  <td className="px-4 py-3 text-right">{r.status === "failed" && <button onClick={() => handleRetry(r.id)} className="p-1.5 text-gray-400 hover:text-brand-600"><RotateCcw className="w-4 h-4" /></button>}</td>
                </tr>
              ))}
              {records.length === 0 && <tr><td colSpan={6} className="text-center py-12 text-gray-400">暂无记录</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
