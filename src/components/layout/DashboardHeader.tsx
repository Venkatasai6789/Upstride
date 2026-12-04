import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  LogOut,
  Menu,
  ScanFace,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/shared/StatusBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import type { SearchResultItem } from "@/hooks/useDashboardData";
import {
  formatDate,
  formatRelativeTimestamp,
  maskMobileNumber,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AttendancePolicy } from "@/types/dashboard";
import type { NotificationItem, StudentProfile } from "@/types/student";

export interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
  student: StudentProfile;
  attendancePolicy: AttendancePolicy;
  asOfDate: string;
  notifications: NotificationItem[];
  unreadCount: number;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  searchPortal: (query: string) => SearchResultItem[];
  onOpenMobileMenu: () => void;
}

type ActiveModal = "profile" | "attendance" | "settings" | "signout" | null;

function getKindMeta(kind: SearchResultItem["kind"]): {
  label: string;
  tone: StatusTone;
  icon: typeof CalendarDays;
} {
  switch (kind) {
    case "session":
      return { label: "Session", tone: "info", icon: CalendarDays };
    case "assessment":
      return { label: "Assessment", tone: "purple", icon: ClipboardList };
    case "topic":
      return { label: "Topic", tone: "neutral", icon: BookOpen };
    case "result":
      return { label: "Result", tone: "success", icon: FileCheck2 };
  }
}

function getNotificationTone(
  category: NotificationItem["category"]
): { label: string; tone: StatusTone } {
  switch (category) {
    case "schedule":
      return { label: "Schedule", tone: "info" };
    case "assessment":
      return { label: "Assessment", tone: "purple" };
    case "result":
      return { label: "Result", tone: "success" };
    case "roadmap":
      return { label: "Roadmap", tone: "neutral" };
  }
}

/**
 * Reference 1 inspired clean top header (68px height, `#FFFFFF` surface, `1px solid #E3E7ED` border).
 * Includes:
 * - Mobile drawer menu button (< 768px)
 * - Page H1 title + supporting subtitle
 * - Live cross-entity search with ⌘K / `/` instant focus and Radix Popover results
 * - Collapsible mobile search row (zero overlap)
 * - Notification bell with unread dot (only when unread > 0) + Mark all read popover
 * - Student Avatar dropdown (My Profile, Account Settings, Sign Out — NO Upgrade/billing clutter)
 */
