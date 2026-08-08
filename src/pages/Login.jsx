import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bot, LogIn, Loader2 } from "lucide-react";
import { api, setToken, setUserInfo } from "../api";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const data = await api("/auth/login", { method: "POST", body: { username, password } });
    if (data.success) {
      setToken(data.token);
      setUserInfo(data.user);
      navigate("/");
    } else {
      setError(data.message || "登录失败");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-brand-600 rounded-xl flex items-center justify-center mx-auto mb-3">
            <Bot className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-xl font-bold">AI 社媒营销系统</h1>
          <p className="text-gray-400 text-xs mt-1">企业内部营销自动化中台</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="input" placeholder="用户名" autoFocus />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="密码" />
          {error && <p className="text-red-500 text-xs">{error}</p>}
          <button type="submit" disabled={loading} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />} 登录
          </button>
        </form>
        <p className="text-center text-xs text-gray-300 mt-4">默认账号 admin / admin123</p>
      </div>
    </div>
  );
}
