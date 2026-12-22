import { useEffect, useState } from "react";
import { api } from "../api";
import type {
  FolhaDiariaRow,
  PPL,
  RelatorioIndividualRow,
  RelatorioMensalRow,
} from "../types";

type Aba = "folha" | "mensal" | "individual";

function todayISO() {
  const now = new Date(Date.now() - 3 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

export function RelatoriosPage() {
  const [aba, setAba] = useState<Aba>("folha");
  const [erro, setErro] = useState("");

  // Folha Diária
  const [dataFolha, setDataFolha] = useState(todayISO());
  const [folhaRows, setFolhaRows] = useState<FolhaDiariaRow[]>([]);

  // Mensal
  const [mesRef, setMesRef] = useState(todayISO().slice(0, 7));
  const [mensalRows, setMensalRows] = useState<RelatorioMensalRow[]>([]);
  const [empresaMensal, setEmpresaMensal] = useState("");

  // Individual
  const [ppls, setPpls] = useState<PPL[]>([]);
  const [pplId, setPplId] = useState<number>(0);
  const [dataIni, setDataIni] = useState(todayISO().slice(0, 7) + "-01");
  const [dataFim, setDataFim] = useState(todayISO());
  const [indRows, setIndRows] = useState<RelatorioIndividualRow[]>([]);

  useEffect(() => {
    api
      .listarPPLs("", false)
      .then((lista) => {
        setPpls(lista);
        if (lista.length > 0) setPplId(lista[0].id);
      })
      .catch(() => {});
  }, []);

  async function gerarFolha() {
    setErro("");
    try {
      setFolhaRows(await api.folhaDiaria(dataFolha));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao gerar folha diária.");
    }
  }

  async function gerarMensal() {
    setErro("");
    try {
      setMensalRows(await api.relatorioMensal(mesRef));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao gerar relatório mensal.");
    }
  }

  async function gerarIndividual() {
    if (!pplId) return;
    setErro("");
    try {
      setIndRows(await api.relatorioIndividual(pplId, dataIni, dataFim));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao gerar relatório individual.");
    }
  }

  const mensalFiltrado = empresaMensal
    ? mensalRows.filter((r) => r.empresa === empresaMensal)
    : mensalRows;

  const presencas = indRows.filter((r) => r.status === "Presente").length;
  const justificadas = indRows.filter((r) => r.status === "Falta justificada").length;
  const injustificadas = indRows.filter((r) => r.status === "Falta injustificada").length;
  const dsr = indRows.filter((r) => r.status === "DSR").length;
  const considerados = presencas + justificadas + injustificadas;
  const pct = considerados > 0 ? ((presencas * 100) / considerados).toFixed(1) : "0.0";

  const pplSelecionado = ppls.find((p) => p.id === pplId);

  return (
    <div>
      {erro && <div className="alert alert-error no-print">{erro}</div>}

      <div className="tabs no-print">
        <button
          className={`tab-btn ${aba === "folha" ? "active" : ""}`}
          onClick={() => setAba("folha")}
        >
          Folha Diária
        </button>
        <button
          className={`tab-btn ${aba === "mensal" ? "active" : ""}`}
          onClick={() => setAba("mensal")}
        >
          Relatório Mensal
        </button>
        <button
          className={`tab-btn ${aba === "individual" ? "active" : ""}`}
          onClick={() => setAba("individual")}
        >
          Relatório Individual
        </button>
      </div>

      {aba === "folha" && (
        <div className="card">
          <div className="no-print" style={{ marginBottom: 16 }}>
            <h3 className="card-title">Folha Diária de Implantados</h3>
            <div className="form-row">
              <div className="field" style={{ maxWidth: 200 }}>
                <label>Data de Referência</label>
                <input
                  type="date"
                  value={dataFolha}
                  onChange={(e) => setDataFolha(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" onClick={gerarFolha}>
                Gerar Folha
              </button>
              {folhaRows.length > 0 && (
                <button className="btn btn-secondary" onClick={() => window.print()}>
                  Imprimir / PDF
                </button>
              )}
            </div>
          </div>

          <div className="print-only" style={{ marginBottom: 14 }}>
            <h2 style={{ margin: 0 }}>UNIDADE DE PROGRESSÃO DE PONTA GROSSA</h2>
            <p style={{ margin: "4px 0" }}>
              <strong>FOLHA DIÁRIA DE FREQUÊNCIA</strong> — Data: {dataFolha}
            </p>
          </div>

          {folhaRows.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Empresa / Canteiro</th>
                    <th>Prontuário</th>
                    <th>Nome do PPL</th>
                    <th>Alojamento</th>
                    <th>Observações</th>
                    <th className="print-only">Assinatura</th>
                  </tr>
                </thead>
                <tbody>
                  {folhaRows.map((r) => (
                    <tr key={`${r.empresa}-${r.ppl_id}`}>
                      <td>{r.empresa}</td>
                      <td>{r.prontuario}</td>
                      <td>{r.nome}</td>
                      <td>{r.alojamento || "-"}</td>
                      <td>{r.observacoes || "-"}</td>
                      <td className="print-only" style={{ minWidth: 160 }} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {aba === "mensal" && (
        <div className="card">
          <div className="no-print" style={{ marginBottom: 16 }}>
            <h3 className="card-title">Relatório Mensal de Frequência</h3>
            <div className="form-row">
              <div className="field" style={{ maxWidth: 200 }}>
                <label>Mês de Referência</label>
                <input
                  type="month"
                  value={mesRef}
                  onChange={(e) => setMesRef(e.target.value)}
                />
              </div>
              {mensalRows.length > 0 && (
                <div className="field" style={{ maxWidth: 260 }}>
                  <label>Filtrar Empresa</label>
                  <select
                    value={empresaMensal}
                    onChange={(e) => setEmpresaMensal(e.target.value)}
                  >
                    <option value="">Todas as empresas</option>
                    {Array.from(new Set(mensalRows.map((r) => r.empresa)))
                      .sort()
                      .map((emp) => (
                        <option key={emp} value={emp}>
                          {emp}
                        </option>
                      ))}
                  </select>
                </div>
              )}
              <button className="btn btn-primary" onClick={gerarMensal}>
                Gerar Relatório
              </button>
              {mensalFiltrado.length > 0 && (
                <button className="btn btn-secondary" onClick={() => window.print()}>
                  Imprimir / PDF
                </button>
              )}
            </div>
          </div>

          <div className="print-only" style={{ marginBottom: 14 }}>
            <h2 style={{ margin: 0 }}>RELATÓRIO MENSAL DE FREQUÊNCIA</h2>
            <p style={{ margin: "4px 0" }}>
              UNIDADE DE PROGRESSÃO DE PONTA GROSSA — Referência: {mesRef}
              {empresaMensal ? ` | Empresa: ${empresaMensal}` : ""}
            </p>
          </div>

          {mensalFiltrado.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Empresa</th>
                    <th>Prontuário</th>
                    <th>Nome do PPL</th>
                    <th>Dias Trab.</th>
                    <th>Faltas Just.</th>
                    <th>Faltas Injust.</th>
                    <th>DSR</th>
                  </tr>
                </thead>
                <tbody>
                  {mensalFiltrado.map((r) => (
                    <tr key={`${r.empresa}-${r.ppl_id}`}>
                      <td>{r.empresa}</td>
                      <td>{r.prontuario}</td>
                      <td>{r.nome}</td>
                      <td>{r.dias_trabalhados}</td>
                      <td>{r.faltas_justificadas}</td>
                      <td>{r.faltas_injustificadas}</td>
                      <td>{r.dsr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {aba === "individual" && (
        <div className="card">
          <div className="no-print" style={{ marginBottom: 16 }}>
            <h3 className="card-title">Relatório Individual de Frequência</h3>
            <div className="form-row">
              <div className="field">
                <label>PPL</label>
                <select value={pplId} onChange={(e) => setPplId(Number(e.target.value))}>
                  {ppls.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.prontuario} — {p.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ maxWidth: 180 }}>
                <label>Data Inicial</label>
                <input
                  type="date"
                  value={dataIni}
                  onChange={(e) => setDataIni(e.target.value)}
                />
              </div>
              <div className="field" style={{ maxWidth: 180 }}>
                <label>Data Final</label>
                <input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" onClick={gerarIndividual}>
                Consultar
              </button>
              {indRows.length > 0 && (
                <button className="btn btn-secondary" onClick={() => window.print()}>
                  Imprimir / PDF
                </button>
              )}
            </div>
          </div>

          <div className="print-only" style={{ marginBottom: 14 }}>
            <h2 style={{ margin: 0 }}>RELATÓRIO INDIVIDUAL DE FREQUÊNCIA</h2>
            <p style={{ margin: "4px 0" }}>
              PPL: {pplSelecionado?.prontuario} — {pplSelecionado?.nome} | Período:{" "}
              {dataIni} a {dataFim}
            </p>
          </div>

          {indRows.length > 0 && (
            <>
              <div className="grid-4" style={{ marginBottom: 16 }}>
                <div className="stat-card">
                  <div className="stat-label">Presenças</div>
                  <div className="stat-value">{presencas}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Faltas Just.</div>
                  <div className="stat-value">{justificadas}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Faltas Injust.</div>
                  <div className="stat-value">{injustificadas}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">DSR / % Presença</div>
                  <div className="stat-value">
                    {dsr} <span style={{ fontSize: 15, color: "var(--muted)" }}>({pct}%)</span>
                  </div>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Empresa</th>
                      <th>Status</th>
                      <th>Observação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {indRows.map((r) => (
                      <tr key={r.data}>
                        <td>{r.data}</td>
                        <td>{r.empresa}</td>
                        <td>{r.status}</td>
                        <td>{r.observacao || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
