import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EdgeTtsService } from './edge-tts.service.js';

// Hoist mock functions so they're available inside vi.mock factory
const { mockArrayBuffer, mockSynthesize, MockEdgeTTS } = vi.hoisted(() => {
  const mockArrayBuffer = vi.fn();
  const mockSynthesize = vi.fn();
  const MockEdgeTTS = vi.fn();
  return { mockArrayBuffer, mockSynthesize, MockEdgeTTS };
});

vi.mock('edge-tts-universal', () => {
  return { EdgeTTS: MockEdgeTTS };
});

describe('EdgeTtsService', () => {
  let service: EdgeTtsService;

  beforeEach(() => {
    // Reset and re-wire all mocks before each test
    mockArrayBuffer.mockReset().mockResolvedValue(new ArrayBuffer(100));
    mockSynthesize.mockReset().mockResolvedValue({
      audio: { arrayBuffer: mockArrayBuffer },
    });
    MockEdgeTTS.mockReset().mockImplementation(function () {
      return { synthesize: mockSynthesize };
    });

    service = new EdgeTtsService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return a Buffer of non-zero length', async () => {
    const result = await service.synthesize('Hello, world!');
    expect(result).toBeInstanceOf(Buffer);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should throw on empty text input', async () => {
    await expect(service.synthesize('')).rejects.toThrow('Text must not be empty');
  });

  it('should throw on whitespace-only text', async () => {
    await expect(service.synthesize('   ')).rejects.toThrow('Text must not be empty');
  });

  it('should call EdgeTTS constructor with the correct voice', async () => {
    await service.synthesize('Test text');
    expect(MockEdgeTTS).toHaveBeenCalledWith('Test text', 'en-US-EmmaMultilingualNeural');
  });
});