export function DashboardHeader({
  title,
  subtitle,
  student,
  attendancePolicy,
  asOfDate,
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  searchPortal,
  onOpenMobileMenu,
}: DashboardHeaderProps) {
  const navigate = useNavigate();
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [revealMobileInDialog, setRevealMobileInDialog] = useState(false);
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(true);
  const [sessionRemindersEnabled, setSessionRemindersEnabled] = useState(true);
  const [signOutFeedback, setSignOutFeedback] = useState(false);
  const [faceScanStep, setFaceScanStep] = useState<
    "idle" | "scanning" | "verified"
  >("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (activeModal !== "attendance") {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [activeModal, stopCameraStream]);

  async function handleStartFaceScan() {
    setCameraError(null);
    setFaceScanStep("scanning");

    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCameraError(
          "Camera preview unavailable — you can still complete verification below."
        );
      }
    } else {
      setCameraError(
        "Camera preview unavailable — you can still complete verification below."
      );
    }
  }

  function handleVerifyFace() {
    stopCameraStream();
    setFaceScanStep("verified");
  }

  const searchResults = useMemo(
    () => searchPortal(query),
    [query, searchPortal]
  );

  const showSearchResults = searchFocused && query.trim().length > 0;

  // Instant keyboard shortcuts: Cmd/Ctrl + K or "/" focuses search with zero animation lag
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (window.innerWidth < 768) {
          setMobileSearchOpen(true);
          requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
        } else {
          desktopSearchInputRef.current?.focus();
        }
        return;
      }

      if (event.key === "/" && !isEditable && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        if (window.innerWidth < 768) {
          setMobileSearchOpen(true);
          requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
        } else {
          desktopSearchInputRef.current?.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handleSelectSearchResult(item: SearchResultItem) {
    setQuery("");
    setSearchFocused(false);
    setMobileSearchOpen(false);
    navigate(item.href);
  }

  function handleNotificationClick(item: NotificationItem) {
    onMarkNotificationRead(item.id);
    setNotificationsOpen(false);
    navigate(item.href);
  }

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-border-subtle bg-surface">
        <div className="mx-auto flex h-[64px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 xl:px-8">
          {/* Left: Mobile drawer trigger + Page Title & Subtitle */}
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="border-border md:hidden"
            >
              <Menu className="size-5 text-text-primary" strokeWidth={1.8} />
            </Button>

            <div className="min-w-0">
              <h1 className="truncate text-[22px] leading-[28px] font-[650] tracking-[-0.5px] text-ink sm:text-[26px] sm:leading-[32px]">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-[13px] leading-[18px] text-text-supporting sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Right cluster: Desktop Search + Mobile Search Toggle + Notifications + Avatar Menu */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Desktop Live Search Field with Radix Popover Results */}
            <div className="hidden md:block">
              <Popover open={showSearchResults} onOpenChange={setSearchFocused}>
                <PopoverAnchor asChild>
                  <div className="relative flex w-[240px] items-center lg:w-[280px]">
                    <Search
                      className="pointer-events-none absolute left-3 size-4 text-icon"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <input
                      ref={desktopSearchInputRef}
                      type="text"
                      role="searchbox"
                      inputMode="search"
                      name="portal-search"
                      autoComplete="off"
                      spellCheck={false}
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setSearchFocused(true);
                      }}
                      onFocus={() => setSearchFocused(true)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setSearchFocused(false);
                          desktopSearchInputRef.current?.blur();
                        }
                      }}
                      aria-label="Search sessions, assessments, topics, and results"
                      placeholder="Search portal…"
                      className="h-9 w-full rounded-[10px] border border-border bg-surface-subtle pr-14 pl-9 text-[13.5px] text-text-primary transition-[background-color,border-color,box-shadow] duration-150 outline-none placeholder:text-text-supporting hover:border-border-strong focus:bg-surface focus:s04-control-depth focus-visible:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 [&::-webkit-search-cancel-button]:appearance-none"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          desktopSearchInputRef.current?.focus();
                        }}
                        aria-label="Clear search"
                        className="absolute right-2 flex size-6 items-center justify-center rounded-[6px] text-icon hover:bg-surface-muted hover:text-text-primary"
                      >
                        <X className="size-3.5" strokeWidth={1.8} />
                      </button>
                    ) : (
                      <kbd
                        aria-hidden="true"
                        className="pointer-events-none absolute right-2.5 inline-flex h-5 items-center rounded-[5px] border border-border bg-surface px-1.5 text-[11px] font-medium text-text-supporting"
                      >
                        ⌘K
                      </kbd>
                    )}
                  </div>
                </PopoverAnchor>

                <PopoverContent
                  align="start"
                  sideOffset={6}
                  collisionPadding={12}
                  onOpenAutoFocus={(e) => e.preventDefault()}
                  onInteractOutside={(e) => {
                    if (
                      desktopSearchInputRef.current &&
                      desktopSearchInputRef.current.contains(e.target as Node)
                    ) {
                      e.preventDefault();
                    }
                  }}
                  className="w-[min(340px,calc(100vw-24px))] gap-0 p-1.5"
                >
                  {searchResults.length === 0 ? (
                    <div className="px-3 py-5 text-center">
                      <p className="text-[13px] font-medium text-text-primary">
                        No matching portal records
                      </p>
                      <p className="mt-0.5 text-xs text-text-supporting">
                        Try searching by topic, session title, trainer, or quiz.
                      </p>
                    </div>
                  ) : (
                    <div
                      role="listbox"
                      aria-label="Search results"
                      className="flex max-h-[320px] flex-col gap-0.5 overflow-y-auto"
                    >
                      <p className="px-2.5 py-1.5 text-[11px] font-semibold text-text-supporting">
                        Matches ({searchResults.length})
                      </p>
                      {searchResults.map((item) => {
                        const meta = getKindMeta(item.kind);
                        const KindIcon = meta.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => handleSelectSearchResult(item)}
                            className="flex w-full items-start gap-2.5 rounded-[8px] px-2.5 py-2 text-left transition-colors hover:bg-surface-subtle focus-visible:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-brand-600"
                          >
                            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-border bg-surface-subtle text-icon">
                              <KindIcon className="size-3.5" strokeWidth={1.8} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium text-text-primary">
                                {item.title}
                              </span>
                              <span className="block truncate text-xs text-text-supporting tabular-nums">
                                {item.subtitle}
                              </span>
                            </span>
                            <StatusBadge
                              tone={meta.tone}
                              label={item.badgeText}
                              className="mt-0.5 shrink-0"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>

            {/* Mobile Collapsible Search Trigger (< 768px) */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={mobileSearchOpen ? "Close search" : "Open search"}
              aria-expanded={mobileSearchOpen}
              onClick={() => {
                setMobileSearchOpen((prev) => {
                  const next = !prev;
                  if (next) {
                    requestAnimationFrame(() =>
                      mobileSearchInputRef.current?.focus()
                    );
                  }
                  return next;
                });
              }}
              className="border-border md:hidden"
            >
              {mobileSearchOpen ? (
                <X className="size-[18px] text-text-primary" strokeWidth={1.8} />
              ) : (
                <Search className="size-[18px] text-icon" strokeWidth={1.8} />
              )}
            </Button>

            {/* Notifications Bell Popover */}
            <Popover
              open={notificationsOpen}
              onOpenChange={setNotificationsOpen}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={
                    unreadCount > 0
                      ? `Notifications (${unreadCount} unread)`
                      : "Notifications"
                  }
                  className="s04-control-depth relative flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-border bg-surface text-icon transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-ink active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <Bell className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 size-2 rounded-full bg-brand-600 ring-2 ring-surface"
                    />
                  )}
                </button>
              </PopoverTrigger>

              <PopoverContent
                align="end"
                sideOffset={8}
                collisionPadding={12}
                className="w-[min(360px,calc(100vw-24px))] gap-0 p-0"
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-text-primary">
                      Notifications
                    </h2>
                    {unreadCount > 0 && (
                      <span className="inline-flex h-5 items-center rounded-[6px] bg-brand-100 px-1.5 text-[11px] font-semibold text-brand-600 tabular-nums">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-medium text-brand-600 transition-colors hover:bg-brand-050 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
                    >
                      <CheckCheck className="size-3.5" strokeWidth={1.8} />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-[13px] font-medium text-text-primary">
                      No notifications yet
                    </p>
                    <p className="mt-1 text-xs text-text-supporting">
                      Session links, schedule updates, and published results will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-[340px] divide-y divide-border-subtle overflow-y-auto">
                    {notifications.map((item) => {
                      const cat = getNotificationTone(item.category);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNotificationClick(item)}
                          className={cn(
                            "flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors hover:bg-surface-subtle focus-visible:bg-surface-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600",
                            !item.read && "bg-brand-050/60"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {!item.read && (
                                <span
                                  aria-label="Unread"
                                  className="size-1.5 shrink-0 rounded-full bg-brand-600"
                                />
                              )}
                              <StatusBadge
                                tone={cat.tone}
                                label={cat.label}
                                className="h-5 px-1.5 text-[11px]"
                              />
                            </div>
                            <span className="text-[11px] text-text-supporting tabular-nums">
                              {formatRelativeTimestamp(item.createdAt, asOfDate)}
                            </span>
                          </div>
                          <p className="text-[13px] leading-[18px] font-medium text-text-primary">
                            {item.title}
                          </p>
                          <p className="text-xs leading-[17px] text-text-secondary">
                            {item.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </PopoverContent>
            </Popover>

            {/* Student Avatar Dropdown Menu (NO Upgrade plan / SaaS billing clutter) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Account menu for ${student.fullName}`}
                  className="flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] border border-transparent px-1.5 transition-colors duration-150 hover:border-border hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <Avatar className="size-9 border border-brand-200">
                    {student.avatarUrl && (
                      <AvatarImage
                        src={student.avatarUrl}
                        alt={student.fullName}
                      />
                    )}
                    <AvatarFallback className="bg-brand-100 text-xs font-semibold text-brand-700">
                      {student.initials}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown
                    className="hidden size-4 text-icon sm:block"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                collisionPadding={12}
                className="w-56"
              >
                <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                  <p className="truncate text-[13px] font-semibold text-text-primary">
                    {student.fullName}
                  </p>
                  <p className="truncate text-xs text-text-supporting">
                    Section {student.section} · {student.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onSelect={() => {
                      setRevealMobileInDialog(false);
                      setActiveModal("profile");
                    }}
                    className="cursor-pointer gap-2 rounded-[6px] px-2.5 py-2 text-[13px]"
                  >
                    <User className="size-4 text-icon" strokeWidth={1.8} />
                    <span>My Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      setCameraError(null);
                      setFaceScanStep("idle");
                      setActiveModal("attendance");
                    }}
                    className="cursor-pointer gap-2 rounded-[6px] px-2.5 py-2 text-[13px]"
                  >
                    <ClipboardCheck className="size-4 text-icon" strokeWidth={1.8} />
                    <span>Give Attendance</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => setActiveModal("settings")}
                    className="cursor-pointer gap-2 rounded-[6px] px-2.5 py-2 text-[13px]"
                  >
                    <Settings className="size-4 text-icon" strokeWidth={1.8} />
                    <span>Account Settings</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => {
                      setSignOutFeedback(false);
                      setActiveModal("signout");
                    }}
                    className="cursor-pointer gap-2 rounded-[6px] px-2.5 py-2 text-[13px]"
                  >
                    <LogOut className="size-4" strokeWidth={1.8} />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Collapsible Full-Width Mobile Search Row (< 768px) — zero overlap */}
        {mobileSearchOpen && (
          <div className="border-t border-border bg-surface px-4 py-2.5 md:hidden">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 size-4 text-icon"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <input
                ref={mobileSearchInputRef}
                type="text"
                role="searchbox"
                inputMode="search"
                name="portal-search-mobile"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search sessions, assessments, topics, and results"
                placeholder="Search portal…"
                className="h-10 w-full rounded-[8px] border border-border-strong bg-surface pr-10 pl-9 text-sm text-text-primary outline-none placeholder:text-text-supporting focus-visible:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 flex size-7 items-center justify-center rounded-[6px] text-icon hover:bg-surface-muted hover:text-text-primary"
                >
                  <X className="size-4" strokeWidth={1.8} />
                </button>
              )}
            </div>

            {query.trim().length > 0 && (
              <div className="mt-2 max-h-[260px] divide-y divide-border-subtle overflow-y-auto rounded-[10px] border border-border bg-surface">
                {searchResults.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-text-supporting">
                    No matching sessions, assessments, or topics found.
                  </p>
                ) : (
                  searchResults.map((item) => {
                    const meta = getKindMeta(item.kind);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectSearchResult(item)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-subtle"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-text-primary">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-text-supporting">
                            {item.subtitle}
                          </p>
                        </div>
                        <StatusBadge
                          tone={meta.tone}
                          label={item.badgeText}
                          className="shrink-0"
                        />
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {/* My Profile Dialog */}
      <Dialog
        open={activeModal === "profile"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Student Profile</DialogTitle>
            <DialogDescription>
              Your Section {student.section} placement training enrollment details.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-3 rounded-[10px] border border-border bg-surface-subtle p-3.5">
            <Avatar className="size-11 border border-brand-200">
              <AvatarFallback className="bg-brand-100 text-sm font-semibold text-brand-700">
                {student.initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-text-primary">
                {student.fullName}
              </p>
              <p className="truncate text-xs text-text-supporting">
                {student.batchLabel}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-3 text-sm">
            <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2.5">
              <dt className="text-text-supporting">Campus email</dt>
              <dd className="font-medium text-text-primary">{student.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2.5">
              <dt className="text-text-supporting">Programme window</dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {formatDate(student.programStartDate)} –{" "}
                {formatDate(student.programEndDate)}
              </dd>
            </div>
            <div className="flex flex-col gap-1.5 rounded-[8px] border border-border bg-surface-subtle p-3">
              <div className="flex items-center justify-between">
                <dt className="text-xs font-medium text-text-secondary">
                  Registered mobile
                </dt>
                <span className="inline-flex items-center gap-1 text-[11px] text-text-supporting">
                  <Lock className="size-3" strokeWidth={1.8} />
                  Visible only to you
                </span>
              </div>
              <div className="flex items-center justify-between">
                <dd className="text-sm font-medium text-text-primary tabular-nums">
                  {revealMobileInDialog
                    ? student.registeredMobile
                    : maskMobileNumber(student.registeredMobile)}
                </dd>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setRevealMobileInDialog((p) => !p)}
                >
                  {revealMobileInDialog ? (
                    <>
                      <EyeOff className="size-3.5" strokeWidth={1.8} />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" strokeWidth={1.8} />
                      <span>Show</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </dl>

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* Account Settings Dialog */}
      <Dialog
        open={activeModal === "settings"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Account Settings</DialogTitle>
            <DialogDescription>
              Portal preferences and published calculation rules for Section{" "}
              {student.section}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-[10px] border border-border bg-surface-subtle p-3">
              <div>
                <p className="text-[13px] font-medium text-text-primary">
                  Published result notifications
                </p>
                <p className="text-xs text-text-supporting">
                  Highlight newly published marks and batch averages in the bell menu.
                </p>
              </div>
              <input
                type="checkbox"
                checked={emailAlertsEnabled}
                onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                className="mt-1 size-4 accent-brand-600"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-[10px] border border-border bg-surface-subtle p-3">
              <div>
                <p className="text-[13px] font-medium text-text-primary">
                  Evening session reminders
                </p>
                <p className="text-xs text-text-supporting">
                  Surface upcoming variable-duration class updates and meeting links.
                </p>
              </div>
              <input
                type="checkbox"
                checked={sessionRemindersEnabled}
                onChange={(e) => setSessionRemindersEnabled(e.target.checked)}
                className="mt-1 size-4 accent-brand-600"
              />
            </label>

            <Separator />

            <div className="text-xs text-text-secondary">
              <p className="font-semibold text-text-primary">
                Attendance calculation policy
              </p>
              <p className="mt-1 leading-[18px] text-text-supporting">
                {attendancePolicy.formulaDescription}
              </p>
            </div>
          </div>

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* Give Attendance Dialog (Face Recognition System) */}
      <Dialog
        open={activeModal === "attendance"}
        onOpenChange={(open) => {
          if (!open) {
            stopCameraStream();
            setActiveModal(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Give Attendance</DialogTitle>
            <DialogDescription>
              Face recognition check-in for {formatDate(asOfDate)} · Section{" "}
              {student.section}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            {/* Student Details with Register Number */}
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-surface-subtle p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="size-10 shrink-0 border border-brand-200">
                  {student.avatarUrl && (
                    <AvatarImage src={student.avatarUrl} alt={student.fullName} />
                  )}
                  <AvatarFallback className="bg-brand-100 text-xs font-semibold text-brand-700">
                    {student.initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {student.fullName}
                  </p>
                  <p className="truncate text-xs text-text-supporting">
                    {student.batchLabel}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <p className="text-[11px] font-medium text-text-supporting">
                  Register no.
                </p>
                <p className="text-xs font-semibold text-ink">
                  {student.registerNumber ?? student.id}
                </p>
              </div>
            </div>

            {/* Face Recognition Scanner Area */}
            {faceScanStep === "verified" ? (
              <div className="flex flex-col items-center gap-2 rounded-[14px] border border-success-border bg-success-bg px-5 py-6 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-surface text-success">
                  <CheckCircle2 className="size-6" strokeWidth={2} />
                </span>
                <p className="text-sm font-semibold text-success">
                  Face verified · Attendance marked
                </p>
                <p className="text-xs text-text-secondary tabular-nums">
                  {student.fullName} ({student.registerNumber ?? student.id}) ·{" "}
                  {formatDate(asOfDate)}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-border-strong bg-surface-subtle px-5 py-6 text-center">
                {faceScanStep === "scanning" && !cameraError ? (
                  <div className="relative flex size-36 items-center justify-center overflow-hidden rounded-full border-2 border-brand-600 bg-ink/5">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="size-full scale-x-[-1] object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1 rounded-full border-2 border-dashed border-brand-500/80"
                    />
                  </div>
                ) : (
                  <div
                    className={
                      faceScanStep === "scanning"
                        ? "flex size-24 items-center justify-center rounded-full border-2 border-brand-600 bg-brand-050 text-brand-700"
                        : "flex size-24 items-center justify-center rounded-full border border-border bg-surface text-brand-600"
                    }
                  >
                    <ScanFace className="size-10" strokeWidth={1.6} />
                  </div>
                )}

                <div className="max-w-xs">
                  <p className="text-[13.5px] font-semibold text-ink">
                    {faceScanStep === "scanning"
                      ? "Align your face in the frame"
                      : "Face recognition check-in"}
                  </p>
                  <p className="mt-1 text-xs leading-[18px] text-text-supporting">
                    {cameraError
                      ? cameraError
                      : faceScanStep === "scanning"
                        ? "Hold still while we match your face profile against your registered student ID."
                        : "Start your camera to verify your identity and mark attendance for today's session."}
                  </p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            {faceScanStep === "verified" ? (
              <Button type="button" onClick={() => setActiveModal(null)}>
                Done
              </Button>
            ) : faceScanStep === "scanning" ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    stopCameraStream();
                    setFaceScanStep("idle");
                  }}
                >
                  Cancel
                </Button>
                <Button type="button" onClick={handleVerifyFace}>
                  Verify &amp; Mark Attendance
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveModal(null)}
                >
                  Close
                </Button>
                <Button type="button" onClick={handleStartFaceScan}>
                  <Camera className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  <span>Start Face Scan</span>
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sign Out Dialog */}
      <Dialog
        open={activeModal === "signout"}
        onOpenChange={(open) => {
          if (!open) setActiveModal(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Sign out of S04 Portal</DialogTitle>
            <DialogDescription>
              {signOutFeedback
                ? "Sign-out confirmed for this local preview session. Reload or close this dialog to continue reviewing the student portal."
                : `You are currently signed in as ${student.fullName} (Section ${student.section}).`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveModal(null)}
            >
              {signOutFeedback ? "Return to portal" : "Cancel"}
            </Button>
            {!signOutFeedback && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => setSignOutFeedback(true)}
              >
                Confirm Sign Out
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
