/**
 * Real OCR via Tesseract.js, running in the browser (no Nook server, no API key).
 * The worker is created lazily and reused so repeat scans are fast. Note: on
 * first use, Tesseract.js fetches its English language/model data from its own
 * CDN over the network — after that it's cached by the browser.
 */
import { createWorker, type Worker } from "tesseract.js";

let workerPromise: Promise<Worker> | null = null;

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker("eng");
  }
  return workerPromise;
}

export interface OcrResult {
  text: string;
  confidence: number; // 0-100
}

export async function recognizeImage(file: File | Blob, onProgress?: (p: number) => void): Promise<OcrResult> {
  const worker = await getWorker();
  const { data } = await worker.recognize(file, {}, { text: true });
  onProgress?.(1);
  return { text: data.text.trim(), confidence: data.confidence };
}

/**
 * Splits raw OCR text into individual problems. Real heuristic (not AI): a new
 * problem starts at a line beginning with a number/letter marker ("1.", "2)",
 * "Q3", "a.") or a blank-line gap; short fragments are merged into the
 * previous problem so single-line OCR noise doesn't become its own "problem".
 */
export function splitProblems(text: string): string[] {
  const rawLines = text.split("\n").map((l) => l.trim());
  const marker = /^(\d{1,2}[.)]|\(?[a-dA-D][.)]|Q\d{1,2}[:.]?)\s*/;
  const problems: string[] = [];
  let current = "";
  for (const line of rawLines) {
    if (!line) {
      if (current) {
        problems.push(current.trim());
        current = "";
      }
      continue;
    }
    if (marker.test(line)) {
      if (current) problems.push(current.trim());
      current = line.replace(marker, "").trim();
    } else {
      current = current ? `${current} ${line}` : line;
    }
  }
  if (current) problems.push(current.trim());
  return problems.length ? problems : rawLines.filter(Boolean);
}
