import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { AnaliseLayoutSigep } from "../types";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface SigepPPLItem {
  prontuario: string;
  nome: string;
  alojamento: string | null;
}

export interface ResultadoParseSigep {
  ppls: SigepPPLItem[];
  analise: AnaliseLayoutSigep;
}

function semAcento(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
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

export function analisarELerLinhasSigep(
  lines: string[],
  arquivoNome: string
): ResultadoParseSigep {
  const textoCompleto = semAcento(lines.join("\n"));

  const temSigep =
    textoCompleto.includes("SIGEP") ||
    textoCompleto.includes("SISTEMA DE GESTAO DE EXECUCAO PENAL");
  const temRelatorioContagem = textoCompleto.includes("RELATORIO DE CONTAGEM");
  const temCabecalhoTabela = textoCompleto.includes("PRONTUARIO/NOME");

  const resultado: SigepPPLItem[] = [];
  const vistos = new Set<string>();
  const alojamentosInfo: {
    raw: string;
    normalizado: string;
    extraidos: number;
    totalCalculadoPdf: number | null;
  }[] = [];
  const novosFormatosAlojamento: string[] = [];
  const linhasNaoReconhecidas: string[] = [];

  let alojamentoAtual: string | null = null;
  let blocoAtualIdx = -1;
  let dentroTabela = false;

  for (const raw of lines) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const norm = semAcento(line);

    if (/^ALOJAMENTO:/i.test(norm)) {
      alojamentoAtual = normalizarAlojamento(line);
      dentroTabela = false;
      const rawAloj = line.replace(/^Alojamento:\s*/i, "").trim();
      alojamentosInfo.push({
        raw: rawAloj,
        normalizado: alojamentoAtual,
        extraidos: 0,
        totalCalculadoPdf: null,
      });
      blocoAtualIdx = alojamentosInfo.length - 1;

      if (!/^BLOCO\s*>>\s*ALOJAMENTO\s+[A-Z0-9]+\s*>>/i.test(rawAloj)) {
        if (!novosFormatosAlojamento.includes(rawAloj)) {
          novosFormatosAlojamento.push(rawAloj);
        }
      }
      continue;
    }

    if (norm.includes("PRONTUARIO/NOME")) {
      dentroTabela = true;
      continue;
    }

    const matchTotal = norm.match(/TOTAL CALCULADO:\s*(\d+)/);
    if (matchTotal) {
      dentroTabela = false;
      if (blocoAtualIdx >= 0) {
        alojamentosInfo[blocoAtualIdx].totalCalculadoPdf = Number(matchTotal[1]);
      }
      continue;
    }

    if (
      norm.startsWith("PRONTUARIO OBSERVACOES") ||
      norm.startsWith("DATA E HORA DA CONTAGEM") ||
      norm.startsWith("RESPONSAVEL PELA CONTAGEM") ||
      norm.startsWith("SECRETARIA DA SEGURANCA") ||
      norm.startsWith("PAG.")
    ) {
      dentroTabela = false;
      continue;
    }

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
        if (blocoAtualIdx >= 0) {
          alojamentosInfo[blocoAtualIdx].extraidos += 1;
        }
      }
      continue;
    }

    if (dentroTabela && /^\d+\s+/.test(line) && linhasNaoReconhecidas.length < 30) {
      linhasNaoReconhecidas.push(line);
    }
  }

  // Strict validation against the SIGEP Relatório de Contagem model
  const faltando: string[] = [];
  if (!temRelatorioContagem) faltando.push('título "RELATÓRIO DE CONTAGEM"');
  if (!temCabecalhoTabela) faltando.push('cabeçalho "PRONTUÁRIO/NOME"');
  if (alojamentosInfo.length === 0) faltando.push('seções "Alojamento:"');
  if (resultado.length === 0) faltando.push("registros de PPLs no padrão do SIGEP");

  const valido = faltando.length === 0;
  const motivoRejeicao = valido
    ? null
    : `Arquivo recusado: não segue o modelo do Relatório de Contagem do SIGEP (ausente: ${faltando.join(", ")}).`;

  // Collect structural differences for development monitoring (non-blocking if valid)
  const divergencias: string[] = [];
  if (!temSigep) {
    divergencias.push('Identificação "SIGEP" não encontrada no cabeçalho.');
  }

  let totalCalculadoSoma = 0;
  let temAlgumTotalCalculado = false;
  for (const bloco of alojamentosInfo) {
    if (bloco.totalCalculadoPdf !== null) {
      temAlgumTotalCalculado = true;
      totalCalculadoSoma += bloco.totalCalculadoPdf;
      if (bloco.totalCalculadoPdf !== bloco.extraidos) {
        divergencias.push(
          `Alojamento "${bloco.normalizado}": PDF informa Total Calculado ${bloco.totalCalculadoPdf}, mas foram extraídos ${bloco.extraidos}.`
        );
      }
    }
  }

  if (novosFormatosAlojamento.length > 0) {
    divergencias.push(
      `Formato de alojamento diferente do padrão A-E: ${novosFormatosAlojamento.join("; ")}`
    );
  }

  if (linhasNaoReconhecidas.length > 0) {
    divergencias.push(
      `${linhasNaoReconhecidas.length} linha(s) numérica(s) dentro da tabela não reconhecida(s).`
    );
  }

  const analise: AnaliseLayoutSigep = {
    arquivoNome,
    valido,
    motivoRejeicao,
    totalExtraido: resultado.length,
    totalCalculadoPdf: temAlgumTotalCalculado ? totalCalculadoSoma : null,
    temDivergencias: divergencias.length > 0 || !valido,
    divergencias,
    detalhes: {
      marcadores: {
        temSigep,
        temRelatorioContagem,
        temCabecalhoTabela,
        alojamentosCount: alojamentosInfo.length,
      },
      alojamentos: alojamentosInfo,
      novosFormatosAlojamento,
      linhasNaoReconhecidas,
      amostraPrimeirasLinhas: !valido ? lines.slice(0, 15) : [],
    },
  };

  return { ppls: valido ? resultado : [], analise };
}

export async function parseSigepPdfFile(file: File): Promise<ResultadoParseSigep> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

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

  return analisarELerLinhasSigep(allLines, file.name);
}
