import test from 'node:test';
import assert from 'node:assert/strict';
import { extractHashtags, buildCommentThreads } from './discovery.mjs';

test('DISC-01: extractHashtags deduplicates and normalizes hashtags case-insensitively', () => {
  const tags = extractHashtags('New studio tip! #Design #microlearning #design #Creators_2026');
  assert.deepEqual(tags, ['design', 'microlearning', 'creators_2026']);
});

test('SOC-02: buildCommentThreads nests child replies under parent comments', () => {
  const flat = [
    { id: 'c1', body: 'Root comment', parentId: null },
    { id: 'c2', body: 'Reply to c1', parentId: 'c1' },
    { id: 'c3', body: 'Second root', parentId: null },
  ];
  const tree = buildCommentThreads(flat);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].replies.length, 1);
  assert.equal(tree[0].replies[0].id, 'c2');
});
