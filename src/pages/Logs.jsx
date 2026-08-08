import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { api, formatDate } from "../api";

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/system/logs").then((d) => { if (d.success) setLogs(d.logs); setLoading(false); });
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">操作日志</h1>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500"><tr><th className="text-left px-4 py-3 font-medium">操作</th><th className="text-left px-4 py-3 font-medium">用户</th><th className="text-left px-4 py-3 font-medium">IP</th><th className="text-left px-4 py-3 font-medium">时间</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {logs.map((l) => (<tr key={l.id} className="hover:bg-gray-50"><td className="px-4 py-3 font-mono text-xs">{l.action}</td><td className="px-4 py-3 text-gray-500">{l.user}</td><td className="px-4 py-3 text-gray-400">{l.ip}</td><td className="px-4 py-3 text-gray-400">{formatDate(l.ctime)}</td></tr>))}
              {logs.length === 0 && <tr><td colSpan={4} className="text-center py-12 text-gray-400">暂无日志</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
