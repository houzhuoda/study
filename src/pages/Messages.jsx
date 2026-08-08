import { useState, useEffect } from "react";
import { Loader2, Bot, Send } from "lucide-react";
import { api, formatDate } from "../api";

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replying, setReplying] = useState(null);
  const [replyText, setReplyText] = useState("");

  const load = () => {
    setLoading(true);
    api("/interaction/messages").then((d) => { if (d.success) setMessages(d.messages); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleReply = async (id, useAI) => {
    setReplying(id);
    const data = await api(`/interaction/messages/${id}/reply`, { method: "POST", body: { reply: useAI ? "" : replyText, useAI } });
    if (data.success) { setReplyText(""); load(); }
    setReplying(null);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">私信管理</h1>
      <button onClick={load} className="btn-secondary">刷新</button>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="space-y-2">
          {messages.map((m) => (
            <div key={m.id} className="card p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm">{m.user || "匿名用户"}</span>
                <span className="text-xs text-gray-400">{m.platform}</span>
                <span className="text-xs text-gray-400">{formatDate(m.ctime)}</span>
              </div>
              <p className="text-sm text-gray-700">{m.content}</p>
              {m.reply && <div className="mt-2 bg-blue-50 rounded-lg p-2 text-sm"><span className="text-blue-600 text-xs">回复：</span>{m.reply}</div>}
              {m.status !== "replied" && (
                <div className="mt-3 flex gap-2 items-center">
                  <input className="input flex-1 text-sm" placeholder="回复私信..." value={replying === m.id ? replyText : ""} onChange={(e) => { setReplying(m.id); setReplyText(e.target.value); }} />
                  <button onClick={() => handleReply(m.id, false)} className="btn-secondary text-sm flex items-center gap-1"><Send className="w-3 h-3" /> 回复</button>
                  <button onClick={() => handleReply(m.id, true)} className="btn-primary text-sm flex items-center gap-1"><Bot className="w-3 h-3" /> AI回复</button>
                </div>
              )}
            </div>
          ))}
          {messages.length === 0 && <div className="text-center py-12 text-gray-400">暂无私信</div>}
        </div>
      )}
    </div>
  );
}
