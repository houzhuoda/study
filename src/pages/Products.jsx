import { useState, useEffect, useRef } from "react";
import { Plus, Search, Trash2, Edit3, Loader2, X, BookOpen, Upload, FileText, Image as ImageIcon, Video as VideoIcon, Sparkles, CheckCircle, AlertTriangle } from "lucide-react";
import { api, formatDate, getToken } from "../api";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: "", info: "", advantage: "", crowd: "", price: "", category: "" });

  // 知识库状态
  const [kbProduct, setKbProduct] = useState(null);
  const [kbItems, setKbItems] = useState([]);
  const [kbLoading, setKbLoading] = useState(false);
  const [kbTab, setKbTab] = useState("files");
  const [kbText, setKbText] = useState({ title: "", content: "" });
  const [kbAnalyzing, setKbAnalyzing] = useState(false);
  const [kbSummary, setKbSummary] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFiles, setUploadingFiles] = useState([]);
  const [uploadDone, setUploadDone] = useState(false);
  const fileInputRef = useRef(null);

  const load = () => {
    setLoading(true);
    api(`/products?keyword=${keyword}`).then((d) => {
      if (d.success) setProducts(d.products);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editId) {
      await api(`/products/${editId}`, { method: "PUT", body: form });
    } else {
      await api("/products", { method: "POST", body: form });
    }
    setShowForm(false); setEditId(null);
    setForm({ name: "", info: "", advantage: "", crowd: "", price: "", category: "" });
    load();
  };

  const handleEdit = (p) => {
    setForm({ name: p.name, info: p.info, advantage: p.advantage, crowd: p.crowd, price: p.price, category: p.category });
    setEditId(p.id); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("确认删除？")) return;
    await api(`/products/${id}`, { method: "DELETE" });
    load();
  };

  // ===== 知识库操作 =====
  const openKnowledge = (product) => {
    setKbProduct(product);
    setKbSummary(product.knowledgeSummary || null);
    loadKnowledge(product.id);
  };

  const loadKnowledge = (productId) => {
    setKbLoading(true);
    api(`/knowledge/${productId}`).then((d) => {
      if (d.success) setKbItems(d.items);
      setKbLoading(false);
    });
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    const fileNames = [];
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
      fileNames.push(files[i].name);
    }

    setUploadingFiles(fileNames);
    setUploadProgress(0);
    setUploadDone(false);
    setKbLoading(true);

    try {
      const res = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `/api/knowledge/${kbProduct.id}/upload`);
        xhr.setRequestHeader("Authorization", `Bearer ${getToken()}`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
          }
        };
        xhr.onload = () => resolve(JSON.parse(xhr.responseText));
        xhr.onerror = () => reject(new Error("网络错误"));
        xhr.send(formData);
      });

      if (res.success) {
        setUploadDone(true);
        setUploadProgress(100);
        loadKnowledge(kbProduct.id);
        setTimeout(() => { setUploadDone(false); setUploadProgress(0); }, 2000);
      } else {
        alert(res.message || "上传失败");
      }
    } catch (err) {
      alert("上传失败: " + err.message);
    }
    setUploadingFiles([]);
    setKbLoading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAddText = async () => {
    if (!kbText.title || !kbText.content) return;
    setKbLoading(true);
    const data = await api(`/knowledge/${kbProduct.id}/text`, {
      method: "POST",
      body: kbText,
    });
    if (data.success) {
      setKbText({ title: "", content: "" });
      loadKnowledge(kbProduct.id);
    }
    setKbLoading(false);
  };

  const handleDeleteKb = async (id) => {
    if (!confirm("确认删除此知识条目？")) return;
    await api(`/knowledge/${kbProduct.id}/${id}`, { method: "DELETE" });
    loadKnowledge(kbProduct.id);
  };

  const handleAnalyze = async () => {
    setKbAnalyzing(true);
    const data = await api(`/knowledge/${kbProduct.id}/analyze`, { method: "POST" });
    if (data.success) {
      setKbSummary(data.summary);
    } else {
      alert(data.message || "分析失败");
    }
    setKbAnalyzing(false);
  };

  const fileTypeIcon = (type) => {
    const icons = {
      image: <ImageIcon className="w-4 h-4 text-blue-500" />,
      video: <VideoIcon className="w-4 h-4 text-purple-500" />,
      audio: <VideoIcon className="w-4 h-4 text-green-500" />,
      pdf: <FileText className="w-4 h-4 text-red-500" />,
      document: <FileText className="w-4 h-4 text-blue-600" />,
      spreadsheet: <FileText className="w-4 h-4 text-green-600" />,
      presentation: <FileText className="w-4 h-4 text-orange-500" />,
      text: <FileText className="w-4 h-4 text-gray-500" />,
    };
    return icons[type] || icons.text;
  };

  const fileTypeLabel = (type) => {
    const labels = { image: "图片", video: "视频", audio: "音频", pdf: "PDF", document: "文档", spreadsheet: "表格", presentation: "PPT", text: "文本" };
    return labels[type] || "文件";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">产品库</h1>
        <button onClick={() => { setForm({ name: "", info: "", advantage: "", crowd: "", price: "", category: "" }); setEditId(null); setShowForm(true); }} className="btn-primary flex items-center gap-1">
          <Plus className="w-4 h-4" /> 添加产品
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input className="input pl-9" placeholder="搜索产品名称" value={keyword} onChange={(e) => setKeyword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} />
        </div>
        <button onClick={load} className="btn-secondary">搜索</button>
      </div>

      {showForm && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">{editId ? "编辑产品" : "添加产品"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-gray-400" /></button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="产品名称 *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input className="input" placeholder="分类" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <textarea className="input col-span-2" rows={2} placeholder="产品介绍 *" value={form.info} onChange={(e) => setForm({ ...form, info: e.target.value })} required />
            <textarea className="input col-span-2" rows={2} placeholder="核心优势/卖点" value={form.advantage} onChange={(e) => setForm({ ...form, advantage: e.target.value })} />
            <input className="input" placeholder="适用人群" value={form.crowd} onChange={(e) => setForm({ ...form, crowd: e.target.value })} />
            <input className="input" placeholder="价格" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="btn-primary">{editId ? "保存" : "添加"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">取消</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">产品名称</th>
                <th className="text-left px-4 py-3 font-medium">分类</th>
                <th className="text-left px-4 py-3 font-medium">适用人群</th>
                <th className="text-left px-4 py-3 font-medium">价格</th>
                <th className="text-left px-4 py-3 font-medium">知识库</th>
                <th className="text-left px-4 py-3 font-medium">创建时间</th>
                <th className="text-right px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-gray-500">{p.category || "-"}</td>
                  <td className="px-4 py-3 text-gray-500">{p.crowd || "-"}</td>
                  <td className="px-4 py-3 text-gray-500">{p.price || "-"}</td>
                  <td className="px-4 py-3">
                    {p.knowledgeSummary ? (
                      <span className="text-green-600 text-xs flex items-center gap-1"><CheckCircle className="w-3 h-3" /> 已分析</span>
                    ) : (
                      <span className="text-gray-400 text-xs">未配置</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(p.ctime)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openKnowledge(p)} className="p-1.5 text-gray-400 hover:text-brand-600" title="知识库"><BookOpen className="w-4 h-4" /></button>
                      <button onClick={() => handleEdit(p)} className="p-1.5 text-gray-400 hover:text-brand-600"><Edit3 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">暂无产品，点击右上角添加</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 知识库管理弹窗 */}
      {kbProduct && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center overflow-y-auto p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full my-8 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <h3 className="font-semibold flex items-center gap-2"><BookOpen className="w-5 h-5 text-brand-600" /> {kbProduct.name} - 知识库</h3>
                <p className="text-xs text-gray-400 mt-0.5">上传产品资料，帮助 AI 更好地了解产品、挖掘卖点、生成脚本和视频</p>
              </div>
              <button onClick={() => setKbProduct(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>

            <div className="px-5 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* AI 分析摘要 */}
              {kbSummary && (
                <div className="bg-brand-50 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-brand-700 flex items-center gap-1"><Sparkles className="w-4 h-4" /> AI 产品分析摘要</h4>
                    <button onClick={handleAnalyze} disabled={kbAnalyzing} className="text-xs text-brand-600 hover:underline">
                      {kbAnalyzing ? "分析中..." : "重新分析"}
                    </button>
                  </div>
                  <p className="text-sm text-gray-700">{kbSummary.productSummary}</p>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {kbSummary.coreFeatures?.length > 0 && (
                      <div><span className="text-gray-400">核心功能：</span>{kbSummary.coreFeatures.join("、")}</div>
                    )}
                    {kbSummary.sellingPoints?.length > 0 && (
                      <div><span className="text-gray-400">销售卖点：</span>{kbSummary.sellingPoints.join("、")}</div>
                    )}
                    {kbSummary.targetAudience?.length > 0 && (
                      <div><span className="text-gray-400">目标人群：</span>{kbSummary.targetAudience.join("、")}</div>
                    )}
                    {kbSummary.usageScenarios?.length > 0 && (
                      <div><span className="text-gray-400">使用场景：</span>{kbSummary.usageScenarios.join("、")}</div>
                    )}
                    {kbSummary.painPoints?.length > 0 && (
                      <div><span className="text-gray-400">用户痛点：</span>{kbSummary.painPoints.join("、")}</div>
                    )}
                    {kbSummary.recommendedTone && (
                      <div><span className="text-gray-400">推荐语气：</span>{kbSummary.recommendedTone}</div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 切换 */}
              <div className="flex gap-2 border-b border-gray-100">
                <button onClick={() => setKbTab("files")} className={`px-3 py-2 text-sm font-medium border-b-2 ${kbTab === "files" ? "border-brand-600 text-brand-600" : "border-transparent text-gray-400"}`}>
                  文件资料 ({kbItems.filter(i => i.type !== "text").length})
                </button>
                <button onClick={() => setKbTab("text")} className={`px-3 py-2 text-sm font-medium border-b-2 ${kbTab === "text" ? "border-brand-600 text-brand-600" : "border-transparent text-gray-400"}`}>
                  文本笔记 ({kbItems.filter(i => i.type === "text").length})
                </button>
              </div>

              {/* 文件上传 Tab */}
              {kbTab === "files" && (
                <div className="space-y-3">
                  {/* 上传区域 - 始终显示 */}
                  <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${uploadDone ? "border-green-400 bg-green-50" : "border-gray-200 hover:border-brand-400"}`}>
                    <input ref={fileInputRef} type="file" multiple onChange={handleFileUpload} className="hidden" accept=".txt,.md,.json,.csv,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov,.mp3,.wav" />
                    {uploadDone ? (
                      <>
                        <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                        <p className="text-sm text-green-600 font-medium">上传成功！</p>
                      </>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-500 mb-1">点击上传文件</p>
                        <p className="text-xs text-gray-400">支持 PDF、Word、Excel、PPT、图片、视频、音频、TXT/MD/CSV/JSON</p>
                        <button onClick={() => fileInputRef.current?.click()} disabled={kbLoading} className="btn-secondary mt-3 text-sm disabled:opacity-50">选择文件</button>
                      </>
                    )}
                  </div>

                  {/* 上传进度条 */}
                  {kbLoading && uploadProgress > 0 && (
                    <div className="bg-blue-50 rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-blue-600 font-medium flex items-center gap-1">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          上传中... {uploadProgress}%
                        </span>
                        <span className="text-gray-400">{uploadingFiles.length} 个文件</span>
                      </div>
                      <div className="w-full bg-blue-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-blue-500 h-full rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                      </div>
                      {uploadingFiles.length > 0 && (
                        <div className="text-xs text-gray-500 truncate">{uploadingFiles.join(", ")}</div>
                      )}
                    </div>
                  )}

                  {/* 文件列表 - 始终显示 */}
                  <div className="space-y-2">
                    {kbItems.filter(i => i.type !== "text").map((item) => (
                      <div key={item.id} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
                        {fileTypeIcon(item.type)}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{item.title}</div>
                          <div className="text-xs text-gray-400">{fileTypeLabel(item.type)} · {item.fileSize ? `${(item.fileSize / 1024).toFixed(1)}KB` : ""} · {formatDate(item.ctime)}</div>
                        </div>
                        {item.fileUrl && (item.type === "image" || item.type === "video") && (
                          <a href={item.fileUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-600 hover:underline">预览</a>
                        )}
                        <button onClick={() => handleDeleteKb(item.id)} className="p-1 text-gray-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                    {kbItems.filter(i => i.type !== "text").length === 0 && !kbLoading && (
                      <div className="text-center py-8 text-gray-400 text-sm">暂无文件资料</div>
                    )}
                  </div>
                </div>
              )}

              {/* 文本笔记 Tab */}
              {kbTab === "text" && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <input className="input" placeholder="标题（如：产品定位说明）" value={kbText.title} onChange={(e) => setKbText({ ...kbText, title: e.target.value })} />
                    <textarea className="input" rows={4} placeholder="输入产品知识内容（如功能描述、卖点说明、用户反馈等）" value={kbText.content} onChange={(e) => setKbText({ ...kbText, content: e.target.value })} />
                    <button onClick={handleAddText} disabled={kbLoading || !kbText.title || !kbText.content} className="btn-primary text-sm flex items-center gap-1">
                      {kbLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} 添加文本
                    </button>
                  </div>

                  <div className="space-y-2">
                    {kbItems.filter(i => i.type === "text").map((item) => (
                      <div key={item.id} className="bg-gray-50 rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-medium flex items-center gap-2"><FileText className="w-4 h-4 text-gray-400" /> {item.title}</div>
                          <button onClick={() => handleDeleteKb(item.id)} className="p-1 text-gray-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 whitespace-pre-wrap">{item.textContent}</p>
                        <div className="text-xs text-gray-400 mt-1">{formatDate(item.ctime)}</div>
                      </div>
                    ))}
                    {kbItems.filter(i => i.type === "text").length === 0 && (
                      <div className="text-center py-8 text-gray-400 text-sm">暂无文本笔记</div>
                    )}
                  </div>
                </div>
              )}

              {/* AI 分析按钮 */}
              {!kbSummary && kbItems.length > 0 && (
                <div className="flex justify-center pt-2">
                  <button onClick={handleAnalyze} disabled={kbAnalyzing} className="btn-primary flex items-center gap-1">
                    {kbAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} AI 分析知识库
                  </button>
                </div>
              )}
              {kbItems.length === 0 && !kbSummary && (
                <div className="text-center py-8 text-gray-400 text-sm">
                  <AlertTriangle className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                  请先添加文件或文本资料，AI 将根据知识库内容生成产品分析摘要
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
