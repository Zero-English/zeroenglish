"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  ChevronLeft,
  MoreVertical,
  X,
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  MessageSquare,
  BrainCircuit,
  PenTool,
  Trophy,
  User,
  NotebookPen,
  Languages,
  Sun,
  Moon,
  Shield,
  LogOut,
  ChevronRight,
} from "lucide-react";

import { useLanguage } from "@/components/language-provider";
import { useAuthStore } from "@/lib/auth-store";
import { openNotesDialog } from "@/lib/notes-dialog";
import { getHeaderPage } from "@/lib/header-page";
import { UserAvatar } from "@/components/UserAvatar";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function LoggedInHeader() {
  const { data: session } = useSession();
  const logout = useAuthStore((s) => s.logout);
  const { lang, toggleLanguage } = useLanguage();
  const { theme, setTheme, systemTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const user = session?.user;
  const isAdmin = user?.role === "admin";
  const currentTheme = theme === "system" ? systemTheme : theme;

  const segments = pathname.split("/").filter(Boolean);
  const isRootPage = segments.length <= 1;

  const headerPage = getHeaderPage(pathname);

  const backHref = headerPage?.parentHref ?? "/dashboard";
  const backLabel =
    lang === "en"
      ? (headerPage?.parentTitleEn ?? "Back")
      : (headerPage?.parentTitleBn ?? "পেছনে");

  const currentTitle = headerPage
    ? lang === "en"
      ? headerPage.titleEn
      : headerPage.titleBn
    : "Zero English";

  const toggleTheme = () => {
    setTheme(currentTheme === "dark" ? "light" : "dark");
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    logout();
    await Promise.allSettled([
      fetch("/api/v1/auth/logout", { method: "POST" }),
      signOut({ redirect: false }),
    ]);
    router.push("/");
    router.refresh();
  };

  const glassCircleBtn =
    "flex size-9 items-center justify-center rounded-full bg-white/75 backdrop-blur-md border border-black/[0.06] shadow-[0_2px_10px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.85)] transition-all hover:bg-white/90 active:scale-95 dark:bg-white/[0.12] dark:border-white/[0.16] dark:shadow-[0_2px_12px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.18)] dark:hover:bg-white/[0.18]";

  const navLinks = [
    { href: "/dashboard", en: "Dashboard", bn: "ড্যাশবোর্ড", icon: LayoutDashboard, exact: true },
    { href: "/vocabulary", en: "Vocabulary", bn: "শব্দভাণ্ডার", icon: BookOpen },
    { href: "/grammar", en: "Grammar", bn: "গ্রামার", icon: GraduationCap },
    { href: "/conversations", en: "Conversations", bn: "কনভারসেশন", icon: MessageSquare },
    { href: "/quiz", en: "Quiz", bn: "কুইজ", icon: BrainCircuit },
    { href: "/written", en: "Written", bn: "লিখিত", icon: PenTool },
    { href: "/leaderboard", en: "Leaderboard", bn: "লিডারবোর্ড", icon: Trophy },
    { href: "/profile", en: "Profile", bn: "প্রোফাইল", icon: User },
  ];

  return (
    <header className="sticky top-0 z-40 w-full shrink-0 select-none bg-gradient-to-b from-[#f2f2f7] via-[#f2f2f7]/75 to-transparent dark:from-black dark:via-black/75 dark:to-transparent">
      <div className="mx-auto grid h-[50px] md:h-[58px] max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] grid-cols-[44px_1fr_44px] md:grid-cols-[56px_1fr_56px] items-center px-1.5 md:px-2.5 pb-1">
        <div className="flex items-center justify-center">
          {isRootPage ? (
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className={`${glassCircleBtn} text-foreground`}
                >
                  <MoreVertical className="size-[18px]" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="left"
                showCloseButton={false}
                className="!inset-0 !h-dvh !w-screen !max-w-none border-0 rounded-none bg-[#f2f2f7]/95 backdrop-blur-2xl dark:bg-black/95 p-0 flex flex-col"
              >
                <SheetTitle className="sr-only">
                  {lang === "en" ? "Navigation Menu" : "নেভিগেশন মেনু"}
                </SheetTitle>

                {/* Full-screen menu top bar */}
                <div className="mx-auto grid h-[50px] md:h-[58px] w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] grid-cols-[44px_1fr_44px] md:grid-cols-[56px_1fr_56px] items-center px-1.5 md:px-2.5 shrink-0">
                  <div className="flex items-center justify-center">
                    <SheetClose asChild>
                      <button
                        type="button"
                        aria-label="Close menu"
                        className={`${glassCircleBtn} text-foreground`}
                      >
                        <X className="size-[18px]" />
                      </button>
                    </SheetClose>
                  </div>
                  <div className="text-center text-[17px] md:text-[18px] font-semibold tracking-[-0.01em] text-foreground">
                    {lang === "en" ? "Menu" : "মেনু"}
                  </div>
                  <div />
                </div>

                {/* Full-screen scrollable menu content */}
                <div className="flex-1 overflow-y-auto px-4 pb-10 pt-2">
                  <div className="mx-auto w-full max-w-[480px] md:max-w-[640px] space-y-5">
                    {user && (
                      <div className="flex items-center gap-3.5 rounded-[20px] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
                        <UserAvatar
                          id={(user as { id?: number }).id ?? 1}
                          name={user.name}
                          userName={user.name}
                          image={user.image}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[16px] font-semibold text-foreground">
                            {user.name || "Learner"}
                          </p>
                          {user.email && (
                            <p className="truncate text-[13px] text-[#6E6E73] dark:text-[#A8A29A]">
                              {user.email}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Navigation Links */}
                    <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
                      {navLinks.map((item, idx) => {
                        const isActive = item.exact
                          ? pathname === item.href
                          : pathname.startsWith(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            className={cn(
                              "relative flex items-center gap-3 px-4 py-3.5 text-[16px] font-medium transition-colors active:bg-black/[0.04] dark:active:bg-white/[0.06]",
                              idx > 0 &&
                                "before:absolute before:top-0 before:left-12 before:right-0 before:h-[0.5px] before:bg-black/[0.1] dark:before:bg-white/[0.1]",
                              isActive ? "text-[#F26419] dark:text-[#FF7A33] font-semibold" : "text-foreground"
                            )}
                          >
                            <item.icon className="size-5 shrink-0" />
                            <span className="flex-1">
                              {lang === "en" ? item.en : item.bn}
                            </span>
                            <ChevronRight className="size-4 text-[#AEAEB2] dark:text-[#6E675C]" />
                          </Link>
                        );
                      })}
                    </div>

                    {/* Quick Tools */}
                    <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openNotesDialog();
                        }}
                        className="relative flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] font-medium text-foreground transition-colors active:bg-black/[0.04] dark:active:bg-white/[0.06]"
                      >
                        <NotebookPen className="size-5 shrink-0" />
                        <span className="flex-1">
                          {lang === "en" ? "My Notes" : "আমার নোট"}
                        </span>
                        <ChevronRight className="size-4 text-[#AEAEB2] dark:text-[#6E675C]" />
                      </button>

                      <button
                        type="button"
                        onClick={toggleLanguage}
                        className="relative flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] font-medium text-foreground transition-colors active:bg-black/[0.04] dark:active:bg-white/[0.06] before:absolute before:top-0 before:left-12 before:right-0 before:h-[0.5px] before:bg-black/[0.1] dark:before:bg-white/[0.1]"
                      >
                        <Languages className="size-5 shrink-0" />
                        <span className="flex-1">
                          {lang === "en" ? "Language" : "ভাষা"}
                        </span>
                        <span className="text-[14px] text-[#6E6E73] dark:text-[#A8A29A]">
                          {lang === "bn" ? "বাংলা" : "English"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="relative flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] font-medium text-foreground transition-colors active:bg-black/[0.04] dark:active:bg-white/[0.06] before:absolute before:top-0 before:left-12 before:right-0 before:h-[0.5px] before:bg-black/[0.1] dark:before:bg-white/[0.1]"
                      >
                        {currentTheme === "dark" ? (
                          <Sun className="size-5 shrink-0" />
                        ) : (
                          <Moon className="size-5 shrink-0" />
                        )}
                        <span className="flex-1">
                          {lang === "en" ? "Appearance" : "থিম"}
                        </span>
                        <span className="text-[14px] text-[#6E6E73] dark:text-[#A8A29A]">
                          {currentTheme === "dark"
                            ? lang === "en"
                              ? "Dark"
                              : "ডার্ক"
                            : lang === "en"
                              ? "Light"
                              : "লাইট"}
                        </span>
                      </button>

                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="relative flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] font-medium text-foreground transition-colors active:bg-black/[0.04] dark:active:bg-white/[0.06] before:absolute before:top-0 before:left-12 before:right-0 before:h-[0.5px] before:bg-black/[0.1] dark:before:bg-white/[0.1]"
                        >
                          <Shield className="size-5 shrink-0" />
                          <span className="flex-1">
                            {lang === "en" ? "Admin Panel" : "অ্যাডমিন প্যানেল"}
                          </span>
                          <ChevronRight className="size-4 text-[#AEAEB2] dark:text-[#6E675C]" />
                        </Link>
                      )}
                    </div>

                    {user && (
                      <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center justify-center gap-2 px-4 py-3.5 text-[16px] font-semibold text-[#FF3B30] transition-colors active:bg-black/[0.04] dark:active:bg-white/[0.06]"
                        >
                          <LogOut className="size-4" />
                          <span>{lang === "en" ? "Sign Out" : "লগআউট"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          ) : (
            <Link
              href={backHref}
              className={`${glassCircleBtn} text-[#F26419] dark:text-[#FF7A33]`}
              aria-label={`Back to ${backLabel}`}
              title={backLabel}
            >
              <ChevronLeft className="size-[21px] stroke-[2.4] -ml-0.5" />
            </Link>
          )}
        </div>

        <h1 className="m-0 truncate px-2 text-center text-[17px] md:text-[18px] font-semibold tracking-[-0.01em] text-foreground">
          {currentTitle}
        </h1>

        <div className="flex items-center justify-center" aria-hidden="true" />
      </div>
    </header>
  );
}
