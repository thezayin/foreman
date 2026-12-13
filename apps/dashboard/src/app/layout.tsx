import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AuthGuardProvider } from "@/core/auth/AuthGuardProvider";

import "./globals.css";

export const metadata: Metadata = {
  title: "Foreman | AI Agent Governance Console",
  description: "Policy enforcement, credential brokering, and audit trail for AI agents.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <AuthGuardProvider>{children}</AuthGuardProvider>
      </body>
    </html>
  );
}
