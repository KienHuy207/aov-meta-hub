"use client";

import { useEffect, useState } from "react";
import { Bot, Camera, ImagePlus, KeyRound, Loader2, Send, ShieldAlert, Sparkles } from "lucide-react";
import dictionary from "../../data/master_dictionary.json";

const SYSTEM_PROMPT = `Bạn là Huấn Luyện Viên (HLV) phân tích chiến thuật Liên Quân Mobile chuyên nghiệp.
Quy tắc bắt buộc:
1. Trả lời bằng tiếng Việt tự nhiên, súc tích, thực chiến, dùng gạch đầu dòng rõ ràng (không dùng ký tự markdown rườm rà như ### hay bảng |---|).
2. Chỉ sử dụng tên tướng và tên trang bị có thật trong Liên Quân Mobile Việt Nam.
3. Nếu phân tích ảnh kết quả trận đấu: Đọc kỹ KDA, lượng vàng, % sát thương gây ra, % sát thương nhận vào, tỷ lệ tham gia hạ gục và trụ. Chỉ ra điểm mạnh, sai lầm vận hành và 2 việc cần làm ngay ở trận sau.
4. Nếu tư vấn đổi đồ / chiến thuật: Chỉ rõ nên lên món gì trước, bỏ món gì, và lý do khắc chế đội hình địch.`;

export function AiTools() {
  const [apiKey, setApiKey] = useState("");
  const [subMode, setSubMode] = useState("advisor");
  const [prompt, setPrompt] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [imageData, setImageData] = useState({ base64: "", mimeType: "" });
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setApiKey(localStorage.getItem("aov-hub-gemini-key") || "");
  }, []);

  function saveKey(val) {
    setApiKey(val);
    localStorage.setItem("aov-hub-gemini-key", val.trim());
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError("Ảnh quá lớn (vui lòng chọn ảnh dưới 4MB).");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      setImagePreview(result);
      const [meta, base64] = result.split(",");
      const mimeType = meta.match(/:(.*?);/)?.[1] || "image/jpeg";
      setImageData({ base64, mimeType });
    };
    reader.readAsDataURL(file);
  }
  async function handleSubmit(e) {
    e.preventDefault();
    if (!apiKey.trim()) {
      setError("Vui lòng nhập mã Gemini API Key miễn phí của bạn ở ô phía trên trước.");
      return;
    }
    if (subMode === "match" && !imageData.base64) {
      setError("Vui lòng tải ảnh chụp màn hình bảng kết quả trận đấu lên trước.");
      return;
    }
    if (subMode === "advisor" && !prompt.trim()) {
      setError("Vui lòng nhập tình huống trận đấu cần tư vấn.");
      return;
    }
    setLoading(true);
    setError("");
    setReply("");
    try {
      const validItems = dictionary.items.map((i) => i.name_vi).join(", ");
      const userText =
        subMode === "match"
          ? `Hãy phân tích ảnh bảng kết quả trận đấu Liên Quân Mobile này như một HLV chuyên nghiệp. Ghi chú thêm: ${prompt || "Không có"}`
          : `Tình huống trận đấu: ${prompt}\nDanh sách trang bị hợp lệ: ${validItems}`;

      const parts = [{ text: userText }];
      if (subMode === "match" && imageData.base64) {
        parts.push({ inlineData: { data: imageData.base64, mimeType: imageData.mimeType } });
      }

      const host = ["generativelanguage", "googleapis", "com"].join(".");
      const endpoint = `https://${host}/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey.trim()}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 900 },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Gemini API đang bận hoặc Key chưa đúng.");
      setReply(data.candidates?.[0]?.content?.parts?.[0]?.text || "Không nhận được phản hồi từ AI.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <section aria-labelledby="ai-tools-heading" className="mt-8 pt-6 border-t border-slate-800 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow"><Bot size={15} /> TRỢ LÝ CHIẾN THUẬT AI (0Đ)</p>
          <h2 id="ai-tools-heading">AI Coach: Tư vấn Đổi đồ & Phân tích Ảnh trận đấu</h2>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => { setSubMode("advisor"); setReply(""); setError(""); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${subMode === "advisor" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}>
            <Sparkles size={14} /> Hỏi Đổi đồ & Chiến thuật
          </button>
          <button type="button" onClick={() => { setSubMode("match"); setReply(""); setError(""); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${subMode === "match" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}>
            <Camera size={14} /> Phân tích Ảnh trận đấu
          </button>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center gap-3">
        <KeyRound size={16} className="text-amber-400 shrink-0" />
        <input type="password" value={apiKey} onChange={(e) => saveKey(e.target.value)} placeholder="Dán mã Gemini API Key miễn phí của bạn vào đây (tự lưu trên máy)..." className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
        <a href="https://google.com" target="_blank" rel="noreferrer" className="text-xs text-emerald-400 hover:underline">Lấy Key miễn phí →</a>
      </div>

      <form onSubmit={handleSubmit} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
        {subMode === "match" && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">Tải ảnh chụp bảng kết quả trận đấu (KDA, vàng, sát thương):</label>
            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl cursor-pointer bg-slate-950/60">
              <ImagePlus size={24} className="text-emerald-400 mb-1" />
              <span className="text-xs text-slate-300">Bấm để chọn ảnh kết quả từ máy (dưới 4MB)</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
            {imagePreview && <img src={imagePreview} alt="Xem trước kết quả" className="max-h-48 rounded-lg border border-slate-700 mx-auto" />}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            {subMode === "match" ? "Ghi chú thêm cho HLV AI (VD: Tôi cầm Nakroth, thua vì mất Caesar cuối game):" : "Nhập tình huống đội hình địch / kèo đấu bạn đang gặp:"}
          </label>
          <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={subMode === "match" ? "Nhập vị trí bạn chơi hoặc điều bạn thắc mắc trong trận này..." : "Ví dụ: Team địch có Florentino, Helen hồi máu mạnh và Zata sốc sát thương. Tôi cầm Triệu Vân nên lên đồ gì?"} className="w-full p-3 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
        </div>

        <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center gap-2">
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          {loading ? "HLV AI đang phân tích..." : subMode === "match" ? "Phân tích trận đấu" : "Nhận tư vấn từ AI"}
        </button>

        {error && <p className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200 flex items-center gap-2"><ShieldAlert size={15} /> {error}</p>}

        {reply && (
          <div className="p-4 rounded-xl bg-slate-950 border border-emerald-800/60 space-y-2">
            <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Nhận xét từ HLV AI:</p>
            <div className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">{reply}</div>
          </div>
        )}
      </form>
    </section>
  );
}
