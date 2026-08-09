import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Video, Loader2, Sparkles, CheckCircle, Play, X, Download, Send, Film, Music, Image as ImageIcon } from "lucide-react";
import { api, getToken } from "../api";
import { startGlobalPolling, stopGlobalPolling, setOnStatusChange, getPollingVideoId } from "../videoPollManager";

const VOICE_OPTIONS = [
  { value: "female-zh", label: "女声·晓晓（标准）" },
  { value: "female-zh-warm", label: "女声·晓伊（温暖）" },
  { value: "female-zh-sweet", label: "女声·晓墨（甜美）" },
  { value: "female-zh-lively", label: "女声·晓瑞（活泼）" },
  { value: "female-zh-child", label: "女声·晓涵（清新）" },
  { value: "female-zh-news", label: "女声·晓梦（新闻）" },
  { value: "male-zh", label: "男声·云希（标准）" },
  { value: "male-zh-mature", label: "男声·云健（成熟）" },
  { value: "male-zh-young", label: "男声·云扬（年轻）" },
  { value: "male-zh-calm", label: "男声·云皓（沉稳）" },
  { value: "male-zh-powerful", label: "男声·云泽（浑厚）" },
  { value: "male-zh-news", label: "男声·云枫（新闻）" },
  { value: "female-en", label: "Female·Jenny (Standard)" },
  { value: "female-en-warm", label: "Female·Ava (Warm)" },
  { value: "female-en-cheerful", label: "Female·Amber (Cheerful)" },
  { value: "female-en-professional", label: "Female·Ashley (Professional)" },
  { value: "male-en", label: "Male·Guy (Standard)" },
  { value: "male-en-warm", label: "Male·Davis (Warm)" },
  { value: "male-en-calm", label: "Male·Jason (Calm)" },
  { value: "male-en-professional", label: "Male·Tony (Professional)" },
  { value: "female-ja", label: "女性·七海 (日本語)" },
  { value: "male-ja", label: "男性·圭太 (日本語)" },
  { value: "female-ko", label: "여성·선히 (한국어)" },
  { value: "male-ko", label: "남성·인준 (한국어)" },
];

