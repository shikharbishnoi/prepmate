import { Injectable } from '@nestjs/common';
import { EdgeTTS } from 'edge-tts-universal';
import { ITtsProvider } from '../interfaces/tts-provider.interface.js';

/**
 * EdgeTtsService — TTS provider using Microsoft Edge's free neural voices.
 *
 * Uses the `edge-tts-universal` library to synthesize text into MP3 audio.
 * Hardcodes the premium `en-US-EmmaMultilingualNeural` voice.
 *
 * To swap to a different backend (e.g., Google Cloud TTS), create a new
 * class implementing ITtsProvider and change the module's DI token.
 */
@Injectable()
export class EdgeTtsService implements ITtsProvider {
  private readonly voice = 'en-US-EmmaMultilingualNeural';

  async synthesize(text: string): Promise<Buffer> {
    if (!text || !text.trim()) {
      throw new Error('Text must not be empty');
    }

    const tts = new EdgeTTS(text, this.voice);
    const result = await tts.synthesize();
    const arrayBuffer = await result.audio.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
