import { NextRequest, NextResponse } from 'next/server';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';

interface CoWatchBurst {
  id: string;
  emoji: string;
  fromPeer: string;
  at: number;
}

interface CoWatchChatMsg {
  id: string;
  sender: string;
  text: string;
  at: number;
}

export interface CoWatchCustomVideo {
  id: string;
  videoUrl: string;
  coverUrl?: string;
  caption: string;
  authorName?: string;
  creatorUsername?: string;
  duration?: number;
}

export interface CoWatchPoll {
  id: string;
  question: string;
  options: Array<{ id: string; label: string; votes: number }>;
  voterChoices: Record<string, string>;
  createdBy: string;
  createdAt: number;
}

interface CoWatchRoom {
  room: string;
  title?: string;
  isPrivate?: boolean;
  videoId: string;
  customVideo?: CoWatchCustomVideo | null;
  isPlaying: boolean;
  currentTime: number;
  updatedBy: string;
  updatedAt: number;
  peers: Record<string, number>;
  bursts: CoWatchBurst[];
  messages: CoWatchChatMsg[];
  polls: CoWatchPoll[];
}

const g = globalThis as any;
const ROOMS_FILE = join(tmpdir(), 'vibeloop-cowatch-rooms.json');

function getRoomsMap(): Map<string, CoWatchRoom> {
  if (!g.__vlCoWatchRooms) {
    const map = new Map<string, CoWatchRoom>();
    try {
      if (existsSync(ROOMS_FILE)) {
        const parsed = JSON.parse(readFileSync(ROOMS_FILE, 'utf8'));
        if (Array.isArray(parsed)) {
          for (const r of parsed) {
            if (r?.room) {
              map.set(String(r.room), {
                ...r,
                messages: Array.isArray(r.messages) ? r.messages : [],
                bursts: Array.isArray(r.bursts) ? r.bursts : [],
                polls: Array.isArray(r.polls) ? r.polls : [],
                peers: r.peers && typeof r.peers === 'object' ? r.peers : {},
              });
            }
          }
        }
      }
    } catch {}
    g.__vlCoWatchRooms = map;
  }
  return g.__vlCoWatchRooms as Map<string, CoWatchRoom>;
}

function saveRoomsMap(map: Map<string, CoWatchRoom>) {
  try {
    mkdirSync(tmpdir(), { recursive: true });
    writeFileSync(ROOMS_FILE, JSON.stringify(Array.from(map.values()).slice(-80)), 'utf8');
  } catch {}
}

function pruneRoom(room: CoWatchRoom) {
  const now = Date.now();
  for (const [peerId, seenAt] of Object.entries(room.peers)) {
    if (now - seenAt > 18_000) delete room.peers[peerId];
  }
  room.bursts = (room.bursts || []).filter((b) => now - b.at < 12_000).slice(-24);
  room.messages = (room.messages || []).slice(-80);
  room.polls = (room.polls || []).slice(-6);
}

