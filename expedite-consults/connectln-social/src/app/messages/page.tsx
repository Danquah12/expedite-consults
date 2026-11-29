"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Send } from "lucide-react";
import { useConnectLn } from "@/components/ConnectLnContext";
import { UserAvatar, VerifiedBadge } from "@/components/ConnectLnArtwork";

export default function MessagesPage() {
  const {
    threads,
    users,
    currentUserHandle,
    sendMessage,
    markThreadRead,
  } = useConnectLn();

  const [selectedHandle, setSelectedHandle] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!selectedHandle && threads.length > 0) {
      setSelectedHandle(threads[0].participantHandle);
    }
  }, [threads, selectedHandle]);

  const filteredThreads = threads.filter((thread) => {
    const person = users[thread.participantHandle];
    if (!person) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      person.name.toLowerCase().includes(q) ||
      person.handle.toLowerCase().includes(q)
    );
  });

  const activeThread = threads.find(
    (t) => t.participantHandle === selectedHandle
  );
  const activePerson = selectedHandle ? users[selectedHandle] : null;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedHandle || !draft.trim() || sending) return;
    setSending(true);
    const ok = await sendMessage(selectedHandle, draft.trim());
    setSending(false);
    if (ok) setDraft("");
  }

  return (
    <div className="flex h-[calc(100vh-52px)] md:h-screen flex-col">
      {/* Header */}
      <div className="border-b border-[#E5E7EB] px-4 py-3.5">
        <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
          Messages
        </h1>
      </div>

      <div className="grid flex-1 min-h-0 grid-cols-1 sm:grid-cols-[240px_1fr]">
        {/* Conversation List */}
        <div className="border-b sm:border-b-0 sm:border-r border-[#E5E7EB] flex flex-col min-h-0">
          <div className="p-3 border-b border-[#F1F5F9]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search DMs..."
                className="w-full rounded-full border border-[#E5E7EB] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
            {filteredThreads.map((thread) => {
              const person = users[thread.participantHandle];
              if (!person) return null;
              const isSelected = thread.participantHandle === selectedHandle;
              const lastMsg =
                thread.messages[thread.messages.length - 1]?.text ?? "";
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setSelectedHandle(thread.participantHandle);
                    if (thread.unread) {
                      void markThreadRead(thread.participantHandle);
                    }
                  }}
                  className={`flex w-full items-center gap-2.5 px-3 py-3 text-left transition ${
                    isSelected
                      ? "bg-[#EFF6FF]"
                      : "hover:bg-[#F8FAFC]"
                  }`}
                >
                  <UserAvatar
                    variant={person.avatarVariant}
                    name={person.name}
                    size={38}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1 truncate text-xs font-bold text-[#0F172A]">
                        {person.name}
                        {person.verified && <VerifiedBadge size={12} />}
                      </span>
                      <span className="text-[10px] text-[#94A3B8]">
                        {thread.lastMessageTime}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#64748B]">
                      {lastMsg}
                    </p>
                  </div>
                  {thread.unread && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Thread */}
        <div className="flex flex-col min-h-0 bg-[#F8FAFC]/50">
          {activePerson ? (
            <>
              <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-4 py-3">
                <Link
                  href={`/profile/${activePerson.handle}`}
                  className="flex items-center gap-2.5"
                >
                  <UserAvatar
                    variant={activePerson.avatarVariant}
                    name={activePerson.name}
                    size={36}
                  />
                  <div>
                    <div className="flex items-center gap-1 text-sm font-bold text-[#0F172A]">
                      {activePerson.name}
                      {activePerson.verified && <VerifiedBadge size={13} />}
                    </div>
                    <p className="text-xs text-[#64748B]">
                      @{activePerson.handle}
                    </p>
                  </div>
                </Link>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {(activeThread?.messages ?? []).map((msg) => {
                  const isMe = msg.senderHandle === currentUserHandle;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isMe
                            ? "rounded-br-sm bg-[#2563EB] text-white"
                            : "rounded-bl-sm border border-[#E5E7EB] bg-white text-[#0F172A]"
                        }`}
                      >
                        <p>{msg.text}</p>
                        <span
                          className={`mt-1 block text-[10px] ${
                            isMe ? "text-blue-100" : "text-[#94A3B8]"
                          }`}
                        >
                          {msg.timeAgo}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-[#E5E7EB] bg-white p-3"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Start a new message to ${activePerson.name}...`}
                  className="flex-1 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2563EB] text-white transition hover:bg-[#1D4ED8] disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-[#64748B]">
              Select a conversation to start chatting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