export default function VideoGenerate() {
  const [searchParams] = useSearchParams();
  const [scripts, setScripts] = useState([]);
  const [form, setForm] = useState({ scriptId: searchParams.get("scriptId") || "", mode: "graphic", ratio: "9:16", duration: "30", voice: "female-zh", subtitleStyle: "default" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const navigate = useNavigate();
  const elapsedRef = useRef(null);

  useEffect(() => {
    api("/content/scripts?status=approved").then((d) => {
      if (d.success) {
        setScripts(d.scripts);
        if (!form.scriptId && d.scripts.length > 0) setForm((f) => ({ ...f, scriptId: d.scripts[0].id }));
      }
    });
    api("/content/scripts").then((d) => {
      if (d.success) {
        const all = d.scripts.filter((s) => s.status === "approved" || s.status === "draft");
        setScripts(all);
        if (!form.scriptId && all.length > 0) setForm((f) => ({ ...f, scriptId: all[0].id }));
      }
    });
    // 加载素材库 - 根据选中脚本的 productId
    const loadMaterials = (scriptId) => {
      const script = scripts.find((s) => s.id === scriptId);
      if (!script) { setMaterials([]); return; }
      api(`/system/materials?productId=${script.productId}`).then((d) => {
        if (d.success) setMaterials(d.materials);
      });
    };
    if (form.scriptId) loadMaterials(form.scriptId);

    // 恢复全局轮询状态到当前组件
    const pollingId = getPollingVideoId();
    if (pollingId) {
      api(`/videos/${pollingId}`).then((d) => {
        if (d.success) setResult(d.video);
      });
    } else {
      // 没有正在运行的轮询，检查是否有生成中的视频并自动恢复
      api("/videos").then((d) => {
        if (!d.success) return;
        const active = d.videos.find((v) => v.status === "generating" || v.status === "clip_ready" || v.status === "combining");
        if (active) {
          setResult(active);
          if (elapsedRef.current) clearInterval(elapsedRef.current);
          const startTime = new Date(active.ctime).getTime();
          setElapsed(Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
          elapsedRef.current = setInterval(() => {
            setElapsed(Math.floor((Date.now() - startTime) / 1000));
          }, 1000);
          setOnStatusChange((video) => setResult(video));
          startGlobalPolling(active.id, (video) => setResult(video));
        }
      });
    }
    setOnStatusChange((video) => setResult(video));
  }, [scripts]);

  const toggleMaterial = (mat) => {
    setSelectedMaterials((prev) => {
      const exists = prev.find((m) => m.id === mat.id);
      if (exists) return prev.filter((m) => m.id !== mat.id);
      return [...prev, mat];
    });
  };

  // 切换脚本时重新加载该产品的素材
  useEffect(() => {
    if (!form.scriptId || scripts.length === 0) return;
    const script = scripts.find((s) => s.id === form.scriptId);
    if (!script) return;
    setSelectedMaterials([]);
    api(`/system/materials?productId=${script.productId}`).then((d) => {
      if (d.success) setMaterials(d.materials);
    });
  }, [form.scriptId, scripts]);

  const handleGenerate = async () => {
    if (!form.scriptId) { setError("请先选择脚本"); return; }
    setLoading(true); setError(""); setResult(null);
    stopGlobalPolling();
    setElapsed(0);

    const data = await api("/videos", {
      method: "POST",
      body: {
        ...form,
        materialIds: selectedMaterials.map((m) => m.id),
        materialUrls: selectedMaterials.map((m) => ({ id: m.id, url: m.url, type: m.type, name: m.name })),
      },
    });
    if (data.success) {
      setResult(data.video);
      // 开始计时
      if (elapsedRef.current) clearInterval(elapsedRef.current);
      const startTime = Date.now();
      elapsedRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
      setOnStatusChange((video) => setResult(video));
      startGlobalPolling(data.video.id, (video) => setResult(video));
    } else {
      setError(data.message || "生成失败");
    }
    setLoading(false);
  };

  // 结果状态变化时管理计时器
  useEffect(() => {
    if (result && (result.status === "completed" || result.status === "failed")) {
      if (elapsedRef.current) { clearInterval(elapsedRef.current); elapsedRef.current = null; }
    }
  }, [result?.status]);

  // 组件卸载时清理计时器
  useEffect(() => {
    return () => { if (elapsedRef.current) clearInterval(elapsedRef.current); };
  }, []);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const getEstimatedRemaining = () => {
    if (!result || result.status !== "generating") return null;
    const progress = result.progress || 0;
    if (progress <= 0 || elapsed < 3) return null;
    const totalEstimate = (elapsed / progress) * 100;
    const remaining = Math.max(0, Math.round(totalEstimate - elapsed));
    return formatTime(remaining);
  };

  const handleDownload = () => {
    if (!result?.url) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `video_${result.productName || "marketing"}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">AI 视频生成</h1>

      <div className="card p-5">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">选择脚本</label>
            <select className="input" value={form.scriptId} onChange={(e) => setForm({ ...form, scriptId: e.target.value })}>
              <option value="">请选择</option>
              {scripts.map((s) => <option key={s.id} value={s.id}>{s.content?.title || s.productName}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">生成模式</label>
            <select className="input" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="graphic">图文+字幕+配音</option>
              <option value="digital-human">数字人播报</option>
              <option value="mix">素材混剪</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">视频比例</label>
            <select className="input" value={form.ratio} onChange={(e) => setForm({ ...form, ratio: e.target.value })}>
              <option value="9:16">9:16 竖屏</option><option value="16:9">16:9 横屏</option><option value="1:1">1:1 方形</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">时长</label>
            <select className="input" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })}>
              <option value="30">30秒</option><option value="60">60秒</option><option value="90">90秒</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">配音音色</label>
            <select className="input" value={form.voice} onChange={(e) => setForm({ ...form, voice: e.target.value })}>
              {VOICE_OPTIONS.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">字幕样式</label>
            <select className="input" value={form.subtitleStyle} onChange={(e) => setForm({ ...form, subtitleStyle: e.target.value })}>
              <option value="default">默认白色</option><option value="yellow">黄色描边</option><option value="brand">品牌色</option>
            </select>
          </div>
        </div>

        {/* 素材选择 */}
        <div className="mt-4">
          <label className="block text-xs text-gray-500 mb-2">素材库（可选，选择后 AI 将混剪这些素材）</label>
          {materials.length === 0 ? (
            <p className="text-xs text-gray-400">暂无素材，请先到「系统管理 → 素材库」上传素材</p>
          ) : (
            <div className="grid grid-cols-6 gap-2 max-h-48 overflow-y-auto">
              {materials.map((m) => {
                const selected = selectedMaterials.find((sm) => sm.id === m.id);
                return (
                  <div
                    key={m.id}
                    onClick={() => toggleMaterial(m)}
                    className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${selected ? "border-brand-600 ring-2 ring-brand-200" : "border-transparent hover:border-gray-200"}`}
                  >
                    <div className="aspect-video bg-gray-100 flex items-center justify-center">
                      {m.type === "image" || m.type === "logo" ? (
                        <img src={m.url} alt={m.name} className="w-full h-full object-cover" />
                      ) : m.type === "video" ? (
                        <div className="flex flex-col items-center text-gray-400"><Film className="w-5 h-5" /><span className="text-xs mt-0.5">视频</span></div>
                      ) : m.type === "music" ? (
                        <div className="flex flex-col items-center text-gray-400"><Music className="w-5 h-5" /><span className="text-xs mt-0.5">音频</span></div>
                      ) : (
                        <div className="flex flex-col items-center text-gray-400"><ImageIcon className="w-5 h-5" /><span className="text-xs mt-0.5">图片</span></div>
                      )}
                    </div>
                    <div className="text-xs truncate px-1 py-0.5 bg-white">{m.name}</div>
                    {selected && (
                      <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-brand-600 flex items-center justify-center">
                        <CheckCircle className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {selectedMaterials.length > 0 && (
            <p className="text-xs text-brand-600 mt-1">已选择 {selectedMaterials.length} 个素材</p>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <button onClick={handleGenerate} disabled={loading} className="btn-primary flex items-center gap-1">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 生成视频
          </button>
          {error && <span className="text-red-500 text-sm self-center">{error}</span>}
        </div>
      </div>

      {/* 生成进度 */}
      {result && (result.status === "generating" || result.status === "combining" || result.status === "clip_ready") && (
        <div className="card p-5 space-y-4">
          {/* 缩略图 + 状态 */}
          <div className="flex items-start gap-4">
            {/* 缩略图占位 */}
            <div className={`bg-gray-900 rounded-lg flex items-center justify-center flex-shrink-0 ${result.ratio === "9:16" ? "aspect-[9/16] w-24" : result.ratio === "16:9" ? "aspect-video w-48" : "w-24 aspect-square"}`}>
              {result.thumbnail ? (
                <img src={result.thumbnail} alt="缩略图" className="w-full h-full object-cover rounded-lg" />
              ) : (
                <div className="text-center text-white/60">
                  <Video className="w-8 h-8 mx-auto mb-1" />
                  <span className="text-xs">生成中</span>
                </div>
              )}
            </div>

            {/* 状态信息 */}
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
                <span className="font-medium">
                  {result.status === "generating" ? "AI 视频生成中" : result.status === "clip_ready" ? "准备合成" : "合成最终视频"}
                </span>
              </div>
              <p className="text-xs text-gray-400">
                {result.status === "generating" ? "CogVideoX 正在生成视频画面，通常需要 2-5 分钟" : "正在合成 AI 画面 + 配音 + 字幕"}
              </p>

              {/* 时间信息 */}
              <div className="flex gap-4 text-sm pt-1">
                <div>
                  <span className="text-gray-400 text-xs">已用时间</span>
                  <div className="font-mono font-medium text-gray-700">{formatTime(elapsed)}</div>
                </div>
                {getEstimatedRemaining() && (
                  <div>
                    <span className="text-gray-400 text-xs">预计剩余</span>
                    <div className="font-mono font-medium text-brand-600">~{getEstimatedRemaining()}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 进度条 */}
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-500">生成进度</span>
              <span className="font-bold text-brand-600">{result.progress || 0}%</span>
            </div>
            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-brand-500 to-brand-700 rounded-full transition-all duration-500" style={{ width: `${result.progress || 0}%` }} />
            </div>
          </div>

          <p className="text-xs text-gray-400 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-green-400" />
            可以切换到其他页面操作，生成完成后会自动保存
          </p>
        </div>
      )}

      {result && (
        <div className="card p-5 space-y-4">
          <h3 className="font-semibold">视频生成结果</h3>
          <div className="flex items-center gap-4">
            <div
              className={`bg-gray-900 rounded-lg flex items-center justify-center ${result.ratio === "9:16" ? "aspect-[9/16] w-32" : result.ratio === "16:9" ? "aspect-video w-64" : "w-32 aspect-square"} ${result.status === "completed" ? "cursor-pointer relative group" : ""}`}
              onClick={() => result.status === "completed" && setShowPreview(true)}
            >
              {result.thumbnail && result.status !== "completed" ? (
                <img src={result.thumbnail} alt="缩略图" className="w-full h-full object-cover rounded-lg" />
              ) : result.status === "generating" ? (
                <div className="text-center text-white">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  <span className="text-xs">{result.progress || 0}%</span>
                </div>
              ) : result.status === "completed" ? (
                <>
                  <Video className="w-8 h-8 text-white/60 group-hover:opacity-0 transition-opacity" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
                      <Play className="w-6 h-6 text-white fill-white" />
                    </div>
                  </div>
                </>
              ) : (
                <Video className="w-8 h-8 text-white/60" />
              )}
            </div>
            <div className="flex-1 space-y-2 text-sm">
              {/* 进度条 */}
              {result.status === "generating" && (
                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                    <span>生成进度</span>
                    <span>{result.progress || 0}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-600 rounded-full transition-all duration-300" style={{ width: `${result.progress || 0}%` }} />
                  </div>
                </div>
              )}
              <div>
                <span className="text-gray-400">状态：</span>
                {result.status === "completed"
                  ? <span className="text-green-600 flex items-center gap-1 inline-flex"><CheckCircle className="w-3.5 h-3.5" /> 已完成</span>
                  : result.status === "failed"
                  ? <span className="text-red-500">生成失败</span>
                  : result.status === "clip_ready"
                  ? <span className="text-blue-600 flex items-center gap-1 inline-flex"><Loader2 className="w-3.5 h-3.5 animate-spin" /> 合成中...</span>
                  : result.status === "combining"
                  ? <span className="text-blue-600 flex items-center gap-1 inline-flex"><Loader2 className="w-3.5 h-3.5 animate-spin" /> 合成中...</span>
                  : <span className="text-yellow-600 flex items-center gap-1 inline-flex"><Loader2 className="w-3.5 h-3.5 animate-spin" /> AI 生成中...</span>
                }
              </div>
              <div><span className="text-gray-400">模式：</span>{form.mode}</div>
              <div><span className="text-gray-400">比例：</span>{form.ratio}</div>
              <div><span className="text-gray-400">时长：</span>{form.duration}秒</div>
              {result.status === "completed" && (
                <div className="flex gap-2 pt-2">
                  <button onClick={handleDownload} className="btn-secondary text-sm flex items-center gap-1"><Download className="w-3.5 h-3.5" /> 下载视频</button>
                  <button onClick={() => navigate("/publish/tasks")} className="btn-primary text-sm">去发布</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 视频预览弹窗 */}
      {showPreview && result && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setShowPreview(false)}>
          <div className="bg-white rounded-xl max-w-3xl w-full shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="font-semibold">{result.productName}</h3>
              <button onClick={() => setShowPreview(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="bg-black flex items-center justify-center" style={{ maxHeight: "60vh" }}>
              {result.url ? (
                <video
                  src={result.url}
                  poster={result.thumbnail || undefined}
                  controls
                  autoPlay
                  loop
                  className="max-h-[60vh]"
                  style={{ aspectRatio: result.ratio === "9:16" ? "9/16" : result.ratio === "16:9" ? "16/9" : "1/1", maxWidth: result.ratio === "9:16" ? "300px" : "100%" }}
                />
              ) : (
                <div className="w-full flex items-center justify-center" style={{ aspectRatio: result.ratio === "9:16" ? "9/16" : result.ratio === "16:9" ? "16/9" : "1/1", maxHeight: "60vh", maxWidth: result.ratio === "9:16" ? "300px" : "100%" }}>
                  <Video className="w-16 h-16 text-white/20" />
                </div>
              )}
            </div>
            <div className="px-5 py-4 flex items-center justify-between">
              <div className="text-sm text-gray-500">模式：{form.mode} · 比例：{form.ratio} · 时长：{form.duration}秒</div>
              <div className="flex gap-2">
                <button onClick={handleDownload} className="btn-secondary text-sm flex items-center gap-1"><Download className="w-3.5 h-3.5" /> 下载</button>
                <button onClick={() => { setShowPreview(false); navigate("/publish/tasks"); }} className="btn-primary text-sm flex items-center gap-1"><Send className="w-3.5 h-3.5" /> 去发布</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
