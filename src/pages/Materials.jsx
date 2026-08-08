import { useState, useEffect, useRef } from "react";
import { Plus, Trash2, Loader2, Upload, CheckCircle, Image as ImageIcon, Video as VideoIcon, Music, FileText, X } from "lucide-react";
import { api, formatDate, getToken } from "../api";

export default function Materials() {
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadDone, setUploadDone] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    api("/products").then((d) => {
      if (d.success) {
        setProducts(d.products);
        if (d.products.length > 0) setProductId(d.products[0].id);
      }
    });
  }, []);

  const load = () => {
    if (!productId) { setItems([]); setLoading(false); return; }
    setLoading(true);
    const params = new URLSearchParams();
    params.set("productId", productId);
    if (filterType) params.set("type", filterType);
    api(`/system/materials?${params}`).then((d) => {
      if (d.success) setItems(d.materials);
      setLoading(false);
    });
  };

  useEffect(() => { if (productId) load(); }, [productId, filterType]);

  const handleUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (!productId) { alert("请先选择产品"); return; }

    const formData = new FormData();
    formData.append("productId", productId);
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadDone(false);

    try {
      const res = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/system/materials/upload");
        xhr.setRequestHeader("Authorization", `Bearer ${getToken()}`);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
        };
        xhr.onload = () => resolve(JSON.parse(xhr.responseText));
        xhr.onerror = () => reject(new Error("网络错误"));
        xhr.send(formData);
      });

      if (res.success) {
        setUploadDone(true);
        setUploadProgress(100);
        load();
        setTimeout(() => { setUploadDone(false); setUploadProgress(0); }, 2000);
      } else {
        alert(res.message || "上传失败");
      }
    } catch (err) {
      alert("上传失败: " + err.message);
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDelete = async (id) => {
    if (!confirm("确认删除？")) return;
    await api(`/system/materials/${id}`, { method: "DELETE" });
    load();
  };

  const typeText = { logo: "Logo", image: "图片", video: "视频", music: "音频", subtitle: "字幕" };
  const typeIcon = (type) => {
    if (type === "video") return <VideoIcon className="w-4 h-4 text-purple-500" />;
    if (type === "music") return <Music className="w-4 h-4 text-green-500" />;
    if (type === "image" || type === "logo") return <ImageIcon className="w-4 h-4 text-blue-500" />;
    return <FileText className="w-4 h-4 text-gray-400" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">素材库</h1>
        <button onClick={() => fileInputRef.current?.click()} disabled={uploading || !productId} className="btn-primary flex items-center gap-1 disabled:opacity-50">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} 上传素材
        </button>
        <input ref={fileInputRef} type="file" multiple onChange={handleUpload} className="hidden" accept="image/*,video/*,audio/*,.png,.jpg,.jpeg,.gif,.webp,.svg,.mp4,.webm,.mov,.mp3,.wav,.ogg,.aac" />
      </div>

      {/* 产品选择 */}
      <div className="card p-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-gray-600 whitespace-nowrap">选择产品</label>
          <select className="input flex-1" value={productId} onChange={(e) => { setProductId(e.target.value); setSelectedMaterials([]); }}>
            <option value="">请选择产品</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      {/* 上传进度 */}
      {uploading && uploadProgress > 0 && (
        <div className="bg-blue-50 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-blue-600 font-medium flex items-center gap-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> 上传中... {uploadProgress}%
            </span>
          </div>
          <div className="w-full bg-blue-100 rounded-full h-2 overflow-hidden">
            <div className="bg-blue-500 h-full rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
          </div>
        </div>
      )}
      {uploadDone && (
        <div className="bg-green-50 rounded-lg p-3 flex items-center gap-2 text-green-600 text-sm">
          <CheckCircle className="w-4 h-4" /> 上传成功！
        </div>
      )}

      {/* 类型筛选 */}
      <div className="flex gap-2">
        <button onClick={() => setFilterType("")} className={`px-3 py-1 text-xs rounded-full ${!filterType ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-500"}`}>全部</button>
        {Object.entries(typeText).map(([key, label]) => (
          <button key={key} onClick={() => setFilterType(key)} className={`px-3 py-1 text-xs rounded-full ${filterType === key ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-500"}`}>{label}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : !productId ? (
        <div className="card p-12 text-center text-gray-400">
          <Upload className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p>请先选择产品</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <Upload className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p>该产品暂无素材，点击右上角上传</p>
          <p className="text-xs mt-1">支持图片、视频、音频文件</p>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-3">
          {items.map((m) => (
            <div key={m.id} className="card p-3 space-y-2 group relative">
              {/* 预览 */}
              <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                {m.type === "image" || m.type === "logo" ? (
                  <img src={m.url} alt={m.name} className="w-full h-full object-cover" />
                ) : m.type === "video" ? (
                  <video src={m.url} className="w-full h-full object-cover" muted />
                ) : m.type === "music" ? (
                  <div className="flex flex-col items-center text-gray-400">
                    <Music className="w-8 h-8" />
                    <span className="text-xs mt-1">音频文件</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-gray-400">
                    {typeIcon(m.type)}
                    <span className="text-xs mt-1">{typeText[m.type] || m.type}</span>
                  </div>
                )}
              </div>
              {/* 信息 */}
              <div className="flex items-center gap-2">
                {typeIcon(m.type)}
                <span className="text-sm font-medium truncate flex-1">{m.name}</span>
              </div>
              <div className="text-xs text-gray-400">{m.fileSize ? `${(m.fileSize / 1024).toFixed(1)}KB` : ""} · {formatDate(m.ctime)}</div>
              {/* 删除 */}
              <button onClick={() => handleDelete(m.id)} className="absolute top-2 right-2 p-1 bg-white/80 rounded opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-500">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
