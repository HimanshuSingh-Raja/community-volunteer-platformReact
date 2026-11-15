import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";

export const metadata: Metadata = {
  title: "ImpactBridge | Community Volunteer & NGO Engagement Platform",
  description:
    "A premier centralized platform connecting dedicated volunteers with verified NGOs. Track verified volunteer hours, organize social initiatives, and issue verifiable digital certificates.",
  keywords: ["volunteering", "NGO", "community service", "certificates", "volunteer hours", "social impact"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased text-slate-800 bg-neutral-bg flex flex-col min-h-screen">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}

