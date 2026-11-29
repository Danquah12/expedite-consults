import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ConnectLnStore } from "./types";

const DATA_FILENAME = "connectln-social.json";

function createSeedData(): ConnectLnStore {
  return {
    currentUserHandle: "alexmorgan",
    users: {
      alexmorgan: {
        handle: "alexmorgan",
        name: "Alex Morgan",
        bio: "Building neural interfaces & spatial compute tools. Hardware tinkerer, espresso enthusiast, and open-web builder. 🧠💻",
        location: "San Francisco, CA",
        website: "alexmorgan.dev",
        joined: "March 2021",
        verified: true,
        followersCount: 14200,
        followingCount: 384,
        isFollowing: false,
        avatarVariant: "alex",
      },
      maya_creative: {
        handle: "maya_creative",
        name: "Maya Chen",
        bio: "Principal Product Designer crafting calm digital interfaces & scalable design systems. ✨",
        location: "New York, NY",
        website: "mayachen.design",
        joined: "July 2020",
        verified: true,
        followersCount: 28400,
        followingCount: 412,
        isFollowing: false,
        isSuggested: true,
        avatarVariant: "maya",
      },
      john_alex: {
        handle: "john_alex",
        name: "John Miller",
        bio: "Full-stack engineer, open-source contributor, and weekend trail runner.",
        location: "Austin, TX",
        website: "johnmiller.dev",
        joined: "January 2022",
        verified: false,
        followersCount: 3120,
        followingCount: 198,
        isFollowing: false,
        isSuggested: true,
        avatarVariant: "john",
      },
      sarah_jenkins: {
        handle: "sarah_jenkins",
        name: "Sarah Jenkins",
        bio: "AI Research Lead & HCI explorer. Writing about low-latency edge models and human-machine ergonomics.",
        location: "Seattle, WA",
        website: "sarahjenkins.ai",
        joined: "September 2019",
        verified: true,
        followersCount: 19500,
        followingCount: 520,
        isFollowing: true,
        avatarVariant: "sarah",
      },
      elena_rodriguez: {
        handle: "elena_rodriguez",
        name: "Elena Rodriguez",
        bio: "Design Technologist & Digital Nomad working across timezones. Currently in Lisbon 🇵🇹",
        location: "Lisbon / Remote",
        website: "elenarodriguez.co",
        joined: "May 2021",
        verified: true,
        followersCount: 9840,
        followingCount: 340,
        isFollowing: true,
        avatarVariant: "elena",
      },
      alex_chen: {
        handle: "alex_chen",
        name: "Alex Chen",
        bio: "Systems architect & decentralized infra builder. Deep into zero-knowledge proofs & consensus.",
        location: "Singapore",
        website: "alexchen.xyz",
        joined: "November 2020",
        verified: false,
        followersCount: 7210,
        followingCount: 275,
        isFollowing: true,
        avatarVariant: "alexchen",
      },
      david_chen: {
        handle: "david_chen",
        name: "David Chen",
        bio: "Performance engineer benchmarking edge inference, WebGPU, and WebAssembly runtimes.",
        location: "Toronto, Canada",
        website: "davidchen.dev",
        joined: "February 2021",
        verified: true,
        followersCount: 11300,
        followingCount: 290,
        isFollowing: true,
        avatarVariant: "david",
      },
    },
    posts: [
      {
        id: "post-1",
        authorHandle: "alexmorgan",
        content:
          "Just got my hands on the new neural interface dev kit. The latency improvements are staggering compared to last year's model. Thinking about writing a full breakdown thread later this week. What specific aspects are you all most curious about? 🧠💻 #Innovation #TechNews",
        timeAgo: "2h",
        createdAt: "2026-11-26T16:40:00.000Z",
        media: "desk-setup",
        repliesCount: 42,
        repostsCount: 45,
        likesCount: 1240,
        liked: false,
        reposted: false,
        bookmarked: true,
        tags: ["#Innovation", "#TechNews"],
        replies: [
          {
            id: "reply-101",
            authorHandle: "david_chen",
            authorName: "David Chen",
            authorVerified: true,
            content:
              "Would love to see the latency stats across different workloads.",
            timeAgo: "1h",
            createdAt: "2026-11-26T17:10:00.000Z",
          },
          {
            id: "reply-102",
            authorHandle: "sarah_jenkins",
            authorName: "Sarah Jenkins",
            authorVerified: true,
            content:
              "Curious how the signal-to-noise ratio holds up under multi-channel streaming!",
            timeAgo: "45m",
            createdAt: "2026-11-26T17:55:00.000Z",
          },
        ],
      },
      {
        id: "post-2",
        authorHandle: "maya_creative",
        content:
          "Subtle micro-interactions should feel like physical momentum—never like waiting for an animation to finish. Here is how we cut perceived latency by 40% in our latest design system release. #UXDesign #Innovation",
        timeAgo: "3h",
        createdAt: "2026-11-26T15:30:00.000Z",
        media: "ux-system",
        repliesCount: 28,
        repostsCount: 64,
        likesCount: 892,
        liked: true,
        reposted: false,
        bookmarked: true,
        tags: ["#UXDesign", "#Innovation"],
        replies: [
          {
            id: "reply-201",
            authorHandle: "alexmorgan",
            authorName: "Alex Morgan",
            authorVerified: true,
            content:
              "Spring physics with zero overshoot is underrated for productivity tools.",
            timeAgo: "2h",
            createdAt: "2026-11-26T16:05:00.000Z",
          },
        ],
      },
      {
        id: "post-3",
        authorHandle: "elena_rodriguez",
        content:
          "Morning espresso overlooking the Tagus before a full day of async sprints. Balancing deep focus across three timezones gets way easier once you protect your first two hours. ☕🌍 Digital Nomad #Innovation",
        timeAgo: "4h",
        createdAt: "2026-11-26T14:20:00.000Z",
        media: "nomad-balcony",
        repliesCount: 19,
        repostsCount: 31,
        likesCount: 615,
        liked: false,
        reposted: false,
        bookmarked: false,
        tags: ["Digital Nomad", "#Innovation"],
        replies: [],
      },
      {
        id: "post-4",
        authorHandle: "alex_chen",
        content:
          "Layer-2 settlement finality just dipped below 400ms on our test cluster while keeping verification costs under a fraction of a cent. Institutional adoption follows UX, not hype. #CryptoTrends #Innovation",
        timeAgo: "6h",
        createdAt: "2026-11-26T12:15:00.000Z",
        repliesCount: 53,
        repostsCount: 88,
        likesCount: 1410,
        liked: false,
        reposted: true,
        bookmarked: false,
        tags: ["#CryptoTrends", "#Innovation"],
        replies: [],
      },
      {
        id: "post-5",
        authorHandle: "sarah_jenkins",
        content:
          "Ran local quantization benchmarks on 7B multimodal weights overnight—the memory bandwidth ceiling is officially the new CPU bottleneck. Full charts coming tomorrow! #Innovation #TechNews",
        timeAgo: "7h",
        createdAt: "2026-11-26T11:00:00.000Z",
        repliesCount: 34,
        repostsCount: 41,
        likesCount: 740,
        liked: false,
        reposted: false,
        bookmarked: false,
        tags: ["#Innovation", "#TechNews"],
        replies: [],
      },
      {
        id: "post-6",
        authorHandle: "david_chen",
        content:
          "PSA for anyone shipping interactive dashboards: virtualize long lists early and keep state updates localized. Smooth 120fps scrolling is still the ultimate UX moat. #UXDesign",
        timeAgo: "9h",
        createdAt: "2026-11-26T09:30:00.000Z",
        repliesCount: 16,
        repostsCount: 29,
        likesCount: 528,
        liked: false,
        reposted: false,
        bookmarked: false,
        tags: ["#UXDesign"],
        replies: [],
      },
      {
        id: "post-7",
        authorHandle: "john_alex",
        content:
          "Tested a solar-powered mesh router in a remote cabin setup this weekend. Zero drop-offs over 48 hours of continuous sync. Digital Nomad life just got an upgrade. 🌲📡 #CryptoTrends",
        timeAgo: "11h",
        createdAt: "2026-11-26T07:45:00.000Z",
        repliesCount: 11,
        repostsCount: 18,
        likesCount: 310,
        liked: false,
        reposted: false,
        bookmarked: false,
        tags: ["Digital Nomad", "#CryptoTrends"],
        replies: [],
      },
    ],
    notifications: [
      {
        id: "notif-1",
        type: "like",
        actorHandle: "sarah_jenkins",
        actorName: "Sarah Jenkins",
        actorVerified: true,
        text: "liked your post",
        quote: "Just got my hands on the new neural interface dev kit...",
        timeAgo: "2h ago",
        read: false,
        postId: "post-1",
      },
      {
        id: "notif-2",
        type: "follow",
        actorHandle: "elena_rodriguez",
        actorName: "Elena Rodriguez",
        actorVerified: true,
        text: "followed you",
        timeAgo: "5h ago",
        read: false,
      },
      {
        id: "notif-3",
        type: "repost",
        actorHandle: "alex_chen",
        actorName: "Alex Chen",
        actorVerified: false,
        text: "reposted your post",
        quote: "Just got my hands on the new neural interface dev kit...",
        timeAgo: "8h ago",
        read: true,
        postId: "post-1",
      },
      {
        id: "notif-4",
        type: "comment",
        actorHandle: "david_chen",
        actorName: "David Chen",
        actorVerified: true,
        text: "commented on your post",
        quote: "Would love to see the latency stats across different workloads.",
        timeAgo: "12h ago",
        read: true,
        postId: "post-1",
      },
      {
        id: "notif-5",
        type: "mention",
        actorHandle: "maya_creative",
        actorName: "Maya Chen",
        actorVerified: true,
        text: "mentioned you in a post",
        quote:
          "@alexmorgan have you tested the haptic feedback loop on that kit yet?",
        timeAgo: "1d ago",
        read: true,
        postId: "post-2",
      },
    ],
    threads: [
      {
        id: "thread-sarah",
        participantHandle: "sarah_jenkins",
        lastMessageTime: "10m",
        unread: true,
        messages: [
          {
            id: "msg-1",
            senderHandle: "sarah_jenkins",
            text: "Hey Alex! Just saw your post on the neural interface dev kit. Are you seeing sub-8ms roundtrip on the USB-C bridge?",
            timeAgo: "18m",
            createdAt: "2026-11-26T18:22:00.000Z",
          },
          {
            id: "msg-2",
            senderHandle: "alexmorgan",
            text: "Yep! Averaging 6.4ms under continuous sampling so far.",
            timeAgo: "14m",
            createdAt: "2026-11-26T18:26:00.000Z",
          },
          {
            id: "msg-3",
            senderHandle: "sarah_jenkins",
            text: "That is wild. Definitely include the jitter distribution chart in your breakdown thread!",
            timeAgo: "10m",
            createdAt: "2026-11-26T18:30:00.000Z",
          },
        ],
      },
      {
        id: "thread-elena",
        participantHandle: "elena_rodriguez",
        lastMessageTime: "1h",
        unread: false,
        messages: [
          {
            id: "msg-4",
            senderHandle: "elena_rodriguez",
            text: "Thanks for the follow back! Let me know if you want to test our Lisbon co-working latency tool.",
            timeAgo: "1h",
            createdAt: "2026-11-26T17:15:00.000Z",
          },
        ],
      },
      {
        id: "thread-alexchen",
        participantHandle: "alex_chen",
        lastMessageTime: "3h",
        unread: false,
        messages: [
          {
            id: "msg-5",
            senderHandle: "alex_chen",
            text: "Shared your dev kit impressions with our hardware team—everyone is hyped for the deep dive.",
            timeAgo: "3h",
            createdAt: "2026-11-26T15:00:00.000Z",
          },
        ],
      },
      {
        id: "thread-david",
        participantHandle: "david_chen",
        lastMessageTime: "5h",
        unread: false,
        messages: [
          {
            id: "msg-6",
            senderHandle: "david_chen",
            text: "Can I send over a WebGPU benchmark harness to compare against your native driver numbers?",
            timeAgo: "5h",
            createdAt: "2026-11-26T13:10:00.000Z",
          },
        ],
      },
    ],
    trendingTopics: [
      {
        id: "trend-1",
        category: "Technology · Trending",
        topic: "#Innovation",
        postsLabel: "124K posts",
      },
      {
        id: "trend-2",
        category: "Design · Trending",
        topic: "#UXDesign",
        postsLabel: "89.2K posts",
      },
      {
        id: "trend-3",
        category: "Lifestyle · Trending",
        topic: "Digital Nomad",
        postsLabel: "45.1K posts",
      },
      {
        id: "trend-4",
        category: "Finance · Trending",
        topic: "#CryptoTrends",
        postsLabel: "210K posts",
      },
    ],
    settings: {
      emailNotifications: true,
      pushNotifications: true,
      privateAccount: false,
      readReceipts: true,
      compactFeed: false,
    },
  };
}

