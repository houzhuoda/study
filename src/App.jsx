import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Link } from "react-router-dom";
import {
  LayoutDashboard, Package, FileText, Video, Send, MessageSquare,
  ExternalLink, BarChart3, Settings, LogOut, Bot, Menu, X, Film,
} from "lucide-react";
import { api, getToken, setToken, setUserInfo, clearToken, getUserInfo } from "./api";

import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Products from "./pages/Products.jsx";
import SellingPoints from "./pages/SellingPoints.jsx";
import Scripts from "./pages/Scripts.jsx";
import ScriptGenerate from "./pages/ScriptGenerate.jsx";
import Videos from "./pages/Videos.jsx";
import VideoGenerate from "./pages/VideoGenerate.jsx";
import Accounts from "./pages/Accounts.jsx";
import PublishTasks from "./pages/PublishTasks.jsx";
import Calendar from "./pages/Calendar.jsx";
import ScheduleDetail from "./pages/ScheduleDetail.jsx";
import PublishRecords from "./pages/PublishRecords.jsx";
import Comments from "./pages/Comments.jsx";
import Messages from "./pages/Messages.jsx";
import Leads from "./pages/Leads.jsx";
import TrafficConfig from "./pages/TrafficConfig.jsx";
import TrafficStats from "./pages/TrafficStats.jsx";
import DataOverview from "./pages/DataOverview.jsx";
import ContentAnalysis from "./pages/ContentAnalysis.jsx";
import LeadsAnalysis from "./pages/LeadsAnalysis.jsx";
import ConversionAnalysis from "./pages/ConversionAnalysis.jsx";
import AISuggestions from "./pages/AISuggestions.jsx";
import Users from "./pages/Users.jsx";
import Glossary from "./pages/Glossary.jsx";
import Logs from "./pages/Logs.jsx";
import Materials from "./pages/Materials.jsx";

const navGroups = [
  {
    title: "",
    items: [{ path: "/", icon: LayoutDashboard, label: "控制台" }],
  },
  {
    title: "产品",
    items: [{ path: "/products", icon: Package, label: "产品库" }],
  },
  {
    title: "AI 内容中心",
    items: [
      { path: "/content/selling-points", icon: Sparkles, label: "卖点挖掘" },
      { path: "/content/scripts/generate", icon: FileText, label: "脚本生成" },
      { path: "/content/scripts", icon: FileText, label: "脚本管理" },
    ],
  },
  {
    title: "AI 视频生成",
    items: [
      { path: "/videos/generate", icon: Video, label: "视频生成" },
      { path: "/videos", icon: Video, label: "视频管理" },
      { path: "/system/materials", icon: Film, label: "素材库" },
    ],
  },
  {
    title: "社媒发布",
    items: [
      { path: "/publish/accounts", icon: Send, label: "账号管理" },
      { path: "/publish/tasks", icon: Send, label: "发布任务" },
      { path: "/publish/calendar", icon: Calendar, label: "排期日历" },
      { path: "/publish/records", icon: Send, label: "发布记录" },
    ],
  },
  {
    title: "互动与线索",
    items: [
      { path: "/interaction/comments", icon: MessageSquare, label: "评论管理" },
      { path: "/interaction/messages", icon: MessageSquare, label: "私信管理" },
      { path: "/interaction/leads", icon: MessageSquare, label: "线索列表" },
    ],
  },
  {
    title: "引流与订阅",
    items: [
      { path: "/traffic/config", icon: ExternalLink, label: "引流配置" },
      { path: "/traffic/stats", icon: ExternalLink, label: "转化数据" },
    ],
  },
  {
    title: "数据中心",
    items: [
      { path: "/analytics/overview", icon: BarChart3, label: "数据概览" },
      { path: "/analytics/content", icon: BarChart3, label: "内容分析" },
      { path: "/analytics/leads", icon: BarChart3, label: "线索分析" },
      { path: "/analytics/conversion", icon: BarChart3, label: "转化分析" },
      { path: "/analytics/suggestions", icon: BarChart3, label: "AI 优化建议" },
    ],
  },
  {
    title: "系统管理",
    items: [
      { path: "/system/users", icon: Settings, label: "权限管理" },
      { path: "/system/glossary", icon: Settings, label: "话术库/违禁词" },
      { path: "/system/materials", icon: Settings, label: "素材库" },
      { path: "/system/logs", icon: Settings, label: "操作日志" },
    ],
  },
];

