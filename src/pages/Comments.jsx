import { useState, useEffect } from "react";
import { Loader2, Bot, Send, Target } from "lucide-react";
import { api, formatDate } from "../api";

export default function Comments() {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [replying, setReplying] = useState(null);
  const [replyText, setReplyText] = useState("");

  const load = () => {
    setLoading(true);
    api(`/interaction/comments${filter ? `?replyStatus=${filter}` : ""}`).then((d) => {
      if (d.success) setComments(d.comments);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const handleReply = async (id, useAI) => {
    setReplying(id);
    const data = await api(`/interaction/comments/${id}/reply`, { method: "POST", body: { reply: useAI ? "" : replyText, useAI } });
    if (data.success) { setReplyText(""); load(); }
    setReplying(null);
  };

  const handleMarkLead = async (id) => {
    await api(`/interaction/comments/${id}/mark-lead`, { method: "POST" });
    load();
  };

  const intentColor = { high: "bg-red-50 text-red-600", medium: "bg-yellow-50 text-yellow-600", low: "bg-gray-100 text-gray-500" };
  const intentText = { high: "高意向", medium: "中等", low: "低" };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">评论管理</h1>
      <div className="flex gap-2">
        <select className="input max-w-[120px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">全部</option><option value="unreplied">未回复</option><option value="replied">已回复</option>
        </select>
        <button onClick={load} className="btn-secondary">刷新</button>
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="space-y-2">
          {comments.map((c) => (
            <div key={c.id} className="card p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{c.user || "匿名用户"}</span>
                    <span className="text-xs text-gray-400">{c.platform}</span>
                    {c.intent && <span className={`badge ${intentColor[c.intent]}`}>{intentText[c.intent]}</span>}
                    <span className="text-xs text-gray-400">{formatDate(c.ctime)}</span>
                  </div>
                  <p className="text-sm text-gray-700">{c.content}</p>
                  {c.reply && <div className="mt-2 bg-blue-50 rounded-lg p-2 text-sm"><span className="text-blue-600 text-xs">回复：</span>{c.reply}</div>}
                </div>
              </div>
              {c.replyStatus === "unreplied" && (
                <div className="mt-3 flex gap-2 items-center">
                  <input className="input flex-1 text-sm" placeholder="手动回复..." value={replying === c.id ? replyText : ""} onChange={(e) => { setReplying(c.id); setReplyText(e.target.value); }} />
                  <button onClick={() => handleReply(c.id, false)} disabled={replying === c.id && !replyText} className="btn-secondary text-sm flex items-center gap-1"><Send className="w-3 h-3" /> 回复</button>
                  <button onClick={() => handleReply(c.id, true)} className="btn-primary text-sm flex items-center gap-1"><Bot className="w-3 h-3" /> AI回复</button>
                  <button onClick={() => handleMarkLead(c.id)} className="btn-secondary text-sm flex items-center gap-1"><Target className="w-3 h-3" /> 标线索</button>
                </div>
              )}
            </div>
          ))}
          {comments.length === 0 && <div className="text-center py-12 text-gray-400">暂无评论</div>}
        </div>
      )}
    </div>
  );
}
