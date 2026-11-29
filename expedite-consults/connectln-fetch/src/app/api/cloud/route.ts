import { NextRequest, NextResponse } from 'next/server';
import { formatTimestampNow, inferCategoryFromFilename } from '@/lib/format';
import { mutateDatabase, readDatabase } from '@/lib/storage';
import type { CloudFile, CloudFolder } from '@/lib/types';

export async function GET() {
  const db = await readDatabase();
  return NextResponse.json({ cloudFetch: db.cloudFetch });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: 'fetch_url' | 'create_folder';
      url?: string;
      name?: string;
    };

    if (body.action === 'create_folder') {
      const folderName = (body.name ?? '').trim();
      if (!folderName) {
        return NextResponse.json({ error: 'Folder name is required' }, { status: 400 });
      }

      const { db, result: folder } = await mutateDatabase((database) => {
        const newFolder: CloudFolder = {
          id: `cf-${Date.now().toString(36)}`,
          name: folderName,
          createdAt: formatTimestampNow(),
          status: 'ready',
          progress: 100,
          totalBytes: 0,
          sourceUrl: 'local://cloud-folder',
          files: [],
        };
        database.cloudFetch.folders.unshift(newFolder);
        return newFolder;
      });

      return NextResponse.json({ folder, cloudFetch: db.cloudFetch }, { status: 201 });
    }

    // Default: fetch_url (magnet or direct link)
    const rawUrl = (body.url ?? '').trim();
    if (!rawUrl) {
      return NextResponse.json({ error: 'Paste a magnet link or HTTP URL' }, { status: 400 });
    }

    let derivedFolderName = body.name?.trim() || '';
    let primaryFileName = '';
    if (rawUrl.startsWith('magnet:')) {
      const dnMatch = /[?&]dn=([^&]+)/i.exec(rawUrl);
      derivedFolderName =
        derivedFolderName ||
        (dnMatch ? decodeURIComponent(dnMatch[1]).replace(/\+/g, '_') : `Magnet_Pack_${Date.now().toString().slice(-4)}`);
      primaryFileName = `${derivedFolderName}.mkv`;
    } else {
      try {
        const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
        const tail = parsed.pathname.split('/').filter(Boolean).pop();
        primaryFileName = tail ? decodeURIComponent(tail) : `Cloud_Asset_${Date.now().toString().slice(-4)}.zip`;
        derivedFolderName =
          derivedFolderName ||
          primaryFileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_');
      } catch {
        derivedFolderName = derivedFolderName || `Cloud_Fetch_${Date.now().toString().slice(-4)}`;
        primaryFileName = `${derivedFolderName}.tar.gz`;
      }
    }

    const category = inferCategoryFromFilename(primaryFileName);
    const primarySize = 168 * 1024 * 1024; // ~168 MB so it fits nicely in 2.00 GB quota
    const checksumSize = 2048;
    const totalAdded = primarySize + checksumSize;

    const { db, result: outcome } = await mutateDatabase<{ error?: string; folder?: CloudFolder }>((database) => {
      if (database.cloudFetch.usedBytes + totalAdded > database.cloudFetch.quotaBytes) {
        return { error: 'ConnectLn Cloud Vault 2.00 GB quota exceeded — delete an existing folder first.' };
      }

      const fileType: CloudFile['type'] =
        category === 'Video'
          ? 'video'
          : category === 'Music'
            ? 'audio'
            : category === 'Compressed'
              ? 'archive'
              : category === 'Documents'
                ? 'document'
                : 'iso';

      const newFolder: CloudFolder = {
        id: `cf-${Date.now().toString(36)}`,
        name: derivedFolderName,
        createdAt: formatTimestampNow(),
        status: 'ready',
        progress: 100,
        totalBytes: totalAdded,
        sourceUrl: rawUrl,
        files: [
          {
            id: `cff-${Date.now().toString(36)}-1`,
            name: primaryFileName,
            sizeBytes: primarySize,
            category,
            type: fileType,
            streamable: fileType === 'video' || fileType === 'audio',
            directUrl: `https://fetch.connectln.app/node-us1/${encodeURIComponent(primaryFileName)}`,
          },
          {
            id: `cff-${Date.now().toString(36)}-2`,
            name: 'SHA256SUMS.txt',
            sizeBytes: checksumSize,
            category: 'Documents',
            type: 'document',
            streamable: false,
            directUrl: `https://fetch.connectln.app/node-us1/SHA256SUMS.txt`,
          },
        ],
      };

      database.cloudFetch.folders.unshift(newFolder);
      database.cloudFetch.usedBytes += totalAdded;
      return { folder: newFolder };
    });

    if (outcome.error) {
      return NextResponse.json({ error: outcome.error }, { status: 409 });
    }

    return NextResponse.json({ folder: outcome.folder, cloudFetch: db.cloudFetch }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Cloud Fetch operation failed' }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const url = new URL(request.url);
    let folderId = url.searchParams.get('folderId');
    let fileId = url.searchParams.get('fileId');

    if (!folderId) {
      const body = (await request.json().catch(() => ({}))) as {
        folderId?: string;
        fileId?: string;
      };
      folderId = body.folderId ?? null;
      fileId = body.fileId ?? null;
    }

    if (!folderId) {
      return NextResponse.json({ error: 'folderId is required' }, { status: 400 });
    }

    const { db, result: found } = await mutateDatabase<boolean>((database) => {
      const folderIdx = database.cloudFetch.folders.findIndex((f) => f.id === folderId);
      if (folderIdx === -1) return false;

      const folder = database.cloudFetch.folders[folderIdx];
      if (fileId) {
        const fileIdx = folder.files.findIndex((fl) => fl.id === fileId);
        if (fileIdx === -1) return false;
        const removedSize = folder.files[fileIdx].sizeBytes;
        folder.files.splice(fileIdx, 1);
        folder.totalBytes = Math.max(0, folder.totalBytes - removedSize);
        database.cloudFetch.usedBytes = Math.max(0, database.cloudFetch.usedBytes - removedSize);
      } else {
        database.cloudFetch.usedBytes = Math.max(
          0,
          database.cloudFetch.usedBytes - folder.totalBytes
        );
        database.cloudFetch.folders.splice(folderIdx, 1);
      }
      return true;
    });

    if (!found) {
      return NextResponse.json({ error: 'Folder or file not found' }, { status: 404 });
    }

    return NextResponse.json({ cloudFetch: db.cloudFetch });
  } catch {
    return NextResponse.json({ error: 'Failed to delete cloud item' }, { status: 400 });
  }
}
