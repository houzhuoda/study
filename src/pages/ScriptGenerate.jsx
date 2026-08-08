import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Loader2, Video, Send, Check, AlertTriangle, MessageCircle, X, RefreshCw } from "lucide-react";
import { api } from "../api";

export default function ScriptGenerate() {
  const [products, setProducts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState({ productId: "", templateId: "voiceover", platform: "抖音", duration: "30", language: "中文", ctaEnabled: true, sellingPoints: "" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkResult, setCheckResult] = useState(null);
  const navigate = useNavigate();

  // AI 对话状态
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  const QUICK_PROMPTS = [
    "让脚本更口语化、自然一些",
    "增加故事情节，让内容更引人入胜",
    "让开场更有冲击力，3秒内抓住观众",
    "增加互动感，让观众有参与感",
    "让文案更有情感共鸣",
    "简化语言，让小白也能听懂",
  ];

  useEffect(() => {
    api("/products").then((d) => { if (d.success) { setProducts(d.products); if (d.products[0]) setForm((f) => ({ ...f, productId: d.products[0].id })); } });
    api("/content/templates").then((d) => { if (d.success) setTemplates(d.templates); });
  }, []);

  const handleGenerate = async () => {
    if (!form.productId) { setError("请先选择产品"); return; }
    setLoading(true); setError(""); setResult(null);
    const data = await api("/content/scripts", { method: "POST", body: form });
    if (data.success) { setResult(data.script); } else { setError(data.message || "生成失败"); }
    setLoading(false);
  };

  const handleCheckWords = async () => {
    if (!result?.content) return;
    const text = JSON.stringify(result.content);
    const data = await api("/content/check-words", { method: "POST", body: { text } });
    if (data.success) setCheckResult(data);
  };

  const handleSubmit = async () => {
    await api(`/content/scripts/${result.id}/submit`, { method: "POST" });
    navigate("/content/scripts");
  };

  // AI 对话发送
  const handleChatSend = async (text) => {
    const msg = (text || chatInput).trim();
    if (!msg || chatLoading || !result?.id) return;

    const userMsg = { role: "user", content: msg };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const data = await api(`/content/scripts/${result.id}/chat`, {
        method: "POST",
        body: {
          message: msg,
          history: chatMessages.map((m) => ({ role: m.role, content: m.content })),
        },
      });

      if (data.success) {
        const aiMsg = { role: "assistant", content: data.reply, updated: !!data.content };
        setChatMessages((prev) => [...prev, aiMsg]);
        if (data.content) {
          setResult((prev) => ({ ...prev, content: data.content }));
        }
      } else {
        setChatMessages((prev) => [...prev, { role: "assistant", content: "抱歉，优化失败：" + (data.message || "未知错误"), error: true }]);
      }
    } catch (err) {
      setChatMessages((prev) => [...prev, { role: "assistant", content: "网络错误，请重试", error: true }]);
    }
    setChatLoading(false);
  };

  // 自动滚动到底部
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">脚本生成</h1>

      <div className="card p-5">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">选择产品</label>
            <select className="input" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
              <option value="">请选择</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">脚本类型</label>
            <select className="input" value={form.templateId} onChange={(e) => setForm({ ...form, templateId: e.target.value })}>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name} - {t.desc}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">平台</label>
            <select className="input" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
              <option>抖音</option><option>小红书</option><option>视频号</option><option>B站</option><option>快手</option><option>TikTok</option><option>Instagram</option><option>YouTube</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">时长</label>
            <select className="input" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })}>
              <option value="15">15秒</option><option value="30">30秒</option><option value="60">60秒</option><option value="90">90秒</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">语言</label>
            <select className="input" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              <option>中文</option><option>English</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">CTA引导</label>
            <select className="input" value={form.ctaEnabled} onChange={(e) => setForm({ ...form, ctaEnabled: e.target.value === "true" })}>
              <option value="true">开启</option><option value="false">关闭</option>
            </select>
          </div>
          <div className="col-span-3">
            <label className="block text-xs text-gray-500 mb-1">卖点补充（可选，留空使用产品自带）</label>
            <input className="input" placeholder="如：24小时自动回复、零代码搭建" value={form.sellingPoints} onChange={(e) => setForm({ ...form, sellingPoints: e.target.value })} />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button onClick={handleGenerate} disabled={loading} className="btn-primary flex items-center gap-1">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 生成脚本
          </button>
          {error && <span className="text-red-500 text-sm self-center">{error}</span>}
        </div>
      </div>

      {result && (
        <div className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">脚本结果</h3>
            <div className="flex gap-2">
              <button onClick={handleCheckWords} className="btn-secondary flex items-center gap-1 text-sm"><AlertTriangle className="w-3 h-3" /> 违禁词检测</button>
              <button onClick={() => navigate(`/videos/generate?scriptId=${result.id}`)} className="btn-secondary flex items-center gap-1 text-sm"><Video className="w-3 h-3" /> 生成视频</button>
              <button onClick={handleSubmit} className="btn-primary flex items-center gap-1 text-sm"><Send className="w-3 h-3" /> 提交审核</button>
            </div>
          </div>

          {checkResult && (
            <div className={`p-3 rounded-lg text-sm ${checkResult.hasBanned ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"}`}>
              {checkResult.hasBanned ? `发现违禁词：${checkResult.bannedWords.join("、")}` : "未发现违禁词 ✓"}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div><span className="text-xs text-gray-400">标题</span><p className="font-medium">{result.content.title}</p></div>
            <div><span className="text-xs text-gray-400">钩子</span><p>{result.content.hook}</p></div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-500 mb-2">场景详情</h4>
            <div className="space-y-2">
              {result.content.scenes?.map((sc, i) => (
                <div key={i} className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">场景{sc.scene} · {sc.duration}</div>
                  <div className="text-sm font-medium">{sc.narration}</div>
                  <div className="text-xs text-gray-500 mt-1">字幕：{sc.subtitle}</div>
                  <div className="text-xs text-gray-400 mt-1">🎬 {sc.visual}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div><span className="text-xs text-gray-400">CTA</span><p>{result.content.cta}</p></div>
            <div><span className="text-xs text-gray-400">标签</span><div className="flex flex-wrap gap-1 mt-1">{result.content.hashtags?.map((t, i) => <span key={i} className="badge bg-blue-50 text-blue-500">#{t}</span>)}</div></div>
          </div>

          {result.content.copywriting && (
            <div><span className="text-xs text-gray-400">社媒文案</span><p className="text-sm mt-1 bg-gray-50 p-3 rounded-lg whitespace-pre-wrap">{result.content.copywriting}</p></div>
          )}
        </div>
      )}

      {result && (
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2"><MessageCircle className="w-5 h-5 text-brand-600" /> AI 对话优化</h3>
            <button onClick={() => setChatOpen(!chatOpen)} className="text-sm text-brand-600 hover:underline">
              {chatOpen ? "收起" : "展开"}
            </button>
          </div>

          {chatOpen && (
            <>
              <div className="text-xs text-gray-400">告诉 AI 你的想法，它会自动优化脚本内容。比如："让脚本更口语化"、"增加一个场景"、"换一个更有趣的开场"。</div>

              {/* 快捷提示 */}
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((q, i) => (
                  <button key={i} onClick={() => handleChatSend(q)} disabled={chatLoading} className="px-3 py-1 text-xs rounded-full bg-brand-50 text-brand-600 hover:bg-brand-100 transition-colors disabled:opacity-50">
                    {q}
                  </button>
                ))}
              </div>

              {/* 对话消息列表 */}
              {chatMessages.length > 0 && (
                <div className="space-y-2 max-h-[400px] overflow-y-auto p-3 bg-gray-50 rounded-lg">
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                        msg.role === "user"
                          ? "bg-brand-600 text-white"
                          : msg.error
                          ? "bg-red-50 text-red-600"
                          : "bg-white border border-gray-100"
                      }`}>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        {msg.updated && <p className="text-xs text-green-500 mt-1 flex items-center gap-1"><Check className="w-3 h-3" /> 脚本已更新</p>}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-gray-100 rounded-lg px-3 py-2 text-sm flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> AI 正在思考...
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              )}

              {/* 输入框 */}
              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="输入你的优化需求..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleChatSend(); } }}
                  disabled={chatLoading}
                />
                <button onClick={() => handleChatSend()} disabled={chatLoading || !chatInput.trim()} className="btn-primary flex items-center gap-1">
                  {chatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} 发送
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
