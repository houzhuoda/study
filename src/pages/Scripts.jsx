import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Trash2, Video, Copy, Eye, Loader2, X, Check, Ban } from "lucide-react";
import { api, formatDate } from "../api";

export default function Scripts() {
  const [scripts, setScripts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ keyword: "", platform: "", status: "" });
  const [viewScript, setViewScript] = useState(null);
  const [auditScript, setAuditScript] = useState(null);
  const [auditAction, setAuditAction] = useState("");
  const [auditReason, setAuditReason] = useState("");
  const [auditing, setAuditing] = useState(false);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.keyword) params.set("keyword", filters.keyword);
    if (filters.platform) params.set("platform", filters.platform);
    if (filters.status) params.set("status", filters.status);
    api(`/content/scripts?${params}`).then((d) => {
      if (d.success) setScripts(d.scripts);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm("确认删除？")) return;
    await api(`/content/scripts/${id}`, { method: "DELETE" });
    load();
  };

  const handleAudit = async () => {
    if (!auditScript) return;
    setAuditing(true);
    const data = await api(`/content/scripts/${auditScript.id}/audit`, {
      method: "POST",
      body: { action: auditAction, reason: auditReason },
    });
    setAuditing(false);
    if (data.success) {
      setAuditScript(null);
      setAuditReason("");
      load();
    } else {
      alert(data.message || "审核失败");
    }
  };

  const statusClass = { draft: "status-draft", pending: "status-pending", approved: "status-approved", rejected: "status-rejected" };
  const statusText = { draft: "草稿", pending: "待审核", approved: "已通过", rejected: "已驳回" };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">脚本管理</h1>

      <div className="flex gap-2">
        <input className="input max-w-xs" placeholder="搜索脚本" value={filters.keyword} onChange={(e) => setFilters({ ...filters, keyword: e.target.value })} onKeyDown={(e) => e.key === "Enter" && load()} />
        <select className="input max-w-[120px]" value={filters.platform} onChange={(e) => setFilters({ ...filters, platform: e.target.value })}>
          <option value="">全部平台</option><option>抖音</option><option>小红书</option><option>视频号</option><option>TikTok</option>
        </select>
        <select className="input max-w-[120px]" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">全部状态</option><option value="draft">草稿</option><option value="pending">待审核</option><option value="approved">已通过</option><option value="rejected">已驳回</option>
        </select>
        <button onClick={load} className="btn-secondary">搜索</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">脚本标题</th>
                <th className="text-left px-4 py-3 font-medium">产品</th>
                <th className="text-left px-4 py-3 font-medium">平台</th>
                <th className="text-left px-4 py-3 font-medium">类型</th>
                <th className="text-left px-4 py-3 font-medium">状态</th>
                <th className="text-left px-4 py-3 font-medium">创建时间</th>
                <th className="text-right px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {scripts.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{s.content?.title || "未命名"}</td>
                  <td className="px-4 py-3 text-gray-500">{s.productName}</td>
                  <td className="px-4 py-3 text-gray-500">{s.platform}</td>
                  <td className="px-4 py-3 text-gray-500">{s.templateName}</td>
                  <td className="px-4 py-3"><span className={statusClass[s.status]}>{statusText[s.status]}</span></td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(s.ctime)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => setViewScript(s)} className="p-1.5 text-gray-400 hover:text-brand-600"><Eye className="w-4 h-4" /></button>
                      {s.status === "pending" && (
                        <>
                          <button onClick={() => { setAuditScript(s); setAuditAction("approve"); setAuditReason(""); }} className="p-1.5 text-gray-400 hover:text-green-600" title="通过"><Check className="w-4 h-4" /></button>
                          <button onClick={() => { setAuditScript(s); setAuditAction("reject"); setAuditReason(""); }} className="p-1.5 text-gray-400 hover:text-red-500" title="驳回"><Ban className="w-4 h-4" /></button>
                        </>
                      )}
                      <button onClick={() => navigate(`/videos/generate?scriptId=${s.id}`)} className="p-1.5 text-gray-400 hover:text-brand-600"><Video className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(s.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {scripts.length === 0 && <tr><td colSpan={7} className="text-center py-12 text-gray-400">暂无脚本</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {viewScript && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center overflow-y-auto p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full my-8 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold">{viewScript.content?.title}</h3>
              <button onClick={() => setViewScript(null)}><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div className="px-5 py-4 space-y-3 text-sm max-h-[70vh] overflow-y-auto">
              <div><span className="text-gray-400">钩子：</span>{viewScript.content?.hook}</div>
              <div><span className="text-gray-400">CTA：</span>{viewScript.content?.cta}</div>
              <div>
                <span className="text-gray-400">场景：</span>
                <div className="mt-1 space-y-2">
                  {viewScript.content?.scenes?.map((sc, i) => (
                    <div key={i} className="bg-gray-50 rounded-lg p-3">
                      <div className="text-xs text-gray-400 mb-1">场景{sc.scene} · {sc.duration}</div>
                      <div>{sc.narration}</div>
                      <div className="text-xs text-gray-500 mt-1">🎬 {sc.visual}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">{viewScript.content?.hashtags?.map((t, i) => <span key={i} className="badge bg-blue-50 text-blue-500">#{t}</span>)}</div>
            </div>
          </div>
        </div>
      )}

      {/* 审核弹窗 */}
      {auditScript && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold">
                {auditAction === "approve" ? "通过审核" : "驳回脚本"} — {auditScript.content?.title}
              </h3>
              <button onClick={() => setAuditScript(null)}><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <p className="text-sm text-gray-500">
                {auditAction === "approve" ? "确认通过此脚本的审核？通过后可用于视频生成。" : "确认驳回此脚本？请填写驳回原因。"}
              </p>
              {auditAction === "reject" && (
                <textarea
                  className="input min-h-[80px]"
                  placeholder="驳回原因（可选）"
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                />
              )}
              <div className="flex gap-2 justify-end">
                <button onClick={() => setAuditScript(null)} className="btn-secondary">取消</button>
                <button
                  onClick={handleAudit}
                  disabled={auditing}
                  className={auditAction === "approve" ? "btn-primary flex items-center gap-1" : "btn-primary bg-red-500 hover:bg-red-600 flex items-center gap-1"}
                >
                  {auditing ? <Loader2 className="w-4 h-4 animate-spin" /> : auditAction === "approve" ? <Check className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                  {auditAction === "approve" ? "确认通过" : "确认驳回"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
