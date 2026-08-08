import { useState, useEffect } from "react";
import { Loader2, Lightbulb, TrendingUp, Target, DollarSign } from "lucide-react";
import { api } from "../api";

export default function AISuggestions() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/analytics/suggestions").then((d) => { if (d.success) setData(d.suggestions); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  if (!data) return null;

  const sections = [
    { title: "内容优化", icon: Lightbulb, color: "text-yellow-500", items: data.contentOptimization },
    { title: "发布优化", icon: TrendingUp, color: "text-blue-500", items: data.publishingOptimization },
    { title: "转化优化", icon: Target, color: "text-green-500", items: data.conversionOptimization },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">AI 优化建议</h1>
      <div className="grid grid-cols-3 gap-4">
        {sections.map((s) => (
          <div key={s.title} className="card p-5">
            <h3 className={`font-semibold mb-3 flex items-center gap-2 ${s.color}`}><s.icon className="w-5 h-5" /> {s.title}</h3>
            <ul className="space-y-2">
              {(s.items || []).map((item, i) => (
                <li key={i} className="text-sm flex gap-2"><span className="text-brand-600">•</span><span>{item}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="card p-5">
        <h3 className="font-semibold mb-2 flex items-center gap-2 text-purple-500"><DollarSign className="w-5 h-5" /> 预算分配建议</h3>
        <p className="text-sm text-gray-700">{data.budgetSuggestion}</p>
      </div>
    </div>
  );
}
