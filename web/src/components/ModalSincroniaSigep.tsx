import { useRef, useState } from "react";
import {
  AlertTriangle,
  FileCheck2,
  FileUp,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { api } from "../api";
import type {
  AnaliseLayoutSigep,
  ResultadoSincronizacao,
  StatusSincronizacao,
} from "../types";
import { formatDateBR } from "../utils/date";
import { parseSigepPdfFile, type SigepPPLItem } from "../utils/sigepParser";

interface Props {
  status: StatusSincronizacao | null;
  onConcluido: () => void;
  onPulado: () => void;
}

export function ModalSincroniaSigep({ status, onConcluido, onPulado }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [arquivoNome, setArquivoNome] = useState("");
  const [pplsLidos, setPplsLidos] = useState<SigepPPLItem[]>([]);
  const [analiseAtual, setAnaliseAtual] = useState<AnaliseLayoutSigep | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [lendoPdf, setLendoPdf] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [confirmandoPulo, setConfirmandoPulo] = useState(false);
  const [pulando, setPulando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<ResultadoSincronizacao | null>(null);

  async function processarArquivo(file: File | undefined) {
    setErro("");
    setResultado(null);
    setPplsLidos([]);
    setAnaliseAtual(null);
    setArquivoNome("");

    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      const msg = "Arquivo recusado: envie apenas o PDF do Relatório de Contagem emitido no SIGEP.";
      setErro(msg);
      api
        .registrarAnaliseSigep({
          arquivoNome: file.name,
          valido: false,
          motivoRejeicao: msg,
          totalExtraido: 0,
          totalCalculadoPdf: null,
          temDivergencias: true,
          divergencias: ["Extensão diferente de .pdf"],
          detalhes: { tipoArquivo: file.type, tamanhoBytes: file.size },
        })
        .catch(() => {});
      return;
    }

    setLendoPdf(true);
    try {
      const { ppls, analise } = await parseSigepPdfFile(file);
      console.log("[SIGEP ANALISE]", analise);

      if (!analise.valido || ppls.length === 0) {
        const msg =
          analise.motivoRejeicao ||
          "Arquivo recusado: não corresponde ao modelo do Relatório de Contagem do SIGEP.";
        setErro(msg);
        api.registrarAnaliseSigep(analise).catch(() => {});
        return;
      }

      setArquivoNome(file.name);
      setPplsLidos(ppls);
      setAnaliseAtual(analise);
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Arquivo recusado: falha ao ler PDF (${err.message}).`
          : "Arquivo recusado: erro ao ler o arquivo PDF do SIGEP.";
      setErro(msg);
      api
        .registrarAnaliseSigep({
          arquivoNome: file.name,
          valido: false,
          motivoRejeicao: msg,
          totalExtraido: 0,
          totalCalculadoPdf: null,
          temDivergencias: true,
          divergencias: [msg],
          detalhes: {},
        })
        .catch(() => {});
    } finally {
      setLendoPdf(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    processarArquivo(e.target.files?.[0]);
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragOver(false);
    if (lendoPdf || sincronizando) return;
    processarArquivo(e.dataTransfer.files?.[0]);
  }

  async function handleSincronizar() {
    if (pplsLidos.length === 0 || sincronizando) return;
    setErro("");
    setSincronizando(true);
    try {
      const res = await api.sincronizarSigep({
        arquivoNome,
        ppls: pplsLidos,
        analise: analiseAtual ?? undefined,
      });
      setResultado(res);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao sincronizar base de PPLs.");
    } finally {
      setSincronizando(false);
    }
  }

  async function handleConfirmarPulo() {
    if (pulando || sincronizando) return;
    setErro("");
    setPulando(true);
    try {
      await api.pularSincronizacao();
      onPulado();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao registrar salto de sincronia.");
    } finally {
      setPulando(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 1200,
      }}
    >
      <div className="card" style={{ maxWidth: 560, width: "100%", marginBottom: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <RefreshCw size={22} color="var(--navy-800)" />
          <h3 className="card-title" style={{ margin: 0, fontSize: 18 }}>
            Sincronização Diária da Base de PPLs (SIGEP)
          </h3>
        </div>

        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            color: "#1e3a8a",
            borderRadius: 8,
            padding: "12px 14px",
            fontSize: 13.5,
            lineHeight: 1.5,
            marginBottom: 14,
          }}
        >
          <strong>Instruções:</strong> Antes de iniciar os lançamentos do dia (
          <strong>{formatDateBR(status?.dataHoje)}</strong>), emita o{" "}
          <strong>Relatório de Contagem</strong> no <strong>SIGEP</strong> (em formato PDF) e
          envie o arquivo abaixo.
          <br />
          <span style={{ display: "inline-block", marginTop: 6 }}>
            Esta sincronia atualiza <strong>apenas o cadastro de PPLs</strong> (novos
            cadastros, alojamento e status ativo/inativo) e{" "}
            <strong>não atribui nem altera vínculos com empresas/canteiros</strong>.
          </span>
        </div>

        {status?.ultimaSincronizacao && (
          <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 12px" }}>
            Última sincronia registrada:{" "}
            <strong>{formatDateBR(status.ultimaSincronizacao.data_referencia)}</strong> (
            {status.ultimaSincronizacao.total_arquivo} PPLs — arquivo{" "}
            {status.ultimaSincronizacao.arquivo_nome || "SIGEP"})
          </p>
        )}

        {erro && <div className="alert alert-error">{erro}</div>}

        {resultado ? (
          <div>
            <div className="alert alert-success">
              <strong>Sincronização concluída com sucesso!</strong>
              <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
                <li>Total no arquivo SIGEP: {resultado.totalArquivo} PPLs</li>
                <li>Novos cadastrados: {resultado.inseridos}</li>
                <li>Atualizados / reativados: {resultado.atualizados}</li>
                <li>Inativados (ausentes na contagem): {resultado.inativados}</li>
              </ul>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-primary" onClick={onConcluido}>
                Continuar para o Sistema
              </button>
            </div>
          </div>
        ) : confirmandoPulo ? (
          <div>
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                borderRadius: 8,
                padding: "14px 16px",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontWeight: 700,
                  fontSize: 15,
                  marginBottom: 6,
                }}
              >
                <ShieldAlert size={19} />
                Atenção: Modo de Emergência
              </div>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5 }}>
                Ao pular a sincronização do SIGEP, o{" "}
                <strong>banco de dados de PPLs poderá ficar desatualizado</strong> — novos
                ingressos, mudanças de alojamento ou saídas do dia não serão refletidos no
                sistema.
                <br />
                <br />
                Tem certeza de que deseja prosseguir sem sincronizar agora?
              </p>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                paddingTop: 8,
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmandoPulo(false)}
                disabled={pulando}
              >
                Voltar e Sincronizar
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmarPulo}
                disabled={pulando}
              >
                {pulando ? (
                  <>
                    <Loader2 size={15} className="spin" />
                    Registrando...
                  </>
                ) : (
                  "Sim, pular sincronia"
                )}
              </button>
            </div>
          </div>
        ) : (
          <>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              disabled={lendoPdf || sincronizando}
              style={{ display: "none" }}
            />

            <label
              className={`dropzone ${dragOver ? "drag-over" : ""} ${
                pplsLidos.length > 0 && !lendoPdf ? "loaded" : ""
              }`}
              onClick={() => !lendoPdf && !sincronizando && inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                if (!lendoPdf && !sincronizando) setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <div className="dropzone-icon">
                {lendoPdf ? (
                  <Loader2 size={22} className="spin" />
                ) : pplsLidos.length > 0 ? (
                  <FileCheck2 size={22} />
                ) : (
                  <FileUp size={22} />
                )}
              </div>

              {lendoPdf ? (
                <div style={{ fontSize: 14, fontWeight: 600, color: "var(--navy-900)" }}>
                  Lendo arquivo PDF do SIGEP...
                </div>
              ) : pplsLidos.length > 0 ? (
                <>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#15803d" }}>
                    {arquivoNome}
                  </div>
                  <div style={{ fontSize: 13, color: "#166534" }}>
                    <strong>{pplsLidos.length} PPLs</strong> identificados e prontos para
                    sincronização
                  </div>
                  <span
                    style={{
                      marginTop: 4,
                      fontSize: 12,
                      color: "var(--navy-700)",
                      textDecoration: "underline",
                    }}
                  >
                    Clique ou arraste outro PDF para substituir
                  </span>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--navy-900)" }}>
                    Clique para selecionar ou arraste o PDF aqui
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)" }}>
                    Relatório de Contagem do SIGEP (somente arquivo .pdf)
                  </div>
                </>
              )}
            </label>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 18,
                paddingTop: 14,
                borderTop: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => setConfirmandoPulo(true)}
                disabled={sincronizando || lendoPdf}
                title="Use apenas em caso de emergência se não puder emitir a contagem no SIGEP agora"
              >
                <AlertTriangle size={15} />
                Pular Sincronia (Emergência)
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSincronizar}
                disabled={pplsLidos.length === 0 || lendoPdf || sincronizando}
              >
                {sincronizando ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Sincronizando...
                  </>
                ) : (
                  <>
                    <RefreshCw size={16} />
                    Sincronizar
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
