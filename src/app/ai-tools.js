"use client";

import { useState } from "react";
import { Bot, Camera, ImagePlus, Loader2, Send, ShieldAlert, Sparkles } from "lucide-react";

export function AiTools() {
  const [subMode, setSubMode] = useState("advisor");
  const [prompt, setPrompt] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [imageData, setImageData] = useState({ base64: "", mimeType: "" });
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");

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
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: subMode,
          prompt: prompt.trim(),
          imageBase64: subMode === "match" ? imageData.base64 : "",
          mimeType: subMode === "match" ? imageData.mimeType : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể kết nối AI.");
      setReply(data.reply);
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
          <p className="eyebrow">
            <Bot size={15} /> TRỢ LÝ CHIẾN THUẬT AI (0Đ)
          </p>
          <h2 id="ai-tools-heading">AI Coach: Tư vấn Đổi đồ & Phân tích Ảnh trận đấu</h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setSubMode("advisor"); setReply(""); setError(""); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
              subMode === "advisor" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"
            }`}
          >
            <Sparkles size={14} /> Hỏi Đổi đồ & Chiến thuật
          </button>
          <button
            type="button"
            onClick={() => { setSubMode("match"); setReply(""); setError(""); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
              subMode === "match" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"
            }`}
          >
            <Camera size={14} /> Phân tích Ảnh trận đấu
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
        {subMode === "match" && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              Tải ảnh chụp bảng kết quả trận đấu (KDA, vàng, sát thương):
            </label>
            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl cursor-pointer bg-slate-950/60">
              <ImagePlus size={24} className="text-emerald-400 mb-1" />
              <span className="text-xs text-slate-300">Bấm để chọn ảnh kết quả từ máy (dưới 4MB)</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
            {imagePreview && (
              <img src={imagePreview} alt="Xem trước kết quả" className="max-h-48 rounded-lg border border-slate-700 mx-auto" />
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            {subMode === "match"
              ? "Ghi chú thêm cho HLV AI (VD: Tôi cầm Nakroth, thua vì mất Caesar cuối game):"
              : "Nhập tình huống đội hình địch / kèo đấu bạn đang gặp:"}
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              subMode === "match"
                ? "Nhập vị trí bạn chơi hoặc điều bạn thắc mắc trong trận này..."
                : "Ví dụ: Team địch có Florentino, Helen hồi máu mạnh và Zata sốc sát thương. Tôi cầm Triệu Vân nên lên đồ gì?"
            }
            className="w-full p-3 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center gap-2"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          {loading ? "HLV AI đang phân tích..." : subMode === "match" ? "Phân tích trận đấu" : "Nhận tư vấn từ AI"}
        </button>

        {error && (
          <p className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200 flex items-center gap-2">
            <ShieldAlert size={15} /> {error}
          </p>
        )}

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

