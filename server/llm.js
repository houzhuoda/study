import dotenv from "dotenv";
dotenv.config();

async function callOpenAI(prompt, options = {}) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("未配置 OPENAI_API_KEY");

  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const model = options.model || process.env.OPENAI_MODEL || "gpt-4o";
  const temperature = options.temperature ?? 0.8;
  const maxTokens = options.maxTokens || 2000;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI API 错误: ${response.status} ${err}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

async function callGemini(prompt, options = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("未配置 GEMINI_API_KEY");

  const model = options.model || process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options.temperature ?? 0.8,
        maxOutputTokens: options.maxTokens || 2000,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API 错误: ${response.status} ${err}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

export async function callLLM(prompt, options = {}) {
  if (process.env.OPENAI_API_KEY) {
    return callOpenAI(prompt, options);
  }
  if (process.env.GEMINI_API_KEY) {
    return callGemini(prompt, options);
  }
  throw new Error("请配置 OPENAI_API_KEY 或 GEMINI_API_KEY");
}

export function parseJSON(text) {
  const cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();
  return JSON.parse(cleaned);
}
