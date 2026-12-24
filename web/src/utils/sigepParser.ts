import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface SigepPPLItem {
  prontuario: string;
  nome: string;
  alojamento: string | null;
}

export function normalizarAlojamento(linhaAlojamento: string): string {
  const limpo = linhaAlojamento.replace(/^Alojamento:\s*/i, "").trim();
  const matchLetra = limpo.match(/ALOJAMENTO\s+([A-Z0-9]+)\b/i);
  if (matchLetra) {
    return matchLetra[1].toUpperCase();
  }
  const partes = limpo.split(">>").map((p) => p.trim()).filter(Boolean);
  const ultimo = partes[partes.length - 1] ?? limpo;
  return ultimo.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

export function parseSigepLines(lines: string[]): SigepPPLItem[] {
  const resultado: SigepPPLItem[] = [];
  const vistos = new Set<string>();
  let alojamentoAtual: string | null = null;

  for (const raw of lines) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;

    if (/^Alojamento:/i.test(line)) {
      alojamentoAtual = normalizarAlojamento(line);
      continue;
    }

    // Matches: "1 703220 - ADAO RIBEIRO DE LIMA 23/03/2026"
    // or without trailing date
    const match = line.match(
      /^\d+\s+(\d{3,10})\s*-\s*([A-ZÀ-ÿ][A-ZÀ-ÿ0-9\s.'`-]+?)(?:\s+\d{2}\/\d{2}\/\d{4}){0,2}$/
    );
    if (match) {
      const prontuario = match[1].trim();
      const nome = match[2].trim();
      if (prontuario && nome && !vistos.has(prontuario)) {
        vistos.add(prontuario);
        resultado.push({
          prontuario,
          nome,
          alojamento: alojamentoAtual,
        });
      }
    }
  }

  return resultado;
}

export async function parseSigepPdfFile(file: File): Promise<SigepPPLItem[]> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Group text items by rounded Y coordinate (top to bottom) then sort by X
    const rows = new Map<number, { x: number; str: string }[]>();
    for (const item of content.items as any[]) {
      if (!item || typeof item.str !== "string" || !item.str.trim()) continue;
      const y = Math.round((item.transform?.[5] ?? 0) / 2) * 2;
      const x = item.transform?.[4] ?? 0;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y)!.push({ x, str: item.str });
    }

    const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
    for (const y of sortedYs) {
      const line = rows
        .get(y)!
        .sort((a, b) => a.x - b.x)
        .map((i) => i.str)
        .join(" ")
        .trim();
      if (line) allLines.push(line);
    }
  }

  return parseSigepLines(allLines);
}
