"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  Compass,
  Home,
  Mail,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";
import { useConnectLn } from "./ConnectLnContext";
import { UserAvatar, VerifiedBadge, ConnectLnLogo } from "./ConnectLnArtwork";
import { PostComposer } from "./PostComposer";
import { MessagesDock } from "./MessagesDock";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    users,
    unreadCount,
    trendingTopics,
    toggleFollow,
    composerOpen,
    openComposer,
    closeComposer,
  } = useConnectLn();

  const [searchQuery, setSearchQuery] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const suggestedUsers = [users["maya_creative"], users["john_alex"]].filter(
    Boolean
  );

  const navItems = [
    { label: "Home", href: "/", icon: Home, badge: 0 },
    { label: "Discover", href: "/discover", icon: Compass, badge: 0 },
    {
      label: "Notifications",
      href: "/notifications",
      icon: Bell,
      badge: unreadCount,
    },
    { label: "Messages", href: "/messages", icon: Mail, badge: 0 },
    { label: "Bookmarks", href: "/bookmarks", icon: Bookmark, badge: 0 },
    {
      label: "Profile",
      href: "/profile/alexmorgan",
      icon: User,
      badge: 0,
    },
    { label: "Settings", href: "/settings", icon: Settings, badge: 0 },
  ];

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      router.push("/discover");
      return;
    }
    router.push(`/discover?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E7EB] bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <ConnectLnLogo size={28} />
          <span className="text-base font-bold tracking-tight">ConnectLn Social</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openComposer}
            className="flex items-center gap-1 rounded-full bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Post
          </button>
          <Link href="/notifications" className="relative p-1.5 text-[#475569]">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </Link>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1200px] justify-center">
        {/* Left Sidebar (240px) */}
        <aside className="hidden md:flex w-[240px] shrink-0 flex-col justify-between sticky top-0 h-screen px-4 py-5">
          <div>
            <Link
              href="/"
              className="mb-5 flex items-center gap-2.5 px-2.5 py-1.5"
            >
              <ConnectLnLogo size={32} />
              <span className="text-[18px] font-extrabold tracking-tight text-[#0F172A]">
                ConnectLn Social
              </span>
            </Link>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] transition ${
                      isActive
                        ? "bg-[#EFF6FF] font-bold text-[#2563EB]"
                        : "font-medium text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                    }`}
                  >
                    <span className="flex items-center gap-3.5">
                      <Icon
                        className={`h-[20px] w-[20px] ${
                          isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.badge > 0 && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#EF4444] px-1.5 text-[11px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={openComposer}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] py-3 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Create Post</span>
            </button>
          </div>

          {/* Bottom Profile Card */}
          <div className="relative">
            {profileMenuOpen && (
              <div className="absolute bottom-16 left-0 right-0 z-20 rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-lg">
                <Link
                  href="/profile/alexmorgan"
                  onClick={() => setProfileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  View Profile
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setProfileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  Account Settings
                </Link>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 rounded-2xl p-2 transition hover:bg-[#F8FAFC]">
              <Link
                href="/profile/alexmorgan"
                className="flex min-w-0 items-center gap-2.5"
              >
                <UserAvatar
                  variant={currentUser?.avatarVariant ?? "alex"}
                  name={currentUser?.name ?? "Alex Morgan"}
                  size={38}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 truncate text-sm font-bold text-[#0F172A]">
                    <span className="truncate">
                      {currentUser?.name ?? "Alex Morgan"}
                    </span>
                    <VerifiedBadge size={13} />
                  </div>
                  <p className="truncate text-xs text-[#64748B]">
                    @{currentUser?.handle ?? "alexmorgan"}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-label="Profile options"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#64748B] hover:bg-[#E2E8F0]"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Center Feed Column */}
        <main className="min-h-screen w-full max-w-[640px] border-x border-[#E5E7EB] bg-white pb-20 md:pb-10">
          {children}
        </main>

        {/* Right Sidebar (300px) */}
        <aside className="hidden lg:block w-[300px] shrink-0 sticky top-0 h-screen overflow-y-auto px-4 py-4 space-y-4">
          {/* Pill Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ConnectLn..."
              className="w-full rounded-full border border-[#E5E7EB] bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </form>

          {/* Trending Topics Card */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#0F172A]">
                Trending Topics
              </h2>
              <Link
                href="/discover"
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                See all
              </Link>
            </div>

            <div className="space-y-3">
              {trendingTopics.map((trend) => (
                <Link
                  key={trend.id}
                  href={`/discover?tag=${encodeURIComponent(trend.topic)}`}
                  className="block rounded-xl p-1.5 -mx-1.5 transition hover:bg-white"
                >
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {trend.category}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                    {trend.topic}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {trend.postsLabel}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          {/* Who to follow Card */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
            <h2 className="mb-3 text-[15px] font-bold text-[#0F172A]">
              Who to follow
            </h2>

            <div className="space-y-3.5">
              {suggestedUsers.map((person) => (
                <div
                  key={person.handle}
                  className="flex items-center justify-between gap-2"
                >
                  <Link
                    href={`/profile/${person.handle}`}
                    className="flex min-w-0 items-center gap-2.5"
                  >
                    <UserAvatar
                      variant={person.avatarVariant}
                      name={person.name}
                      size={38}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-sm font-bold text-[#0F172A]">
                        <span className="truncate">{person.name}</span>
                        {person.verified && <VerifiedBadge size={14} />}
                      </div>
                      <p className="truncate text-xs text-[#64748B]">
                        @{person.handle}
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => void toggleFollow(person.handle)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      person.isFollowing
                        ? "border border-[#E5E7EB] bg-white text-[#0F172A] hover:border-red-200 hover:bg-red-50 hover:text-[#EF4444]"
                        : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                    }`}
                  >
                    {person.isFollowing ? "Following" : "Follow"}
                  </button>
                </div>
              ))}
            </div>

            <Link
              href="/discover"
              className="mt-4 inline-block text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Show more
            </Link>
          </section>
        </aside>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#E5E7EB] bg-white py-2 md:hidden">
        {navItems.slice(0, 5).map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative p-2 ${
                isActive ? "text-[#2563EB]" : "text-[#64748B]"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.badge > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Floating Bottom-Right Messages Dock */}
      <MessagesDock />

      {/* Create Post Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-16 backdrop-blur-[2px]"
          onClick={closeComposer}
        >
          <div
            className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
              <h2 className="text-sm font-bold text-[#0F172A]">Create Post</h2>
              <button
                type="button"
                onClick={closeComposer}
                aria-label="Close composer modal"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PostComposer
              autoFocus
              compact
              onSuccess={closeComposer}
              placeholder="Share an insight, benchmark, or update..."
            />
          </div>
        </div>
      )}
    </div>
  );
}
