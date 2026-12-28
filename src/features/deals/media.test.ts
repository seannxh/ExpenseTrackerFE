import { describe, expect, it } from 'vitest';
import { videoEmbed } from './media';

describe('videoEmbed', () => {
  it('turns supported links into embeds on the site’s own host', () => {
    expect(videoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')?.src).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?playsinline=1&rel=0');
    expect(videoEmbed('https://youtu.be/dQw4w9WgXcQ')?.src).toContain('/embed/dQw4w9WgXcQ');
    expect(videoEmbed('https://www.youtube.com/shorts/abcdefghijk')?.tall).toBe(true);
    expect(videoEmbed('https://www.tiktok.com/@store/video/7350000000000000000')?.src).toBe('https://www.tiktok.com/embed/v2/7350000000000000000');
    expect(videoEmbed('https://www.instagram.com/reel/C1abcDEF2/')?.src).toBe('https://www.instagram.com/reel/C1abcDEF2/embed');
  });

  it('falls back to a plain link or nothing', () => {
    expect(videoEmbed('https://vm.tiktok.com/ZMabc123/')).toEqual({ site: 'TikTok', src: null, tall: true });
    expect(videoEmbed('https://www.youtube.com/watch?v=<script>')?.src).toBeNull();
    expect(videoEmbed('http://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(videoEmbed('https://evil.example.com/video/1')).toBeNull();
    expect(videoEmbed(null)).toBeNull();
  });
});
