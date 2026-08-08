import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Loader2, Copy, Check, FileText, History, Trash2, ChevronRight, X } from "lucide-react";
import { api, formatDate } from "../api";

export default function SellingPoints() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ productId: "", industry: "通用", platform: "抖音", language: "中文" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api("/products").then((d) => {
      if (d.success) {
        setProducts(d.products);
        if (d.products.length > 0) setForm((f) => ({ ...f, productId: d.products[0].id }));
      }
    });
    loadHistory();
  }, []);

  const loadHistory = () => {
    setHistoryLoading(true);
    api("/content/selling-points").then((d) => {
      if (d.success) setHistory(d.items);
      setHistoryLoading(false);
    });
  };

  const handleGenerate = async () => {
    if (!form.productId) { setError("请先选择产品"); return; }
    setLoading(true); setError(""); setResult(null);
    const data = await api("/content/selling-points", { method: "POST", body: form });
    if (data.success) {
      setResult(data.sellingPoints);
      loadHistory();
    } else {
      setError(data.message || "生成失败");
    }
    setLoading(false);
  };

  const handleViewHistory = (item) => {
    setResult(item);
    setShowHistory(false);
  };

  const handleDeleteHistory = async (id) => {
    if (!confirm("确认删除此记录？")) return;
    await api(`/content/selling-points/${id}`, { method: "DELETE" });
    loadHistory();
  };

  const copyAll = () => {
    if (!result) return;
    const text = `核心卖点：\n${result.coreSellingPoints?.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n痛点：\n${result.painPoints?.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n场景：\n${result.scenarios?.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n差异化：${result.differentiation}\n\n转化话术：\n${result.conversionPitch?.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
    navigator.clipboard.writeText(text);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">AI 卖点挖掘</h1>
        <button onClick={() => { setShowHistory(!showHistory); if (!showHistory) loadHistory(); }} className="btn-secondary flex items-center gap-1 text-sm">
          <History className="w-4 h-4" /> 历史记录 ({history.length})
        </button>
      </div>

      {/* 历史记录抽屉 */}
      {showHistory && (
        <div className="card p-4 space-y-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm">历史记录</h3>
            <button onClick={() => setShowHistory(false)}><X className="w-4 h-4 text-gray-400" /></button>
          </div>
          {historyLoading ? (
            <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-brand-600" /></div>
          ) : history.length === 0 ? (
            <p className="text-center py-6 text-gray-400 text-sm">暂无历史记录</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {history.map((h) => (
                <div key={h.id} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3 hover:bg-gray-100 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{h.productName}</div>
                    <div className="text-xs text-gray-400">
                      {h.industry} · {h.platform} · {h.language} · {formatDate(h.ctime)}
                    </div>
                  </div>
                  <button onClick={() => handleViewHistory(h)} className="p-1.5 text-gray-400 hover:text-brand-600" title="查看">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDeleteHistory(h.id)} className="p-1.5 text-gray-400 hover:text-red-500" title="删除">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card p-5">
        <div className="grid grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">选择产品</label>
            <select className="input" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
              <option value="">请选择</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">行业</label>
            <select className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
              <option>通用</option><option>ToB</option><option>ToC</option><option>电商</option><option>教育</option><option>制造</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">平台风格</label>
            <select className="input" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
              <option>抖音</option><option>小红书</option><option>TikTok</option><option>Facebook</option><option>YouTube</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">语言</label>
            <select className="input" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              <option>中文</option><option>English</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button onClick={handleGenerate} disabled={loading} className="btn-primary flex items-center gap-1">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 开始挖掘
          </button>
          {error && <span className="text-red-500 text-sm self-center">{error}</span>}
        </div>
      </div>

      {result && (
        <div className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">挖掘结果 — {result.productName}</h3>
            <div className="flex gap-2">
              <button onClick={copyAll} className="btn-secondary flex items-center gap-1 text-sm">
                {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />} 复制全部
              </button>
              <button onClick={() => navigate("/content/scripts/generate")} className="btn-primary flex items-center gap-1 text-sm">
                <FileText className="w-3 h-3" /> 生成脚本
              </button>
            </div>
          </div>

          <ResultSection title="核心卖点" items={result.coreSellingPoints} />
          <ResultSection title="用户痛点" items={result.painPoints} />
          <ResultSection title="使用场景" items={result.scenarios} />
          <div>
            <h4 className="text-sm font-medium text-gray-500 mb-1">差异化价值</h4>
            <p className="text-sm">{result.differentiation}</p>
          </div>
          <ResultSection title="转化话术" items={result.conversionPitch} />
        </div>
      )}
    </div>
  );
}

function ResultSection({ title, items }) {
  if (!items?.length) return null;
  return (
    <div>
      <h4 className="text-sm font-medium text-gray-500 mb-1">{title}</h4>
      <ul className="space-y-1">
        {items.map((s, i) => <li key={i} className="text-sm flex gap-2"><span className="text-brand-600">•</span><span>{s}</span></li>)}
      </ul>
    </div>
  );
}
