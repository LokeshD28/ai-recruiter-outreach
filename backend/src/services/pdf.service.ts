import fs from "fs/promises";
// pdf-parse ships its debug harness in index.js; import the implementation
// directly to avoid it trying to read a sample file at require time.
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { BadRequestError } from "../utils/errors";

/**
 * Extracts plain text from a PDF file on disk.
 * Throws a BadRequestError if the PDF contains no extractable text
 * (e.g. a scanned image with no OCR layer).
 */
export async function extractTextFromPdf(filePath: string): Promise<string> {
  const buffer = await fs.readFile(filePath);

  let parsed: { text: string };
  try {
    parsed = await pdfParse(buffer);
  } catch {
    throw new BadRequestError(
      "Could not read the PDF. Please upload a valid, non-corrupted PDF file.",
    );
  }

  const text = normalizeWhitespace(parsed.text);

  if (text.length < 30) {
    throw new BadRequestError(
      "No readable text found in the PDF. If it is a scanned document, please upload a text-based PDF.",
    );
  }

  return text;
}

function normalizeWhitespace(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