import { Sparkles } from "lucide-react";

function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUserInfo();

  const handleLogout = () => {
    clearToken();
    navigate("/login");
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? "w-60" : "w-0"} transition-all duration-200 bg-white border-r border-gray-100 overflow-y-auto flex-shrink-0`}>
        <div className="h-16 flex items-center gap-2 px-4 border-b border-gray-50">
          <Bot className="w-7 h-7 text-brand-600 flex-shrink-0" />
          {sidebarOpen && <span className="font-bold whitespace-nowrap">AI 社媒营销</span>}
        </div>
        <nav className="py-2">
          {navGroups.map((group, gi) => (
            <div key={gi} className="mb-2">
              {group.title && sidebarOpen && (
                <div className="px-4 py-1.5 text-xs font-medium text-gray-400 uppercase tracking-wide">{group.title}</div>
              )}
              {group.items.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                      active ? "bg-brand-50 text-brand-700 font-medium border-r-2 border-brand-600" : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    {sidebarOpen && <span className="whitespace-nowrap">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-4 flex-shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-400 hover:text-gray-600">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">{user?.name || user?.username || "用户"}</span>
            <span className="text-xs text-gray-400">{user?.role || ""}</span>
            <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-red-500 flex items-center gap-1">
              <LogOut className="w-4 h-4" /> 退出
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const token = getToken();
  if (!token) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/products" element={<ProtectedRoute><Products /></ProtectedRoute>} />
        <Route path="/content/selling-points" element={<ProtectedRoute><SellingPoints /></ProtectedRoute>} />
        <Route path="/content/scripts/generate" element={<ProtectedRoute><ScriptGenerate /></ProtectedRoute>} />
        <Route path="/content/scripts" element={<ProtectedRoute><Scripts /></ProtectedRoute>} />
        <Route path="/videos/generate" element={<ProtectedRoute><VideoGenerate /></ProtectedRoute>} />
        <Route path="/videos" element={<ProtectedRoute><Videos /></ProtectedRoute>} />
        <Route path="/publish/accounts" element={<ProtectedRoute><Accounts /></ProtectedRoute>} />
        <Route path="/publish/tasks" element={<ProtectedRoute><PublishTasks /></ProtectedRoute>} />
        <Route path="/publish/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
        <Route path="/publish/calendar/:date" element={<ProtectedRoute><ScheduleDetail /></ProtectedRoute>} />
        <Route path="/publish/records" element={<ProtectedRoute><PublishRecords /></ProtectedRoute>} />
        <Route path="/interaction/comments" element={<ProtectedRoute><Comments /></ProtectedRoute>} />
        <Route path="/interaction/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
        <Route path="/interaction/leads" element={<ProtectedRoute><Leads /></ProtectedRoute>} />
        <Route path="/traffic/config" element={<ProtectedRoute><TrafficConfig /></ProtectedRoute>} />
        <Route path="/traffic/stats" element={<ProtectedRoute><TrafficStats /></ProtectedRoute>} />
        <Route path="/analytics/overview" element={<ProtectedRoute><DataOverview /></ProtectedRoute>} />
        <Route path="/analytics/content" element={<ProtectedRoute><ContentAnalysis /></ProtectedRoute>} />
        <Route path="/analytics/leads" element={<ProtectedRoute><LeadsAnalysis /></ProtectedRoute>} />
        <Route path="/analytics/conversion" element={<ProtectedRoute><ConversionAnalysis /></ProtectedRoute>} />
        <Route path="/analytics/suggestions" element={<ProtectedRoute><AISuggestions /></ProtectedRoute>} />
        <Route path="/system/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
        <Route path="/system/glossary" element={<ProtectedRoute><Glossary /></ProtectedRoute>} />
        <Route path="/system/materials" element={<ProtectedRoute><Materials /></ProtectedRoute>} />
        <Route path="/system/logs" element={<ProtectedRoute><Logs /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
