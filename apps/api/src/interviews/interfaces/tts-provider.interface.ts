/**
 * ITtsProvider — Strategy interface for pluggable TTS backends.
 *
 * Implementations must accept plain text and return an MP3 audio Buffer.
 * Swap providers by changing one line in the module's DI configuration.
 */
export interface ITtsProvider {
  synthesize(text: string): Promise<Buffer>;
}
