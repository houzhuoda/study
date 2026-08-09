import { useState, useEffect, useRef } from "react";
import { Trash2, Loader2, Video, X, Play, Download, Send, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, formatDate, getToken } from "../api";

export default function Videos() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [previewVideo, setPreviewVideo] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [products, setProducts] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({ productId: "", ratio: "16:9", duration: "", mode: "manual" });
  const [uploadFile, setUploadFile] = useState(null);
  const pollRef = useRef(null);
  const navigate = useNavigate();

  const load = () => {
    api(`/videos${status ? `?status=${status}` : ""}`).then((d) => {
      if (d.success) setVideos(d.videos);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    api("/products").then((d) => {
      if (d.success) setProducts(d.products);
    });
  }, []);

  // 有生成中的视频时自动轮询
  useEffect(() => {
    const hasGenerating = videos.some((v) => v.status === "generating" || v.status === "clip_ready" || v.status === "combining");
    if (hasGenerating) {
      pollRef.current = setInterval(load, 1000);
    } else if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [videos]);

  const handleDelete = async (id) => {
    if (!confirm("确认删除？")) return;
    await api(`/videos/${id}`, { method: "DELETE" });
    load();
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    if (!uploadForm.productId) { alert("请选择产品"); return; }

    setUploading(true);
    try {
      const product = products.find((p) => p.id === uploadForm.productId);
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("productId", uploadForm.productId);
      formData.append("productName", product?.name || "");
      formData.append("ratio", uploadForm.ratio);
      formData.append("duration", uploadForm.duration);
      formData.append("mode", uploadForm.mode);

      const res = await fetch("/api/videos/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setShowUpload(false);
        setUploadFile(null);
        setUploadForm({ productId: "", ratio: "16:9", duration: "", mode: "manual" });
        load();
      } else {
        alert(data.message || "上传失败");
      }
    } catch (err) {
      alert("上传失败: " + err.message);
    }
    setUploading(false);
  };

  const handleDownload = (video) => {
    if (!video?.url) return;
    const a = document.createElement("a");
    a.href = video.url;
    a.download = `video_${video.productName || "marketing"}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const statusClass = { generating: "status-pending", clip_ready: "status-pending", combining: "status-pending", completed: "status-approved", failed: "status-rejected" };
  const statusText = { generating: "AI生成中", clip_ready: "合成中", combining: "合成中", completed: "已完成", failed: "失败" };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">视频管理</h1>
      <div className="flex gap-2">
        <select className="input max-w-[120px]" value={status} onChange={(e) => { setStatus(e.target.value); }}>
          <option value="">全部状态</option><option value="generating">生成中</option><option value="completed">已完成</option><option value="failed">失败</option>
        </select>
        <button onClick={load} className="btn-secondary">刷新</button>
        <button onClick={() => setShowUpload(true)} className="btn-primary flex items-center gap-1">
          <Upload className="w-4 h-4" /> 上传视频
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">产品</th>
                <th className="text-left px-4 py-3 font-medium">模式</th>
                <th className="text-left px-4 py-3 font-medium">比例</th>
                <th className="text-left px-4 py-3 font-medium">时长</th>
                <th className="text-left px-4 py-3 font-medium">状态</th>
                <th className="text-left px-4 py-3 font-medium">创建时间</th>
                <th className="text-right px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {videos.map((v) => (
                <tr key={v.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{v.productName}</td>
                  <td className="px-4 py-3 text-gray-500">{v.mode}</td>
                  <td className="px-4 py-3 text-gray-500">{v.ratio}</td>
                  <td className="px-4 py-3 text-gray-500">{v.duration}s</td>
                  <td className="px-4 py-3">
                  {v.status === "generating" ? (
                    <div className="flex items-center gap-2">
                      <span className="status-pending">{statusText[v.status]}</span>
                      <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${v.progress || 0}%` }} />
                      </div>
                      <span className="text-xs text-gray-400">{v.progress || 0}%</span>
                    </div>
                  ) : (
                    <span className={statusClass[v.status]}>{statusText[v.status]}</span>
                  )}
                </td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(v.ctime)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {v.status === "completed" && (
                        <button onClick={() => setPreviewVideo(v)} className="p-1.5 text-gray-400 hover:text-brand-600" title="预览">
                          <Play className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => handleDelete(v.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {videos.length === 0 && <tr><td colSpan={7} className="text-center py-12 text-gray-400">暂无视频</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {/* 视频预览弹窗 */}
      {previewVideo && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setPreviewVideo(null)}>
          <div className="bg-white rounded-xl max-w-3xl w-full shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {/* 头部 */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="font-semibold">{previewVideo.productName}</h3>
              <button onClick={() => setPreviewVideo(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>

            {/* 视频播放区 */}
            <div className="bg-black flex items-center justify-center" style={{ maxHeight: "60vh" }}>
              {previewVideo.url ? (
                <video
                  src={previewVideo.url}
                  poster={previewVideo.thumbnail || undefined}
                  controls
                  autoPlay
                  className="max-h-[60vh]"
                  style={{ aspectRatio: previewVideo.ratio === "9:16" ? "9/16" : previewVideo.ratio === "16:9" ? "16/9" : "1/1", maxWidth: previewVideo.ratio === "9:16" ? "300px" : "100%" }}
                />
              ) : (
                <div className="w-full flex items-center justify-center" style={{ aspectRatio: previewVideo.ratio === "9:16" ? "9/16" : previewVideo.ratio === "16:9" ? "16/9" : "1/1", maxHeight: "60vh", maxWidth: previewVideo.ratio === "9:16" ? "300px" : "100%" }}>
                  <Video className="w-16 h-16 text-white/20" />
                </div>
              )}
            </div>

            {/* 信息区 */}
            <div className="px-5 py-4 space-y-3">
              <div className="grid grid-cols-4 gap-3 text-sm">
                <div><span className="text-gray-400">模式：</span>{previewVideo.mode}</div>
                <div><span className="text-gray-400">比例：</span>{previewVideo.ratio}</div>
                <div><span className="text-gray-400">时长：</span>{previewVideo.duration}秒</div>
                <div><span className="text-gray-400">音色：</span>{previewVideo.voice}</div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                <span className="text-xs text-gray-400">{formatDate(previewVideo.ctime)}</span>
                <div className="flex gap-2">
                  <button onClick={() => handleDownload(previewVideo)} className="btn-secondary text-sm flex items-center gap-1"><Download className="w-3.5 h-3.5" /> 下载</button>
                  <button onClick={() => { setPreviewVideo(null); navigate("/publish/tasks"); }} className="btn-primary text-sm flex items-center gap-1"><Send className="w-3.5 h-3.5" /> 去发布</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 上传视频弹窗 */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !uploading && setShowUpload(false)}>
          <div className="bg-white rounded-xl max-w-lg w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="font-semibold">上传视频</h3>
              <button onClick={() => !uploading && setShowUpload(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              {/* 产品选择 */}
              <div>
                <label className="block text-xs text-gray-500 mb-1">关联产品 *</label>
                <select className="input" value={uploadForm.productId} onChange={(e) => setUploadForm({ ...uploadForm, productId: e.target.value })}>
                  <option value="">请选择产品</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              {/* 视频比例 */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">视频比例</label>
                  <select className="input" value={uploadForm.ratio} onChange={(e) => setUploadForm({ ...uploadForm, ratio: e.target.value })}>
                    <option value="16:9">16:9 横屏</option>
                    <option value="9:16">9:16 竖屏</option>
                    <option value="1:1">1:1 方形</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">时长（秒，可选）</label>
                  <input className="input" type="number" placeholder="如 30" value={uploadForm.duration} onChange={(e) => setUploadForm({ ...uploadForm, duration: e.target.value })} />
                </div>
              </div>

              {/* 文件选择 */}
              <div>
                <label className="block text-xs text-gray-500 mb-1">视频文件 *</label>
                <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center cursor-pointer hover:border-brand-400 transition-colors" onClick={() => document.getElementById("video-file-input").click()}>
                  {uploadFile ? (
                    <div className="space-y-1">
                      <Video className="w-8 h-8 mx-auto text-brand-600" />
                      <p className="text-sm font-medium text-gray-700">{uploadFile.name}</p>
                      <p className="text-xs text-gray-400">{(uploadFile.size / 1024 / 1024).toFixed(1)} MB</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-8 h-8 mx-auto text-gray-300" />
                      <p className="text-sm text-gray-400">点击选择视频文件</p>
                      <p className="text-xs text-gray-300">支持 MP4 / WebM / MOV / AVI，最大 500MB</p>
                    </div>
                  )}
                  <input id="video-file-input" type="file" accept="video/*" className="hidden" onChange={(e) => setUploadFile(e.target.files[0])} />
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowUpload(false)} className="btn-secondary" disabled={uploading}>取消</button>
                <button onClick={handleUpload} className="btn-primary flex items-center gap-1" disabled={uploading || !uploadFile}>
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploading ? "上传中..." : "上传"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
