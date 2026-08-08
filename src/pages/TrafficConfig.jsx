import { useState, useEffect } from "react";
import { Loader2, Save } from "lucide-react";
import { api } from "../api";

export default function TrafficConfig() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/traffic/config").then((d) => { if (d.success) setConfig(d.config); setLoading(false); });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await api("/traffic/config", { method: "PUT", body: config });
    setSaving(false);
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  if (!config) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">引流配置</h1>
      <div className="card p-5 space-y-4 max-w-2xl">
        <div><label className="block text-xs text-gray-500 mb-1">官网地址</label><input className="input" value={config.websiteUrl} onChange={(e) => setConfig({ ...config, websiteUrl: e.target.value })} placeholder="https://your-company.com" /></div>
        <div><label className="block text-xs text-gray-500 mb-1">订阅页地址</label><input className="input" value={config.subscribeUrl} onChange={(e) => setConfig({ ...config, subscribeUrl: e.target.value })} placeholder="https://your-company.com/subscribe" /></div>
        <div><label className="block text-xs text-gray-500 mb-1">引导话术</label><input className="input" value={config.guideText} onChange={(e) => setConfig({ ...config, guideText: e.target.value })} placeholder="了解更多请访问官网" /></div>
        <div><label className="block text-xs text-gray-500 mb-1">短链</label><input className="input" value={config.shortLink} onChange={(e) => setConfig({ ...config, shortLink: e.target.value })} placeholder="自动生成或自定义短链" /></div>
        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={config.autoAttach} onChange={(e) => setConfig({ ...config, autoAttach: e.target.checked })} /> 自动挂载链接到发布内容</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={config.autoComment} onChange={(e) => setConfig({ ...config, autoComment: e.target.checked })} /> 评论区自动引流</label>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-1"><Save className="w-4 h-4" /> {saving ? "保存中..." : "保存配置"}</button>
      </div>
    </div>
  );
}
