import { useState, useEffect } from "react";
import { Loader2, RotateCcw, ExternalLink, CheckCircle, XCircle, Clock } from "lucide-react";
import { api, formatDate } from "../api";

const PLATFORM_LINKS = {
  "抖音": "https://www.douyin.com",
  "视频号": "https://channels.weixin.qq.com",
  "小红书": "https://www.xiaohongshu.com",
  "B站": "https://www.bilibili.com",
  "微博": "https://weibo.com",
  "快手": "https://www.kuaishou.com",
  "TikTok": "https://www.tiktok.com",
  "Instagram": "https://www.instagram.com",
  "Facebook": "https://www.facebook.com",
  "YouTube": "https://www.youtube.com",
  "X": "https://x.com",
  "LinkedIn": "https://www.linkedin.com",
};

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

  useEffect(() => { load(); }, [status]);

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
        <div className="space-y-3">
          {records.map((r) => (
            <div key={r.id} className="card p-4 space-y-3">
              {/* 头部：标题 + 状态 + 时间 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-medium">{r.videoTitle}</span>
                  <span className={statusClass[r.status]}>{statusText[r.status]}</span>
                  <span className="text-xs text-gray-400">{r.type === "immediate" ? "立即发布" : "定时发布"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">{formatDate(r.ctime)}</span>
                  {r.status === "failed" && (
                    <button onClick={() => handleRetry(r.id)} className="p-1.5 text-gray-400 hover:text-brand-600" title="重试">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* 发布文案 */}
              {r.copywriting && (
                <div className="bg-gray-50 rounded-lg px-3 py-2 text-sm text-gray-600">
                  {r.copywriting}
                </div>
              )}

              {/* 各平台发布结果 */}
              {r.results && r.results.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {r.results.map((res, i) => {
                    const platformHome = PLATFORM_LINKS[res.platform] || "#";
                    return (
                      <a
                        key={i}
                        href={platformHome}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-gray-50 hover:bg-brand-50 hover:text-brand-700 transition-colors group"
                      >
                        {res.status === "success" ? (
                          <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                        ) : res.status === "failed" ? (
                          <XCircle className="w-3.5 h-3.5 text-red-500" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-yellow-500" />
                        )}
                        <span className="font-medium">{res.platform}</span>
                        {res.username && <span className="text-gray-400">@{res.username}</span>}
                        <ExternalLink className="w-3 h-3 text-gray-300 group-hover:text-brand-500" />
                      </a>
                    );
                  })}
                </div>
              ) : r.status === "publishing" ? (
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> 发布中...
                </div>
              ) : (
                <span className="text-sm text-gray-400">-</span>
              )}
            </div>
          ))}
          {records.length === 0 && (
            <div className="card text-center py-12 text-gray-400">暂无发布记录</div>
          )}
        </div>
      )}
    </div>
  );
}
