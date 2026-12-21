// JobsOCR · Created by Jobs.
import { recognizeFile } from 'libjobsocr_host.so';

interface OCRResult {
  ok: boolean;
  text?: string;
  error?: string;
}

// The native call is synchronous. Invoke it in an application Worker.
export function readText(image: string, models: string): string {
  const result = JSON.parse(recognizeFile(image, models)) as OCRResult;
  if (result.ok !== true || typeof result.text !== 'string') {
    throw new Error(result.error ?? 'OCR failed');
  }
  return result.text;
}
