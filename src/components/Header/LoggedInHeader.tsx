"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import {
  ChevronLeft,
  MoreVertical,
  Search,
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
import { useHeaderSearchStore } from "@/lib/header-search-store";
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
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const headerSearchQuery = useHeaderSearchStore((s) => s.query);
  const setHeaderSearchQuery = useHeaderSearchStore((s) => s.setQuery);

  const user = session?.user;
  const isAdmin = user?.role === "admin";
  const currentTheme = theme === "system" ? systemTheme : theme;

  const segments = pathname.split("/").filter(Boolean);
  const isRootPage = segments.length <= 1;

  // Pages that support inline header search
  const hasSearch =
    segments[0] === "vocabulary" ||
    (segments[0] === "conversations" && segments[1] !== "categories") ||
    (segments[0] === "written" && segments.length === 1) ||
    (segments[0] === "news" && segments.length === 1) ||
    segments[0] === "search";

  useEffect(() => {
    setSearchOpen(false);
    setHeaderSearchQuery("");
  }, [pathname, setHeaderSearchQuery]);

  useEffect(() => {
    if (searchOpen) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
  }, [searchOpen]);

  const handleHeaderSearchChange = (val: string) => {
    setHeaderSearchQuery(val);
  };

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearchQuery.trim();
    if (segments[0] === "conversations") {
      return;
    }
    if (segments[0] === "vocabulary" && segments.length === 1) {
      router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
      return;
    }
    const base = pathname;
    router.push(q ? `${base}?q=${encodeURIComponent(q)}` : base);
  };

  // Single-item detail pages already have their own hero heading (word, phrase, lesson, article),
  // so they omit the extra large title and only reveal the centered header title on scroll.
  const isSingleDetailPage =
    segments[0] === "word" ||
    segments[0] === "words" ||
    (segments[0] === "vocabulary" && segments.length >= 2) ||
    (segments[0] === "conversations" &&
      segments[1] === "categories" &&
      segments.length >= 3) ||
    (segments[0] === "grammar" && segments.length >= 3) ||
    (segments[0] === "written" && segments.length >= 2) ||
    (segments[0] === "news" && segments.length >= 2);

  const showLargeTitle = pathname !== "/" && !isSingleDetailPage;

  const { scrollY } = useScroll();
  const largeOpacity = useTransform(scrollY, [0, 36], [1, 0]);
  const largeScale = useTransform(scrollY, [0, 44], [1, 0.85]);
  const largeY = useTransform(scrollY, [0, 44], [0, -14]);
  const compactOpacity = useTransform(scrollY, [22, 46], [0, 1]);
  const compactScale = useTransform(scrollY, [22, 46], [0.92, 1]);
  const compactY = useTransform(scrollY, [22, 46], [6, 0]);
  const blurOpacity = useTransform(scrollY, [22, 46], [0, 1]);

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
    "flex size-11 md:size-10 items-center justify-center rounded-full bg-white/80 backdrop-blur-md border-[0.5px] border-solid border-black/10 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition-all hover:bg-white/95 active:scale-95 dark:bg-white/10 dark:border-white/12 dark:shadow-[0_1px_4px_rgba(0,0,0,0.25)] dark:hover:bg-white/15";

  const navLinks = [
    {
      href: "/dashboard",
      en: "Dashboard",
      bn: "ড্যাশবোর্ড",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/vocabulary",
      en: "Vocabulary",
      bn: "শব্দভাণ্ডার",
      icon: BookOpen,
    },
    { href: "/grammar", en: "Grammar", bn: "গ্রামার", icon: GraduationCap },
    {
      href: "/conversations",
      en: "Conversations",
      bn: "কনভারসেশন",
      icon: MessageSquare,
    },
    { href: "/quiz", en: "Quiz", bn: "কুইজ", icon: BrainCircuit },
    { href: "/written", en: "Written", bn: "লিখিত", icon: PenTool },
    { href: "/leaderboard", en: "Leaderboard", bn: "লিডারবোর্ড", icon: Trophy },
    { href: "/profile", en: "Profile", bn: "প্রোফাইল", icon: User },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full shrink-0 select-none">
        <motion.div
          aria-hidden="true"
          style={{ opacity: searchOpen ? 1 : blurOpacity }}
          className="pointer-events-none absolute inset-0 -z-10 border-b border-black/[0.06] bg-[#f2f2f7]/75 backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.08] dark:bg-[#1c1c1e]/75"
        />
        <AnimatePresence mode="wait" initial={false}>
          {searchOpen && hasSearch ? (
            <motion.form
              key="header-search"
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleHeaderSearchSubmit}
              className="mx-auto flex h-[56px] md:h-[60px] max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] items-center gap-2 px-2.5 md:px-4 pb-1"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6E6E73] dark:text-[#A8A29A]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={headerSearchQuery}
                  onChange={(e) => handleHeaderSearchChange(e.target.value)}
                  placeholder={lang === "en" ? "Search..." : "খুঁজুন..."}
                  aria-label="Search"
                  className="h-10 w-full rounded-full border-[0.5px] border-solid border-black/10 bg-white/85 pl-9 pr-9 text-[15px] text-foreground outline-none backdrop-blur-md placeholder:text-[#6E6E73] dark:border-white/12 dark:bg-white/10 dark:placeholder:text-[#A8A29A]"
                />
                {headerSearchQuery.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setHeaderSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-black/15 text-white dark:bg-white/25"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setSearchOpen(false);
                  setHeaderSearchQuery("");
                }}
                className={`${glassCircleBtn} shrink-0 text-foreground`}
              >
                <X className="size-[20px]" />
              </button>
            </motion.form>
          ) : (
            <motion.div
              key="header-nav"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="mx-auto grid h-[56px] md:h-[60px] max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] grid-cols-[48px_1fr_48px] md:grid-cols-[56px_1fr_56px] items-center px-2 md:px-2.5 pb-1"
            >
              <div className="flex items-center justify-center">
                {isRootPage ? (
                  <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                    <SheetTrigger asChild>
                      <button
                        type="button"
                        aria-label="Open navigation menu"
                        className={`${glassCircleBtn} text-foreground`}
                      >
                        <MoreVertical className="size-[22px]" />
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
                      <div className="mx-auto grid h-[56px] md:h-[60px] w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] grid-cols-[48px_1fr_48px] md:grid-cols-[56px_1fr_56px] items-center px-2 md:px-2.5 shrink-0">
                        <div className="flex items-center justify-center">
                          <SheetClose asChild>
                            <button
                              type="button"
                              aria-label="Close menu"
                              className={`${glassCircleBtn} text-foreground`}
                            >
                              <X className="size-[22px]" />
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
                                    isActive
                                      ? "text-[#F26419] dark:text-[#FF7A33] font-semibold"
                                      : "text-foreground",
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
                                  {lang === "en"
                                    ? "Admin Panel"
                                    : "অ্যাডমিন প্যানেল"}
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
                                <span>
                                  {lang === "en" ? "Sign Out" : "লগআউট"}
                                </span>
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
                    className={`${glassCircleBtn} text-foreground`}
                    aria-label={`Back to ${backLabel}`}
                    title={backLabel}
                  >
                    <ChevronLeft className="size-[25px] stroke-[2.4] -ml-0.5" />
                  </Link>
                )}
              </div>

              {pathname !== "/" ? (
                <motion.h1
                  style={{
                    opacity: compactOpacity,
                    scale: compactScale,
                    y: compactY,
                  }}
                  className="m-0 truncate px-2 text-center text-[17px] md:text-[18px] font-semibold tracking-[-0.01em] text-foreground"
                >
                  {currentTitle}
                </motion.h1>
              ) : (
                <h1 className="m-0 truncate px-2 text-center text-[17px] md:text-[18px] font-semibold tracking-[-0.01em] text-foreground">
                  {currentTitle}
                </h1>
              )}

              <div className="flex items-center justify-center">
                {hasSearch && (
                  <button
                    type="button"
                    aria-label="Search"
                    onClick={() => setSearchOpen(true)}
                    className={`${glassCircleBtn} text-foreground`}
                  >
                    <Search className="size-[20px]" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {showLargeTitle && (
        <div className="w-full select-none">
          <div className="mx-auto max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 pt-0.5 pb-1">
            <motion.h2
              style={{
                opacity: largeOpacity,
                scale: largeScale,
                y: largeY,
                transformOrigin: "left center",
              }}
              className="m-0 text-[30px] md:text-[34px] font-bold tracking-[-0.025em] leading-[1.15] text-foreground"
            >
              {currentTitle}
            </motion.h2>
          </div>
        </div>
      )}
    </>
  );
}
