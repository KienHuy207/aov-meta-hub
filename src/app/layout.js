import "./globals.css";

export const metadata = {
  title: "AOV Meta Hub · Cẩm nang Liên Quân",
  description: "Bảng tier, giáo án và kèo đấu Liên Quân Mobile có dẫn nguồn.",
};

export default function RootLayout({ children }) {
  return <html lang="vi"><body>{children}</body></html>;
}
