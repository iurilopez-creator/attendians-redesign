import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: "Attendians | Smart Attendance",
  description: "A clearer, more connected way to manage classroom attendance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
