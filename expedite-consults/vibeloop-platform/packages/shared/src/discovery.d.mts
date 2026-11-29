export function extractHashtags(caption?: string): string[];

export interface ThreadedCommentNode<T = Record<string, unknown>> {
  id: string;
  parentId?: string | null;
  replies: Array<T & { replies: any[] }>;
}

export function buildCommentThreads<T extends { id: string; parentId?: string | null }>(
  flatComments: T[]
): Array<T & { replies: T[] }>;
