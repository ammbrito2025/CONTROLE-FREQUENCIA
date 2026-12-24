import { useState } from "react";
import { AlertTriangle, FileUp, Loader2, RefreshCw } from "lucide-react";
import { api } from "../api";
import type { ResultadoSincronizacao, StatusSincronizacao } from "../types";
import { formatDateBR } from "../utils/date";
import { parseSigepPdfFile, type SigepPPLItem } from "../utils/sigepParser";

interface Props {
  status: StatusSincronizacao | null;
  onConcluido: () => void;
  onPulado: () => void;
}

export function ModalSincroniaSigep({ status, onConcluido, onPulado }: Props) {
  const [arquivoNome, setArquivoNome] = useState("");
  const [pplsLidos, setPplsLidos] = useState<SigepPPLItem[]>([]);
  const [lendoPdf, setLendoPdf] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [pulando, setPulando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<ResultadoSincronizacao | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setErro("");
    setResultado(null);
    setPplsLidos([]);
    setArquivoNome("");

    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErro("Selecione o arquivo PDF do Relatório de Contagem emitido no SIGEP.");
      return;
    }

    setLendoPdf(true);
    try {
      const lista = await parseSigepPdfFile(file);
      if (lista.length === 0) {
        setErro(
          "Não foi possível identificar registros de PPLs neste PDF. Verifique se é o Relatório de Contagem do SIGEP."
        );
        return;
      }
      setArquivoNome(file.name);
      setPplsLidos(lista);
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : "Erro ao ler o arquivo PDF do SIGEP."
      );
    } finally {
      setLendoPdf(false);
    }
  }

  async function handleSincronizar() {
    if (pplsLidos.length === 0 || sincronizando) return;
    setErro("");
    setSincronizando(true);
    try {
      const res = await api.sincronizarSigep({
        arquivoNome,
        ppls: pplsLidos,
      });
      setResultado(res);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao sincronizar base de PPLs.");
    } finally {
      setSincronizando(false);
    }
  }

  async function handlePularEmergencia() {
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
          faça o envio abaixo.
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
        ) : (
          <>
            <div className="field" style={{ marginBottom: 14 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <FileUp size={15} />
                Arquivo PDF da Contagem do SIGEP
              </label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                disabled={lendoPdf || sincronizando}
              />
            </div>

            {lendoPdf && (
              <p style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                <Loader2 size={16} className="spin" />
                Lendo arquivo PDF do SIGEP...
              </p>
            )}

            {pplsLidos.length > 0 && !lendoPdf && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: "10px 12px",
                  fontSize: 13,
                  marginBottom: 14,
                }}
              >
                Arquivo pronto: <strong>{arquivoNome}</strong> —{" "}
                <strong>{pplsLidos.length} PPLs</strong> identificados para sincronização.
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 16,
                paddingTop: 14,
                borderTop: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                className="btn btn-danger"
                onClick={handlePularEmergencia}
                disabled={sincronizando || pulando}
                title="Use apenas em caso de emergência se não puder emitir a contagem no SIGEP agora"
              >
                {pulando ? (
                  <>
                    <Loader2 size={15} className="spin" />
                    Pulando...
                  </>
                ) : (
                  <>
                    <AlertTriangle size={15} />
                    Pular Sincronia (Emergência)
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSincronizar}
                disabled={pplsLidos.length === 0 || lendoPdf || sincronizando || pulando}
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
