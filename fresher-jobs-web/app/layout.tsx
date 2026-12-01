import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fresher Jobs India",
  description: "Fresher jobs and internships in India from LinkedIn, Naukri, Indeed and Wellfound",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
