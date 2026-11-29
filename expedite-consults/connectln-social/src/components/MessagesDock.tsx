"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Send,
  SquarePen,
} from "lucide-react";
import { useConnectLn } from "./ConnectLnContext";
import { UserAvatar, VerifiedBadge } from "./ConnectLnArtwork";

const QUICK_CONTACTS = [
  "sarah_jenkins",
  "elena_rodriguez",
  "alex_chen",
  "david_chen",
];

export function MessagesDock() {
  const {
    users,
    threads,
    currentUserHandle,
    dockOpen,
    setDockOpen,
    activeDockHandle,
    openDockThread,
    sendMessage,
  } = useConnectLn();

  const [selectedHandle, setSelectedHandle] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const effectiveHandle = selectedHandle ?? activeDockHandle;
  const activeThread = threads.find(
    (t) => t.participantHandle === effectiveHandle
  );
  const activeUser = effectiveHandle ? users[effectiveHandle] : null;
  const unreadThreadsCount = threads.filter((t) => t.unread).length;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveHandle || !draft.trim() || sending) return;
    setSending(true);
    const ok = await sendMessage(effectiveHandle, draft.trim());
    setSending(false);
    if (ok) setDraft("");
  }

  return (
    <div className="fixed bottom-0 right-5 z-40 hidden sm:block w-[330px]">
      <div className="overflow-hidden rounded-t-2xl border border-b-0 border-[#E5E7EB] bg-white shadow-[0_-4px_24px_rgba(15,23,42,0.08)]">
        {/* Dock Header Bar */}
        <div
          onClick={() => setDockOpen(!dockOpen)}
          className="flex cursor-pointer items-center justify-between px-4 py-3 hover:bg-[#F8FAFC] transition"
        >
          <div className="flex items-center gap-2">
            {dockOpen && effectiveHandle ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedHandle(null);
                  openDockThread("");
                }}
                aria-label="Back to messages list"
                className="flex h-6 w-6 items-center justify-center rounded-full text-[#475569] hover:bg-[#E2E8F0]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : null}
            <span className="text-[15px] font-bold text-[#0F172A]">
              {dockOpen && activeUser ? activeUser.name : "Messages"}
            </span>
            {unreadThreadsCount > 0 && (!dockOpen || !activeUser) && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2563EB] px-1.5 text-[11px] font-bold text-white">
                {unreadThreadsCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[#475569]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedHandle(null);
                void openDockThread("");
              }}
              aria-label="New message"
              className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-[#EFF6FF] hover:text-[#2563EB]"
            >
              <SquarePen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDockOpen(!dockOpen);
              }}
              aria-label={dockOpen ? "Collapse messages" : "Expand messages"}
              className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-[#EFF6FF] hover:text-[#2563EB]"
            >
              {dockOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Expanded Dock Body */}
        {dockOpen && (
          <div className="border-t border-[#E5E7EB]">
            {!activeUser ? (
              <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F1F5F9]">
                {QUICK_CONTACTS.map((handle) => {
                  const person = users[handle];
                  if (!person) return null;
                  const thread = threads.find(
                    (t) => t.participantHandle === handle
                  );
                  const lastMsg =
                    thread?.messages[thread.messages.length - 1]?.text ??
                    "Start a conversation...";
                  return (
                    <button
                      key={handle}
                      type="button"
                      onClick={() => {
                        setSelectedHandle(handle);
                        void openDockThread(handle);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[#F8FAFC]"
                    >
                      <UserAvatar
                        variant={person.avatarVariant}
                        name={person.name}
                        size={38}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1 truncate text-sm font-semibold text-[#0F172A]">
                            {person.name}
                            {person.verified && <VerifiedBadge size={13} />}
                          </span>
                          <span className="text-[11px] text-[#94A3B8]">
                            {thread?.lastMessageTime ?? ""}
                          </span>
                        </div>
                        <p className="truncate text-xs text-[#64748B]">
                          {lastMsg}
                        </p>
                      </div>
                      {thread?.unread && (
                        <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-[340px] flex-col">
                <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#F8FAFC] p-3">
                  {(activeThread?.messages ?? []).map((msg) => {
                    const isMe = msg.senderHandle === currentUserHandle;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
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
                  className="flex items-center gap-2 border-t border-[#E5E7EB] bg-white p-2.5"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activeUser.name}...`}
                    className="flex-1 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    aria-label="Send message"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2563EB] text-white transition hover:bg-[#1D4ED8] disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
