import { NextResponse } from "next/server";
import dictionary from "../../../../data/master_dictionary.json";

const SYSTEM_PROMPT = `Bạn là Huấn Luyện Viên (HLV) phân tích chiến thuật Liên Quân Mobile (Arena of Valor) chuyên nghiệp.
Quy tắc bắt buộc:
1. Trả lời bằng tiếng Việt tự nhiên, súc tích, thực chiến, dùng gạch đầu dòng rõ ràng (không dùng ký tự markdown rườm rà như ### hay bảng |---|).
2. Chỉ sử dụng tên tướng và tên trang bị có thật trong Liên Quân Mobile Việt Nam.
3. Nếu phân tích ảnh kết quả trận đấu: Đọc kỹ KDA, lượng vàng, % sát thương gây ra, % sát thương nhận vào, tỷ lệ tham gia hạ gục và trụ. Không chỉ nhìn KDA để khen/chê mà phải chỉ ra điểm mạnh, sai lầm vận hành (farm ít, chết lẻ, thiếu giao tranh...) và 2 việc cần làm ngay ở trận sau.
4. Nếu tư vấn đổi đồ / chiến thuật: Chỉ rõ nên lên món gì trước, bỏ món gì, và lý do khắc chế đội hình địch.`;

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Chưa cài đặt GEMINI_API_KEY trong phần Environment Variables trên Vercel." },
      { status: 500 }
    );
  }

  try {
    const { mode, prompt, imageBase64, mimeType } = await request.json();
    const validItems = dictionary.items.map((i) => i.name_vi).join(", ");
    const userText =
      mode === "match"
        ? `Hãy phân tích ảnh bảng kết quả trận đấu Liên Quân Mobile này như một HLV chuyên nghiệp. Ghi chú thêm từ người chơi: ${prompt || "Không có"}`
        : `Tình huống trận đấu cần tư vấn: ${prompt}\nDanh sách trang bị hợp lệ trong game: ${validItems}`;

    const parts = [{ text: userText }];
    if (imageBase64 && mimeType) {
      parts.push({ inlineData: { data: imageBase64, mimeType } });
    }

           const host = ["generativelanguage", "googleapis", "com"].join(".");
    const endpoint = `https://${host}/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

    const res = await fetch(
      endpoint,

      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 900 },
        }),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error?.message || "Gemini API đang bận, vui lòng thử lại sau." },
        { status: res.status }
      );
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Không nhận được phản hồi từ AI.";
    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json({ error: "Lỗi xử lý yêu cầu: " + err.message }, { status: 500 });
  }
}
