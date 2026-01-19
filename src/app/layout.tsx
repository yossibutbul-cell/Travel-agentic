import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { Toaster } from "@/components/ui/sonner";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Travel Agentic - Self-Guided Walking Tours",
    template: "%s | Travel Agentic",
  },
  description:
    "Discover and experience amazing self-guided walking tours created by local experts. Explore cities at your own pace with audio guides and GPS navigation.",
  keywords: [
    "walking tours",
    "self-guided tours",
    "audio guides",
    "travel",
    "city tours",
    "local guides",
  ],
  authors: [{ name: "Travel Agentic" }],
  creator: "Travel Agentic",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Travel Agentic",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "Travel Agentic",
    title: "Travel Agentic - Self-Guided Walking Tours",
    description:
      "Discover and experience amazing self-guided walking tours created by local experts.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Travel Agentic - Self-Guided Walking Tours",
    description:
      "Discover and experience amazing self-guided walking tours created by local experts.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#2563EB",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <AuthProvider>
          {children}
          <Toaster position="top-center" richColors />
          <InstallPrompt />
        </AuthProvider>
      </body>
    </html>
  );
}
