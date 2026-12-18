import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "Brief Builder", description: "Turn public pages about a brand into a cited one-page brief." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
