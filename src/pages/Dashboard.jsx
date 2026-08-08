import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, FileText, Video, Send, TrendingUp, Users, AlertCircle, Loader2 } from "lucide-react";
import { api, formatDate } from "../api";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/analytics/overview").then((d) => {
      if (d.success) setData(d);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  if (!data) return <div className="text-center py-20 text-gray-400">加载失败</div>;

  const { overview, trends, todos } = data;
  const cards = [
    { label: "产品总数", value: overview.totalProducts, icon: Package, color: "bg-blue-50 text-blue-600" },
    { label: "今日发布", value: overview.todayPublishes, icon: Send, color: "bg-green-50 text-green-600" },
    { label: "今日线索", value: overview.todayLeads, icon: Users, color: "bg-orange-50 text-orange-600" },
    { label: "线索总数", value: overview.totalLeads, icon: TrendingUp, color: "bg-purple-50 text-purple-600" },
  ];
  const shortcuts = [
    { label: "生成脚本", path: "/content/scripts/generate", icon: FileText },
    { label: "生成视频", path: "/videos/generate", icon: Video },
    { label: "新建发布", path: "/publish/tasks", icon: Send },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">控制台</h1>

      {/* 数据卡片 */}
      <div className="grid grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{c.value}</div>
                <div className="text-sm text-gray-400 mt-1">{c.label}</div>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${c.color}`}>
                <c.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 7日趋势 */}
        <div className="col-span-2 card p-5">
          <h3 className="font-semibold mb-4">7日趋势</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="views" stroke="#1d61f2" name="播放量" strokeWidth={2} />
              <Line type="monotone" dataKey="publishes" stroke="#22c55e" name="发布数" strokeWidth={2} />
              <Line type="monotone" dataKey="leads" stroke="#f97316" name="线索数" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* 待办 + 快捷入口 */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><AlertCircle className="w-4 h-4 text-yellow-500" />待办事项</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">待审核脚本</span><span className="font-medium text-yellow-600">{todos.pendingScripts}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">未回复评论</span><span className="font-medium text-orange-600">{todos.unrepliedComments}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">异常发布</span><span className="font-medium text-red-500">{todos.failedPublishes}</span></div>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">快捷入口</h3>
            <div className="space-y-2">
              {shortcuts.map((s) => (
                <Link key={s.path} to={s.path} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-medium transition-colors">
                  <s.icon className="w-4 h-4" /> {s.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
