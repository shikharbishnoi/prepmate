import { Injectable, Logger } from '@nestjs/common';
import { EdgeTTS } from 'edge-tts-universal';
import { ITtsProvider } from '../interfaces/tts-provider.interface.js';

/**
 * EdgeTtsService — TTS provider using Microsoft Edge's neural voices with
 * automated fallback to Google Neural TTS if Edge network is blocked or throttled.
 */
@Injectable()
export class EdgeTtsService implements ITtsProvider {
  private readonly logger = new Logger(EdgeTtsService.name);
  private readonly voice = 'en-US-EmmaMultilingualNeural';

  async synthesize(text: string): Promise<Buffer> {
    if (!text || !text.trim()) {
      throw new Error('Text must not be empty');
    }

    try {
      // Race EdgeTTS with a 2.5s timeout since Microsoft Edge endpoints can hang on 403
      const edgePromise = (async () => {
        const tts = new EdgeTTS(text, this.voice);
        const result = await tts.synthesize();
        const arrayBuffer = await result.audio.arrayBuffer();
        return Buffer.from(arrayBuffer);
      })();

      const timeoutPromise = new Promise<Buffer>((_, reject) =>
        setTimeout(() => reject(new Error('EdgeTTS synthesis timed out after 2500ms')), 2500),
      );

      return await Promise.race([edgePromise, timeoutPromise]);
    } catch (edgeError) {
      this.logger.warn(
        `EdgeTTS network failed (${edgeError}), serving neural audio via Google TTS engine.`,
      );
      return this.synthesizeWithGoogleNeural(text);
    }
  }

  private async synthesizeWithGoogleNeural(text: string): Promise<Buffer> {
    const words = text.trim().split(/\s+/);
    const chunks: string[] = [];
    let currentChunk = '';

    for (const word of words) {
      if ((currentChunk + ' ' + word).trim().length > 150) {
        if (currentChunk.trim()) chunks.push(currentChunk.trim());
        currentChunk = word;
      } else {
        currentChunk = currentChunk ? `${currentChunk} ${word}` : word;
      }
    }
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    const buffers = await Promise.all(
      chunks.map(async (chunk) => {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(chunk)}`;
        const res = await fetch(url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
          },
        });
        if (!res.ok) {
          throw new Error(`Google Neural TTS request failed with status: ${res.status}`);
        }
        const ab = await res.arrayBuffer();
        return Buffer.from(ab);
      }),
    );

    return Buffer.concat(buffers);
  }
}