let cachedFilePath: string | null = null;

function resolveStoragePath(): string {
  if (cachedFilePath) return cachedFilePath;

  const workspaceDir = path.join(process.cwd(), ".data");
  const workspaceFile = path.join(workspaceDir, DATA_FILENAME);

  try {
    fs.mkdirSync(workspaceDir, { recursive: true });
    fs.accessSync(workspaceDir, fs.constants.W_OK);
    cachedFilePath = workspaceFile;
    return cachedFilePath;
  } catch {
    const tmpFile = path.join(os.tmpdir(), DATA_FILENAME);
    cachedFilePath = tmpFile;
    return cachedFilePath;
  }
}

export function readStore(): ConnectLnStore {
  const filePath = resolveStoragePath();
  try {
    if (!fs.existsSync(filePath)) {
      const seed = createSeedData();
      fs.writeFileSync(filePath, JSON.stringify(seed, null, 2), "utf8");
      return seed;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as ConnectLnStore;
    if (!parsed || !parsed.users || !parsed.posts) {
      throw new Error("Invalid store shape");
    }
    return parsed;
  } catch {
    const seed = createSeedData();
    try {
      fs.writeFileSync(filePath, JSON.stringify(seed, null, 2), "utf8");
    } catch {
      // Fall back to in-memory seed if write fails
    }
    return seed;
  }
}

export function writeStore(store: ConnectLnStore): void {
  const filePath = resolveStoragePath();
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf8");
  } catch {
    const tmpFallback = path.join(os.tmpdir(), DATA_FILENAME);
    cachedFilePath = tmpFallback;
    fs.writeFileSync(tmpFallback, JSON.stringify(store, null, 2), "utf8");
  }
}

export function getUnreadNotificationCount(store: ConnectLnStore): number {
  return store.notifications.filter((n) => !n.read).length;
}
