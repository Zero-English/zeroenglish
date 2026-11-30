import type { Metadata, Viewport } from "next";
import HtmlShell from "@/components/html-shell";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { SidebarProvider } from "@/components/sidebar-provider";
import { LanguageProvider } from "@/components/language-provider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import Footer from "@/components/Footer";
import { TopLoader } from "@/components/top-loader";
import { Toaster } from "@/components/ui/sonner";
import { AppHydration } from "@/components/app-hydration";
import { ActivityTracker } from "@/components/activity-tracker";
import { LoginRequiredDrawer } from "@/components/login-required-drawer";
import { NotesDialog } from "@/components/notes/notes-dialog";
import { SessionAdopter } from "@/components/session-adopter";
import { PopupHost } from "@/components/popup/popup-host";
import { SiteSchema } from "@/components/seo/site-schema";
import { shellMetadata } from "@/components/html-shell";
import {
  SITE_NAME,
  SITE_DEFAULT_TITLE,
  SITE_TITLE_TEMPLATE,
  SITE_BRAND_DESCRIPTION_EN,
} from "@/lib/site-config";

export const metadata: Metadata = {
  ...shellMetadata,
  title: {
    default: SITE_DEFAULT_TITLE,
    template: SITE_TITLE_TEMPLATE,
  },
  description: SITE_BRAND_DESCRIPTION_EN,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "bn_BD",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function FrontendLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <HtmlShell>
      <SiteSchema />
      <TopLoader />
      <AppHydration />
      <SidebarProvider>
        <LanguageProvider>
          <div className="flex flex-col min-h-screen bg-[#f2f2f7] dark:bg-black text-foreground">
            <Header />
            <ActivityTracker />
            <main className="flex-1 min-w-0 w-full pb-14 md:pb-20">
              {children}
            </main>
            <Sidebar />
            <MobileBottomNav />
            <Footer />
            <LoginRequiredDrawer />
            <NotesDialog />
            <SessionAdopter />
            <PopupHost />
          </div>
        </LanguageProvider>
      </SidebarProvider>
      <Toaster />
    </HtmlShell>
  );
}
