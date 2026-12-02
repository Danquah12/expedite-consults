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

interface CoWatchRoom {
  room: string;
  videoId: string;
  isPlaying: boolean;
  currentTime: number;
  updatedBy: string;
  updatedAt: number;
  peers: Record<string, number>;
  bursts: CoWatchBurst[];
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
            if (r?.room) map.set(String(r.room), r);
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
  room.bursts = room.bursts.filter((b) => now - b.at < 12_000).slice(-24);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const roomCode = String(sp.get('room') || '').trim().toUpperCase().slice(0, 24);
  const peer = String(sp.get('peer') || 'guest').trim().slice(0, 48);
  const videoId = String(sp.get('videoId') || '').trim();
  const t = Number(sp.get('t') || 0);

  if (!roomCode) {
    return NextResponse.json({ error: 'Missing room code' }, { status: 400 });
  }

  const map = getRoomsMap();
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
    videoId: room.videoId,
    isPlaying: room.isPlaying,
    currentTime: room.currentTime,
    updatedBy: room.updatedBy,
    updatedAt: room.updatedAt,
    viewersCount: Math.max(1, Object.keys(room.peers).length),
    bursts: room.bursts,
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
      videoId: String(body.videoId || ''),
      isPlaying: body.isPlaying !== false,
      currentTime: Number(body.currentTime || 0),
      updatedBy: peer,
      updatedAt: now,
      peers: { [peer]: now },
      bursts: [],
    };
    map.set(roomCode, room);
  } else {
    room.peers[peer] = now;
  }

  if (action === 'burst') {
    const emoji = String(body.emoji || '🔥').slice(0, 8);
    room.bursts.push({
      id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      fromPeer: peer,
      at: now,
    });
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
    videoId: room.videoId,
    isPlaying: room.isPlaying,
    currentTime: room.currentTime,
    updatedBy: room.updatedBy,
    updatedAt: room.updatedAt,
    viewersCount: Math.max(1, Object.keys(room.peers).length),
    bursts: room.bursts,
  });
}
