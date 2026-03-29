import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SessionProviderWrapper } from "@/components/providers/SessionProviderWrapper";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AppBootstrapProvider } from "@/contexts/AppBootstrapContext";
import { AppToaster } from "@/components/layout/AppToaster";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export const metadata: Metadata = {
  title: "URNEO",
  description: "Platforma handlowa URNEO",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased`} suppressHydrationWarning>
        <SessionProviderWrapper>
          <ThemeProvider>
            <AppBootstrapProvider>
              <AuthProvider>
                {children}
              </AuthProvider>
            </AppBootstrapProvider>
            <AppToaster />
          </ThemeProvider>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
