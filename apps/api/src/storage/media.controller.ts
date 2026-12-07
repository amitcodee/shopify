import { Controller, Get, Inject, NotFoundException, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { Public } from '../auth/auth.guard.js';
import { MEDIA_KEY, mediaContentType, OBJECT_STORAGE, type ObjectStorage } from './storage.js';

/** Serves uploaded media from the storage adapter (a CDN would front this in production). */
@ApiExcludeController()
@Public()
@SkipThrottle()
@Controller('media')
export class MediaController {
  constructor(@Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage) {}

  @Get('*key')
  async get(@Req() req: Request, @Res() res: Response): Promise<void> {
    const raw = (req.params as Record<string, string | string[]>).key;
    const key = Array.isArray(raw) ? raw.join('/') : (raw ?? '');
    if (!MEDIA_KEY.test(key)) throw new NotFoundException();

    const data = await this.storage.get(key);
    if (!data) throw new NotFoundException();

    res.type(mediaContentType(key)).set({
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Accept-Ranges': 'bytes',
    });
    // Videos are fetched in ranges (Safari will not play a video served without them).
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const size = data.length;
      let start = range[1] ? Number(range[1]) : size - Number(range[2]);
      let end = range[1] && range[2] ? Number(range[2]) : size - 1;
      start = Math.max(0, start);
      end = Math.min(end, size - 1);
      if (start > end || start >= size) {
        res.status(416).set('Content-Range', `bytes */${size}`).end();
        return;
      }
      res
        .status(206)
        .set('Content-Range', `bytes ${start}-${end}/${size}`)
        .send(data.subarray(start, end + 1));
      return;
    }
    res.status(200).send(data);
  }
}
