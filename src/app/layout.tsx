import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";

import { AppShell } from "@/components/layout";
import { ProjectWorkspaceProvider } from "@/features/projects/project-workspace-provider";

import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Frame Studio",
  description: "Creative review workspace for agencies, designers, and clients.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${instrumentSans.variable} ${ibmPlexMono.variable}`}>
      <body>
        <ProjectWorkspaceProvider>
          <AppShell>{children}</AppShell>
        </ProjectWorkspaceProvider>
      </body>
    </html>
  );
}
