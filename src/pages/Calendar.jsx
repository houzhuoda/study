import { useState, useEffect } from "react";
import { Loader2, ChevronLeft, ChevronRight, CalendarDays, Plus, Clock, CheckCircle, XCircle } from "lucide-react";
import { api } from "../api";
import { useNavigate } from "react-router-dom";

export default function Calendar() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7));
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    api(`/publish/calendar?month=${currentMonth}`).then((d) => {
      if (d.success) setEvents(d.calendar);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, [currentMonth]);

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const days = new Date(currentMonth + "-01");
  const year = days.getFullYear();
  const month = days.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekDays = ["日", "一", "二", "三", "四", "五", "六"];
  const monthNames = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];

  const eventsByDate = {};
  events.forEach((e) => {
    const date = e.scheduledTime?.slice(0, 10);
    if (date) { eventsByDate[date] = (eventsByDate[date] || []).concat(e); }
  });

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1).toISOString().slice(0, 7));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1).toISOString().slice(0, 7));
  const goToday = () => setCurrentMonth(today.toISOString().slice(0, 7));

  const statusConfig = {
    published: { color: "bg-green-500", bg: "bg-green-50 border-green-200", text: "text-green-700", label: "已发布", icon: CheckCircle },
    scheduled: { color: "bg-blue-500", bg: "bg-blue-50 border-blue-200", text: "text-blue-700", label: "待发布", icon: Clock },
    failed: { color: "bg-red-500", bg: "bg-red-50 border-red-200", text: "text-red-700", label: "失败", icon: XCircle },
  };

  const handleDayClick = (date) => {
    navigate(`/publish/calendar/${date}`);
  };

  const monthStats = {
    total: events.length,
    published: events.filter((e) => e.status === "published").length,
    scheduled: events.filter((e) => e.status === "scheduled").length,
    failed: events.filter((e) => e.status === "failed").length,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">排期日历</h1>
        <button onClick={() => navigate("/publish/tasks")} className="btn-primary flex items-center gap-1 text-sm">
          <Plus className="w-4 h-4" /> 新建发布
        </button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-4 gap-3">
        <div className="card px-4 py-3 flex items-center gap-3">
          <CalendarDays className="w-8 h-8 text-brand-500" />
          <div><div className="text-lg font-bold">{monthStats.total}</div><div className="text-xs text-gray-400">本月总排期</div></div>
        </div>
        <div className="card px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center"><CheckCircle className="w-5 h-5 text-green-600" /></div>
          <div><div className="text-lg font-bold text-green-600">{monthStats.published}</div><div className="text-xs text-gray-400">已发布</div></div>
        </div>
        <div className="card px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center"><Clock className="w-5 h-5 text-blue-600" /></div>
          <div><div className="text-lg font-bold text-blue-600">{monthStats.scheduled}</div><div className="text-xs text-gray-400">待发布</div></div>
        </div>
        <div className="card px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center"><XCircle className="w-5 h-5 text-red-500" /></div>
          <div><div className="text-lg font-bold text-red-500">{monthStats.failed}</div><div className="text-xs text-gray-400">发布失败</div></div>
        </div>
      </div>

      {/* 日历主体 */}
      <div className="card overflow-hidden">
        {/* 工具栏 */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-50">
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"><ChevronLeft className="w-5 h-5" /></button>
            <span className="text-lg font-semibold min-w-[120px] text-center">{year}年 {monthNames[month]}</span>
            <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"><ChevronRight className="w-5 h-5" /></button>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={goToday} className="btn-secondary text-sm px-3 py-1">今天</button>
            <div className="flex items-center gap-3 text-xs text-gray-400 ml-2">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>已发布</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>待发布</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>失败</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
        ) : (
          <>
            {/* 星期表头 */}
            <div className="grid grid-cols-7 border-b border-gray-50">
              {weekDays.map((d, i) => (
                <div key={d} className={`text-center text-xs font-medium py-2.5 ${i === 0 || i === 6 ? "text-red-400" : "text-gray-400"}`}>{d}</div>
              ))}
            </div>

            {/* 日期网格 */}
            <div className="grid grid-cols-7">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`e${i}`} className="min-h-[110px] border-b border-r border-gray-50 bg-gray-50/30" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const date = `${currentMonth}-${String(i + 1).padStart(2, "0")}`;
                const dayEvents = eventsByDate[date] || [];
                const isToday = date === todayStr;
                const isWeekend = (firstDay + i) % 7 === 0 || (firstDay + i) % 7 === 6;
                return (
                  <div
                    key={date}
                    onClick={() => handleDayClick(date)}
                    className={`min-h-[110px] border-b border-r border-gray-50 p-2 transition-colors cursor-pointer ${isToday ? "bg-brand-50/50" : "hover:bg-gray-50"}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm font-medium ${isToday ? "w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center" : isWeekend ? "text-red-400" : "text-gray-600"}`}>
                        {i + 1}
                      </span>
                      {dayEvents.length > 0 && <span className="text-xs text-gray-300">{dayEvents.length}</span>}
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((e) => {
                        const cfg = statusConfig[e.status] || statusConfig.scheduled;
                        return (
                          <div key={e.id} className={`text-xs px-1.5 py-1 rounded border ${cfg.bg} ${cfg.text} truncate flex items-center gap-1`}>
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.color}`} />
                            <span className="truncate">{e.videoTitle}</span>
                          </div>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-gray-400 px-1.5">+{dayEvents.length - 3} 更多</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
