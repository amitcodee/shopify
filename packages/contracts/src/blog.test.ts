import { describe, expect, it } from 'vitest';
import { type BlogBlock, blogBlocksToMarkdown } from './blog.js';

describe('blogBlocksToMarkdown', () => {
  it('escapes a pipe inside a table cell so the row keeps its columns', () => {
    const table = {
      type: 'table',
      rows: [
        ['Plan', 'Fee'],
        ['Basic | Pro', '2%'],
      ],
    } as unknown as BlogBlock;
    const markdown = blogBlocksToMarkdown([table]);
    expect(markdown).toContain('| Basic \\| Pro | 2% |');
  });
});
