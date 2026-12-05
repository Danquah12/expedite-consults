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

interface CoWatchRoom {
  room: string;
  title?: string;
  videoId: string;
  isPlaying: boolean;
  currentTime: number;
  updatedBy: string;
  updatedAt: number;
  peers: Record<string, number>;
  bursts: CoWatchBurst[];
  messages: CoWatchChatMsg[];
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
    writeFileSync(ROOMS_FILE, JSON.stringify(Array.from(map.values()).slice(-60)), 'utf8');
  } catch {}
}

function pruneRoom(room: CoWatchRoom) {
  const now = Date.now();
  for (const [peerId, seenAt] of Object.entries(room.peers)) {
    if (now - seenAt > 18_000) delete room.peers[peerId];
  }
  room.bursts = (room.bursts || []).filter((b) => now - b.at < 12_000).slice(-24);
  room.messages = (room.messages || []).slice(-60);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const map = getRoomsMap();

  if (sp.get('list') === '1') {
    const rooms = Array.from(map.values())
      .map((r) => {
        pruneRoom(r);
        return {
          room: r.room,
          title: r.title || `Room #${r.room}`,
          videoId: r.videoId,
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
      isPlaying: true,
      currentTime: Number.isFinite(t) ? t : 0,
      updatedBy: peer,
      updatedAt: now,
      peers: { [peer]: now },
      bursts: [],
      messages: [],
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
    videoId: room.videoId,
    isPlaying: room.isPlaying,
    currentTime: room.currentTime,
    updatedBy: room.updatedBy,
    updatedAt: room.updatedAt,
    viewersCount: Math.max(1, Object.keys(room.peers).length),
    bursts: room.bursts,
    messages: room.messages || [],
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
      title: body.title ? String(body.title).slice(0, 60) : undefined,
      videoId: String(body.videoId || ''),
      isPlaying: body.isPlaying !== false,
      currentTime: Number(body.currentTime || 0),
      updatedBy: peer,
      updatedAt: now,
      peers: { [peer]: now },
      bursts: [],
      messages: [],
    };
    map.set(roomCode, room);
  } else {
    room.peers[peer] = now;
    if (body.title) room.title = String(body.title).slice(0, 60);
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
  } else {
    if (body.videoId) room.videoId = String(body.videoId);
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
    videoId: room.videoId,
    isPlaying: room.isPlaying,
    currentTime: room.currentTime,
    updatedBy: room.updatedBy,
    updatedAt: room.updatedAt,
    viewersCount: Math.max(1, Object.keys(room.peers).length),
    bursts: room.bursts,
    messages: room.messages || [],
  });
}
