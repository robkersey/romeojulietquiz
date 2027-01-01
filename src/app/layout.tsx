import type { Metadata, Viewport } from "next";
import "@fontsource-variable/alegreya/index.css";
import "@fontsource-variable/alegreya/wght-italic.css";
import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Star-crossed: Romeo and Juliet quotes", template: "%s | Star-crossed" },
  description: "Learn the key Romeo and Juliet quotes by heart",
  robots: { index: false, follow: false },
};
// Every page depends on who is signed in.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#141a3c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
