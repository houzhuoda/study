import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ChevronLeft, Plus, Clock, CheckCircle, XCircle, Loader2, CalendarDays, Send, Video, RefreshCw } from "lucide-react";
import { api, formatDate } from "../api";

export default function ScheduleDetail() {
  const location = useLocation();
  const date = location.pathname.split("/").pop();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allTasks, setAllTasks] = useState([]);

  const load = () => {
    setLoading(true);
    const month = date.slice(0, 7);
    api(`/publish/calendar?month=${month}`).then((d) => {
      if (d.success) {
        setAllTasks(d.calendar);
        const dayEvents = d.calendar.filter((e) => e.scheduledTime?.slice(0, 10) === date);
        setEvents(dayEvents);
      }
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, [date]);

  const statusConfig = {
    published: { bg: "bg-green-50 border-green-200", text: "text-green-700", label: "已发布", icon: CheckCircle, dot: "bg-green-500" },
    scheduled: { bg: "bg-blue-50 border-blue-200", text: "text-blue-700", label: "待发布", icon: Clock, dot: "bg-blue-500" },
    publishing: { bg: "bg-yellow-50 border-yellow-200", text: "text-yellow-700", label: "发布中", icon: Loader2, dot: "bg-yellow-500" },
    failed: { bg: "bg-red-50 border-red-200", text: "text-red-700", label: "失败", icon: XCircle, dot: "bg-red-500" },
  };

  const handleRetry = async (id) => {
    await api(`/publish/tasks/${id}/retry`, { method: "POST" });
    load();
  };

  // 格式化日期显示
  const dateObj = new Date(date);
  const weekDays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const dateLabel = `${dateObj.getFullYear()}年${dateObj.getMonth() + 1}月${dateObj.getDate()}日 ${weekDays[dateObj.getDay()]}`;

  // 统计
  const stats = {
    total: events.length,
    published: events.filter((e) => e.status === "published").length,
    scheduled: events.filter((e) => e.status === "scheduled").length,
    failed: events.filter((e) => e.status === "failed").length,
  };

  // 前后日期导航
  const prevDate = () => {
    const d = new Date(date);
    d.setDate(d.getDate() - 1);
    navigate(`/publish/calendar/${d.toISOString().slice(0, 10)}`);
  };
  const nextDate = () => {
    const d = new Date(date);
    d.setDate(d.getDate() + 1);
    navigate(`/publish/calendar/${d.toISOString().slice(0, 10)}`);
  };

  return (
    <div className="space-y-4">
      {/* 顶部导航 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/publish/calendar")} className="btn-secondary flex items-center gap-1 text-sm">
            <ChevronLeft className="w-4 h-4" /> 返回日历
          </button>
          <h1 className="text-2xl font-bold">{dateLabel}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prevDate} className="btn-secondary px-3">前一天</button>
          <button onClick={nextDate} className="btn-secondary px-3">后一天</button>
          <button onClick={() => navigate("/publish/tasks")} className="btn-primary flex items-center gap-1 text-sm">
            <Plus className="w-4 h-4" /> 新建发布
          </button>
        </div>
      </div>

      {/* 统计 */}
      <div className="grid grid-cols-4 gap-3">
        <div className="card px-4 py-3 flex items-center gap-3">
          <CalendarDays className="w-8 h-8 text-brand-500" />
          <div><div className="text-lg font-bold">{stats.total}</div><div className="text-xs text-gray-400">当日排期</div></div>
        </div>
        <div className="card px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center"><CheckCircle className="w-5 h-5 text-green-600" /></div>
          <div><div className="text-lg font-bold text-green-600">{stats.published}</div><div className="text-xs text-gray-400">已发布</div></div>
        </div>
        <div className="card px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center"><Clock className="w-5 h-5 text-blue-600" /></div>
          <div><div className="text-lg font-bold text-blue-600">{stats.scheduled}</div><div className="text-xs text-gray-400">待发布</div></div>
        </div>
        <div className="card px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center"><XCircle className="w-5 h-5 text-red-500" /></div>
          <div><div className="text-lg font-bold text-red-500">{stats.failed}</div><div className="text-xs text-gray-400">失败</div></div>
        </div>
      </div>

      {/* 排期列表 */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : events.length === 0 ? (
        <div className="card p-12 text-center">
          <CalendarDays className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400">当日暂无排期</p>
          <button onClick={() => navigate("/publish/tasks")} className="btn-primary mt-4 inline-flex items-center gap-1 text-sm">
            <Plus className="w-4 h-4" /> 添加发布任务
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((e, idx) => {
            const cfg = statusConfig[e.status] || statusConfig.scheduled;
            return (
              <div key={e.id} className={`card border ${cfg.bg} p-4`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    {/* 时间轴 */}
                    <div className="flex flex-col items-center pt-1">
                      <div className={`w-3 h-3 rounded-full ${cfg.dot}`} />
                      {idx < events.length - 1 && <div className="w-0.5 h-full bg-gray-100 mt-1 min-h-[20px]" />}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{e.videoTitle}</span>
                        <span className={`badge ${cfg.bg} ${cfg.text} flex items-center gap-1`}>
                          <cfg.icon className={`w-3 h-3 ${e.status === "publishing" ? "animate-spin" : ""}`} /> {cfg.label}
                        </span>
                      </div>

                      <div className="text-sm text-gray-500 flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {e.scheduledTime ? formatDate(e.scheduledTime) : formatDate(e.ctime)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Send className="w-3.5 h-3.5" />
                          {e.type === "immediate" ? "立即发布" : "定时发布"}
                        </span>
                      </div>

                      {/* 发布平台 */}
                      {e.results?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {e.results.map((r, i) => (
                            <span key={i} className={`text-xs px-2 py-1 rounded-lg flex items-center gap-1 ${r.status === "success" ? "bg-green-100 text-green-600" : r.status === "fail" ? "bg-red-100 text-red-500" : "bg-gray-100 text-gray-500"}`}>
                              {r.platform}
                              {r.status === "success" && <CheckCircle className="w-3 h-3" />}
                              {r.status === "fail" && <XCircle className="w-3 h-3" />}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* 文案 */}
                      {e.copywriting && (
                        <div className="mt-2 text-sm text-gray-600 bg-white/60 rounded-lg p-2">
                          {e.copywriting}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 操作 */}
                  <div className="flex items-center gap-1">
                    {e.status === "failed" && (
                      <button onClick={() => handleRetry(e.id)} className="p-2 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-white" title="重试">
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => navigate("/videos")} className="p-2 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-white" title="查看视频">
                      <Video className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