function serializePolls(polls: CoWatchPoll[], peer: string) {
  return (polls || []).map((p) => ({
    id: p.id,
    question: p.question,
    options: p.options,
    myVoteOptionId: p.voterChoices?.[peer] || null,
    totalVotes: p.options.reduce((acc, o) => acc + Number(o.votes || 0), 0),
    createdBy: p.createdBy,
    createdAt: p.createdAt,
  }));
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const map = getRoomsMap();

  if (sp.get('list') === '1') {
    const rooms = Array.from(map.values())
      .filter((r) => !r.isPrivate)
      .map((r) => {
        pruneRoom(r);
        return {
          room: r.room,
          title: r.title || `Room #${r.room}`,
          videoId: r.videoId,
          customVideo: r.customVideo || null,
          isPlaying: r.isPlaying,
          viewersCount: Math.max(1, Object.keys(r.peers).length),
          updatedAt: r.updatedAt,
        };
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 20);
    return NextResponse.json({ ok: true, rooms });
  }

  const roomCode = String(sp.get('room') || '').trim().toUpperCase().slice(0, 24);
  const peer = String(sp.get('peer') || 'guest').trim().slice(0, 48);
  const videoId = String(sp.get('videoId') || '').trim();
  const t = Number(sp.get('t') || 0);

  if (!roomCode) {
    return NextResponse.json({ error: 'Missing room code' }, { status: 400 });
  }

  const now = Date.now();
  let room = map.get(roomCode);
  if (!room) {
    room = {
      room: roomCode,
      videoId,
      customVideo: null,
      isPlaying: true,
      currentTime: Number.isFinite(t) ? t : 0,
      updatedBy: peer,
      updatedAt: now,
      peers: { [peer]: now },
      bursts: [],
      messages: [],
      polls: [],
    };
    map.set(roomCode, room);
  } else {
    room.peers[peer] = now;
    if (!room.videoId && videoId) room.videoId = videoId;
  }
  pruneRoom(room);
  saveRoomsMap(map);

  return NextResponse.json({
    ok: true,
    room: room.room,
    title: room.title || `Room #${room.room}`,
    isPrivate: Boolean(room.isPrivate),
    videoId: room.videoId,
    customVideo: room.customVideo || null,
    isPlaying: room.isPlaying,
    currentTime: room.currentTime,
    updatedBy: room.updatedBy,
    updatedAt: room.updatedAt,
    viewersCount: Math.max(1, Object.keys(room.peers).length),
    bursts: room.bursts,
    messages: room.messages || [],
    polls: serializePolls(room.polls || [], peer),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const roomCode = String(body.room || '').trim().toUpperCase().slice(0, 24);
  const peer = String(body.peer || 'guest').trim().slice(0, 48);
  const action = String(body.action || 'sync_state');

  if (!roomCode) {
    return NextResponse.json({ error: 'Missing room code' }, { status: 400 });
  }

  const map = getRoomsMap();
  const now = Date.now();
  let room = map.get(roomCode);
  if (!room) {
    room = {
      room: roomCode,
      title: body.title ? String(body.title).slice(0, 72) : undefined,
      isPrivate: Boolean(body.isPrivate),
      videoId: String(body.videoId || ''),
      customVideo: null,
      isPlaying: body.isPlaying !== false,
      currentTime: Number(body.currentTime || 0),
      updatedBy: peer,
      updatedAt: now,
      peers: { [peer]: now },
      bursts: [],
      messages: [],
      polls: [],
    };
    map.set(roomCode, room);
  } else {
    room.peers[peer] = now;
    if (body.title) room.title = String(body.title).slice(0, 72);
    if (typeof body.isPrivate === 'boolean') room.isPrivate = body.isPrivate;
  }

  if (action === 'burst') {
    const emoji = String(body.emoji || '🔥').slice(0, 8);
    room.bursts.push({
      id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      fromPeer: peer,
      at: now,
    });
  } else if (action === 'chat') {
    const text = String(body.text || '').trim().slice(0, 280);
    const sender = String(body.sender || 'Guest').trim().slice(0, 32);
    if (text) {
      room.messages = room.messages || [];
      room.messages.push({
        id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        text,
        at: now,
      });
    }
  } else if (action === 'create_poll') {
    const question = String(body.question || '').trim().slice(0, 120);
    const rawOptions: string[] = Array.isArray(body.options)
      ? body.options.map((o: any) => String(o || '').trim().slice(0, 48)).filter(Boolean).slice(0, 4)
      : [];
    if (question && rawOptions.length >= 2) {
      room.polls = room.polls || [];
      room.polls.push({
        id: `poll-${now.toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        question,
        options: rawOptions.map((label, idx) => ({
          id: `opt-${idx}`,
          label,
          votes: 0,
        })),
        voterChoices: {},
        createdBy: String(body.sender || 'Host').trim().slice(0, 32),
        createdAt: now,
      });
    }
  } else if (action === 'vote_poll') {
    const pollId = String(body.pollId || '').trim();
    const optionId = String(body.optionId || '').trim();
    const poll = (room.polls || []).find((p) => p.id === pollId);
    if (poll && poll.options.some((o) => o.id === optionId)) {
      const prevOptId = poll.voterChoices[peer];
      if (prevOptId !== optionId) {
        if (prevOptId) {
          const prevOpt = poll.options.find((o) => o.id === prevOptId);
          if (prevOpt && prevOpt.votes > 0) prevOpt.votes -= 1;
        }
        const nextOpt = poll.options.find((o) => o.id === optionId);
        if (nextOpt) nextOpt.votes += 1;
        poll.voterChoices[peer] = optionId;
      }
    }
  } else {
    if (body.videoId) room.videoId = String(body.videoId);
    if (body.customVideo && typeof body.customVideo === 'object' && body.customVideo.videoUrl) {
      room.customVideo = {
        id: String(body.customVideo.id || body.videoId || `yt-party-${now.toString(36)}`),
        videoUrl: String(body.customVideo.videoUrl),
        coverUrl: body.customVideo.coverUrl ? String(body.customVideo.coverUrl) : undefined,
        caption: String(body.customVideo.caption || 'YouTube Watch Party').slice(0, 180),
        authorName: body.customVideo.authorName ? String(body.customVideo.authorName).slice(0, 60) : undefined,
        creatorUsername: body.customVideo.creatorUsername
          ? String(body.customVideo.creatorUsername).slice(0, 40)
          : undefined,
        duration: Number(body.customVideo.duration || 600),
      };
    } else if (body.clearCustomVideo) {
      room.customVideo = null;
    }
    if (typeof body.isPlaying === 'boolean') room.isPlaying = body.isPlaying;
    if (typeof body.currentTime === 'number' && Number.isFinite(body.currentTime)) {
      room.currentTime = Math.max(0, body.currentTime);
    }
    room.updatedBy = peer;
    room.updatedAt = now;
  }

  pruneRoom(room);
  saveRoomsMap(map);

  return NextResponse.json({
    ok: true,
    room: room.room,
    title: room.title || `Room #${room.room}`,
    isPrivate: Boolean(room.isPrivate),
    videoId: room.videoId,
    customVideo: room.customVideo || null,
    isPlaying: room.isPlaying,
    currentTime: room.currentTime,
    updatedBy: room.updatedBy,
    updatedAt: room.updatedAt,
    viewersCount: Math.max(1, Object.keys(room.peers).length),
    bursts: room.bursts,
    messages: room.messages || [],
    polls: serializePolls(room.polls || [], peer),
  });
}
