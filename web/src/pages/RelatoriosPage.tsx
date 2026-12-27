import { useEffect, useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type {
  FolhaDiariaRow,
  PPL,
  RelatorioIndividualRow,
  RelatorioMensalRow,
} from "../types";
import { formatDateBR, formatMesExtenso, todayISO } from "../utils/date";

type Aba = "folha" | "mensal" | "individual";

function extrairMinutosSaida(informacao: string | null | undefined): number | null {
  if (!informacao) return null;
  const match = informacao.match(
    /sa[ií]da\b[^0-9\n]{0,10}(\d{1,2})(?::(\d{2})|h(\d{0,2}))/i
  );
  if (!match) return null;
  const horas = Number(match[1]);
  const minutos = Number(match[2] ?? match[3] ?? 0);
  if (isNaN(horas) || isNaN(minutos) || horas > 23 || minutos > 59) return null;
  return horas * 60 + minutos;
}

function ultimoDiaMesISO(mesYYYYMM: string): string {
  if (!/^\d{4}-\d{2}$/.test(mesYYYYMM)) return todayISO();
  const [y, m] = mesYYYYMM.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${mesYYYYMM}-${String(lastDay).padStart(2, "0")}`;
}

export function RelatoriosPage() {
  const [aba, setAba] = useState<Aba>("folha");
  const [erro, setErro] = useState("");

  // Folha Diária
  const [dataFolha, setDataFolha] = useState(todayISO());
  const [folhaRows, setFolhaRows] = useState<FolhaDiariaRow[]>([]);
  const [editFolhaRow, setEditFolhaRow] = useState<FolhaDiariaRow | null>(null);
  const [editSaida, setEditSaida] = useState("");
  const [editRetorno, setEditRetorno] = useState("");
  const [editInfo, setEditInfo] = useState("");
  const [editObs, setEditObs] = useState("");
  const [salvandoInfo, setSalvandoInfo] = useState(false);

  // Mensal
  const mesAtual = todayISO().slice(0, 7);
  const [mesRef, setMesRef] = useState(mesAtual);
  const [dataIniMensal, setDataIniMensal] = useState(`${mesAtual}-01`);
  const [dataFimMensal, setDataFimMensal] = useState(ultimoDiaMesISO(mesAtual));
  const [mensalRows, setMensalRows] = useState<RelatorioMensalRow[]>([]);
  const [empresaMensal, setEmpresaMensal] = useState("");

  // Individual
  const [ppls, setPpls] = useState<PPL[]>([]);
  const [pplId, setPplId] = useState<number>(0);
  const [dataIni, setDataIni] = useState(todayISO().slice(0, 7) + "-01");
  const [dataFim, setDataFim] = useState(todayISO());
  const [indRows, setIndRows] = useState<RelatorioIndividualRow[]>([]);
  const [indCarregado, setIndCarregado] = useState(false);

  useEffect(() => {
    api
      .listarPPLs("", false)
      .then((lista) => {
        setPpls(lista);
        if (lista.length > 0) setPplId(lista[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (aba === "folha" && dataFolha) {
      gerarFolha();
    }
  }, [aba, dataFolha]);

  useEffect(() => {
    if (aba === "mensal" && dataIniMensal && dataFimMensal) {
      gerarMensal();
    }
  }, [aba, dataIniMensal, dataFimMensal]);

  useEffect(() => {
    if (aba === "individual" && pplId && dataIni && dataFim) {
      gerarIndividual();
    }
  }, [aba, pplId, dataIni, dataFim]);

  useEffect(() => {
    function onFocus() {
      if (aba === "folha" && dataFolha) gerarFolha();
      else if (aba === "mensal" && dataIniMensal && dataFimMensal) gerarMensal();
      else if (aba === "individual" && pplId && dataIni && dataFim) gerarIndividual();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [aba, dataFolha, dataIniMensal, dataFimMensal, pplId, dataIni, dataFim]);

  async function gerarFolha() {
    setErro("");
    try {
      setFolhaRows(await api.folhaDiaria(dataFolha));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao gerar folha diária.");
    }
  }

  function abrirEditarFolha(row: FolhaDiariaRow) {
    setErro("");
    setEditFolhaRow(row);
    setEditSaida(row.saida ?? "");
    setEditRetorno(row.retorno ?? "");
    setEditInfo(row.informacao ?? "");
    setEditObs(row.observacoes ?? "");
  }

  async function handleSalvarInfoFolha(e: React.FormEvent) {
    e.preventDefault();
    if (!editFolhaRow || salvandoInfo) return;
    setErro("");
    setSalvandoInfo(true);
    try {
      await api.atualizarInfoFolhaPPL(editFolhaRow.ppl_id, {
        data: dataFolha,
        saida: editSaida,
        retorno: editRetorno,
        informacao: editInfo,
        observacoes: editObs,
      });
      setEditFolhaRow(null);
      await gerarFolha();
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : "Erro ao atualizar informação/observação."
      );
    } finally {
      setSalvandoInfo(false);
    }
  }

  async function gerarMensal() {
    if (!dataIniMensal || !dataFimMensal) return;
    if (dataIniMensal > dataFimMensal) {
      setErro("A data inicial não pode ser maior que a data final.");
      return;
    }
    setErro("");
    try {
      setMensalRows(await api.relatorioMensal(mesRef, dataIniMensal, dataFimMensal));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao gerar relatório mensal.");
    }
  }

  async function gerarIndividual() {
    if (!pplId) return;
    setErro("");
    try {
      const dados = await api.relatorioIndividual(pplId, dataIni, dataFim);
      setIndRows(dados);
      setIndCarregado(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao gerar relatório individual.");
    }
  }

  // Agrupamento Folha Diária: 1) Setores Externos, 2) Setores Internos (sempre ao final)
  const agruparEOrdenar = (rows: FolhaDiariaRow[]) => {
    const mapa = rows.reduce<Record<string, FolhaDiariaRow[]>>((acc, r) => {
      if (!acc[r.empresa]) acc[r.empresa] = [];
      acc[r.empresa].push(r);
      return acc;
    }, {});
    for (const lista of Object.values(mapa)) {
      lista.sort((a, b) => {
        const mA = extrairMinutosSaida(a.informacao);
        const mB = extrairMinutosSaida(b.informacao);
        if (mA !== null && mB === null) return -1;
        if (mA === null && mB !== null) return 1;
        if (mA !== null && mB !== null && mA !== mB) return mA - mB;
        return a.nome.localeCompare(b.nome, "pt-BR");
      });
    }
    return mapa;
  };

  const folhaPorEmpresaExterna = agruparEOrdenar(
    folhaRows.filter((r) => r.tipo !== "interno")
  );
  const folhaPorSetorInterno = agruparEOrdenar(
    folhaRows.filter((r) => r.tipo === "interno")
  );

  // Dados Mensal filtrados
  const mensalFiltrado = empresaMensal
    ? mensalRows.filter((r) => r.empresa === empresaMensal)
    : mensalRows;

  const totalDiasTrab = mensalFiltrado.reduce((s, r) => s + r.dias_trabalhados, 0);
  const totalFaltasJust = mensalFiltrado.reduce((s, r) => s + r.faltas_justificadas, 0);
  const totalFaltasInjust = mensalFiltrado.reduce((s, r) => s + r.faltas_injustificadas, 0);

  // Dados Individual
  const presencas = indRows.filter((r) => r.status === "Presente").length;
  const justificadas = indRows.filter((r) => r.status === "Falta justificada").length;
  const injustificadas = indRows.filter((r) => r.status === "Falta injustificada").length;
  const dsr = indRows.filter((r) => r.status === "DSR").length;
  const considerados = presencas + justificadas + injustificadas;
  const pct =
    considerados > 0
      ? ((presencas * 100) / considerados).toFixed(2).replace(".", ",")
      : "0,00";

  const pplSelecionado = ppls.find((p) => p.id === pplId);
  const observacoesLista = indRows.filter((r) => r.observacao && r.observacao.trim() !== "");
  const hojeBR = formatDateBR(todayISO());

  function renderBlocoFolha(
    rotulo: string,
    nomeGrupo: string,
    lista: FolhaDiariaRow[]
  ) {
    return (
      <div
        key={`${rotulo}-${nomeGrupo}`}
        className={`empresa-bloco ${
          lista.length <= 20 ? "empresa-bloco-compacta" : ""
        }`}
        style={{ marginBottom: 16 }}
      >
        <div
          className="empresa-titulo"
          style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}
        >
          {rotulo}: {nomeGrupo}
        </div>
        <div className="table-wrap">
          <table className="folha-table" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ width: 42, textAlign: "center" }}>Nº</th>
                <th style={{ width: 95 }}>Prontuário</th>
                <th style={{ width: "25%" }}>Nome</th>
                <th style={{ width: 55 }}>Aloj.</th>
                <th style={{ width: 70 }}>Saída</th>
                <th style={{ width: 70 }}>Retorno</th>
                <th style={{ width: "20%" }}>Informação</th>
                <th>Observações</th>
                <th className="no-print" style={{ width: 58, textAlign: "center" }}>
                  Editar
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((r, idx) => {
                const temObs = Boolean(
                  r.observacoes && r.observacoes.trim() !== ""
                );
                const temInfo = Boolean(
                  r.informacao && r.informacao.trim() !== ""
                );
                const rowClass = temObs
                  ? "folha-row-obs"
                  : temInfo
                  ? "folha-row-info"
                  : undefined;
                return (
                  <tr
                    key={`${rotulo}-${r.ppl_id}`}
                    className={rowClass}
                    style={
                      temObs
                        ? {
                            background: "#fef3c7",
                            color: "#92400e",
                            fontWeight: 700,
                          }
                        : temInfo
                        ? { fontWeight: 700 }
                        : undefined
                    }
                  >
                    <td style={{ textAlign: "center" }}>{idx + 1}</td>
                    <td>{r.prontuario}</td>
                    <td>{r.nome}</td>
                    <td style={{ textAlign: "center" }}>{r.alojamento || ""}</td>
                    <td style={{ textAlign: "center" }}>{r.saida || ""}</td>
                    <td style={{ textAlign: "center" }}>{r.retorno || ""}</td>
                    <td>{r.informacao || ""}</td>
                    <td>{r.observacoes || ""}</td>
                    <td className="no-print" style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => abrirEditarFolha(r)}
                        title="Editar Informação / Observação"
                        style={{ padding: "4px 8px" }}
                      >
                        <Pencil size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div
          className="empresa-assinaturas"
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 24,
            marginTop: 14,
            fontSize: 12,
          }}
        >
          <div>Liberado por: _____________________________________</div>
          <div>Recebido por: _____________________________________</div>
        </div>
      </div>
    );
  }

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
          <style>{`@media print { @page { size: A4 landscape; margin: 10mm; } }`}</style>
          <div className="no-print" style={{ marginBottom: 16 }}>
            <h3 className="card-title">Folha Diária de Saída e Retorno</h3>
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
                  Imprimir / Salvar PDF
                </button>
              )}
            </div>
          </div>

          {folhaRows.length > 0 && (
            <div className="report-paper">
              <div style={{ textAlign: "center", fontWeight: 700, fontSize: 17, marginBottom: 8 }}>
                FOLHA DIÁRIA DE SAÍDA E RETORNO
              </div>
              <div
                style={{
                  fontSize: 12,
                  paddingBottom: 6,
                  borderBottom: "1px solid #111827",
                  marginBottom: 16,
                }}
              >
                DATA: {formatDateBR(dataFolha)}
              </div>

              {Object.entries(folhaPorEmpresaExterna).map(([empresa, lista]) =>
                renderBlocoFolha("EMPRESA / CANTEIRO", empresa, lista)
              )}

              {Object.keys(folhaPorSetorInterno).length > 0 && (
                <>
                  <div
                    className="empresa-titulo"
                    style={{
                      fontWeight: 700,
                      fontSize: 13.5,
                      marginTop: 18,
                      marginBottom: 12,
                      paddingBottom: 4,
                      borderBottom: "1px solid #334155",
                    }}
                  >
                    SETORES INTERNOS
                  </div>
                  {Object.entries(folhaPorSetorInterno).map(([setor, lista]) =>
                    renderBlocoFolha("SETOR INTERNO", setor, lista)
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {aba === "mensal" && (
        <div className="card">
          <style>{`@media print { @page { size: A4 landscape; margin: 12mm; } }`}</style>
          <div className="no-print" style={{ marginBottom: 16 }}>
            <h3 className="card-title">Relatório Mensal de Frequência</h3>
            <div className="form-row">
              <div className="field" style={{ maxWidth: 190 }}>
                <label>Mês de Referência</label>
                <input
                  type="month"
                  value={mesRef}
                  onChange={(e) => {
                    const novoMes = e.target.value;
                    setMesRef(novoMes);
                    if (/^\d{4}-\d{2}$/.test(novoMes)) {
                      setDataIniMensal(`${novoMes}-01`);
                      setDataFimMensal(ultimoDiaMesISO(novoMes));
                    }
                  }}
                />
              </div>
              <div className="field" style={{ maxWidth: 170 }}>
                <label>Data de Início</label>
                <input
                  type="date"
                  value={dataIniMensal}
                  onChange={(e) => setDataIniMensal(e.target.value)}
                />
              </div>
              <div className="field" style={{ maxWidth: 170 }}>
                <label>Data de Fim</label>
                <input
                  type="date"
                  value={dataFimMensal}
                  onChange={(e) => setDataFimMensal(e.target.value)}
                />
              </div>
              {mensalRows.length > 0 && (
                <div className="field" style={{ maxWidth: 280 }}>
                  <label>Empresa / Canteiro</label>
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
                  Imprimir / Salvar PDF
                </button>
              )}
            </div>
          </div>

          {mensalFiltrado.length > 0 && (
            <div className="report-paper">
              <div className="report-banner">RELATÓRIO MENSAL DE FREQUÊNCIA</div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 16,
                  marginTop: 12,
                  fontSize: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    UNIDADE DE PROGRESSÃO DE PONTA GROSSA
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <strong>EMPRESA:</strong> {empresaMensal || "Todas"}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div>
                    <strong>REFERÊNCIA:</strong>{" "}
                    {dataIniMensal && dataFimMensal
                      ? `${formatDateBR(dataIniMensal)} a ${formatDateBR(dataFimMensal)}`
                      : formatMesExtenso(mesRef)}
                  </div>
                  <div style={{ marginTop: 4 }}>Data de emissão: {hojeBR}</div>
                </div>
              </div>

              <div className="report-section-title">RELAÇÃO INDIVIDUAL DE FREQUÊNCIA</div>

              <div className="table-wrap">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th style={{ width: 42 }}>Nº</th>
                      <th style={{ width: 110 }}>PRONTUÁRIO</th>
                      <th>NOME DO PPL</th>
                      {!empresaMensal && <th>EMPRESA</th>}
                      <th style={{ width: 185 }}>PERÍODO IMPLANTAÇÃO</th>
                      <th style={{ width: 95 }}>DIAS TRAB.</th>
                      <th style={{ width: 105 }}>FALTAS JUST.</th>
                      <th style={{ width: 110 }}>FALTAS INJUST.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mensalFiltrado.map((r, idx) => (
                      <tr key={`${r.empresa}-${r.ppl_id}`}>
                        <td>{idx + 1}</td>
                        <td>{r.prontuario}</td>
                        <td>{r.nome}</td>
                        {!empresaMensal && <td>{r.empresa}</td>}
                        <td>{r.periodo_implantacao || "-"}</td>
                        <td>{r.dias_trabalhados}</td>
                        <td>{r.faltas_justificadas}</td>
                        <td>{r.faltas_injustificadas}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="report-section-title">RESUMO GERAL</div>
              <div
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  padding: "8px 12px",
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <span>PPLs relacionados: {mensalFiltrado.length}</span>
                <span>Dias trabalhados: {totalDiasTrab}</span>
                <span>Faltas justificadas: {totalFaltasJust}</span>
                <span>Faltas injustificadas: {totalFaltasInjust}</span>
              </div>

              <div className="report-section-title">DECLARAÇÃO DE CONFERÊNCIA</div>
              <p style={{ fontSize: 12, margin: "4px 0 0", lineHeight: 1.5 }}>
                Declaramos que os registros de frequência relacionados neste documento foram
                apresentados para conferência e aprovação da empresa. Este relatório demonstra
                exclusivamente os registros de frequência, não contemplando cálculo de valores ou
                pagamentos.
              </p>

              <div className="sig-row">
                <div className="sig-box">
                  <div className="sig-line" />
                  <div style={{ fontWeight: 700 }}>RESPONSÁVEL PELA EMPRESA</div>
                  <div style={{ marginTop: 4 }}>Data: ____/____/______</div>
                </div>
                <div className="sig-box">
                  <div className="sig-line" />
                  <div style={{ fontWeight: 700 }}>RESPONSÁVEL PELA UNIDADE</div>
                  <div style={{ marginTop: 4 }}>Data: ____/____/______</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {aba === "individual" && (
        <div className="card">
          <style>{`@media print { @page { size: A4 portrait; margin: 12mm; } }`}</style>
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
                Gerar Relatório
              </button>
              {indCarregado && indRows.length > 0 && (
                <button className="btn btn-secondary" onClick={() => window.print()}>
                  Imprimir / Salvar PDF
                </button>
              )}
            </div>
          </div>

          {indCarregado && indRows.length === 0 && (
            <p style={{ color: "var(--muted)" }}>
              Não existem lançamentos para este PPL no período selecionado.
            </p>
          )}

          {indRows.length > 0 && (
            <div className="report-paper">
              <div className="report-banner">RELATÓRIO INDIVIDUAL DE FREQUÊNCIA</div>
              <div
                style={{
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: 13,
                  padding: "10px 0 8px",
                  borderBottom: "1px solid #d9e7f2",
                }}
              >
                UNIDADE DE PROGRESSÃO DE PONTA GROSSA
              </div>

              <div
                style={{
                  background: "#edf3f8",
                  padding: 12,
                  marginTop: 14,
                  borderRadius: 4,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#192d46",
                    marginBottom: 8,
                  }}
                >
                  IDENTIFICAÇÃO DO PPL
                </div>
                <div style={{ display: "flex", gap: 40, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700 }}>PRONTUÁRIO</div>
                    <div style={{ fontSize: 15 }}>{pplSelecionado?.prontuario}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700 }}>NOME</div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>
                      {pplSelecionado?.nome}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 11, marginTop: 8 }}>
                  <strong>PERÍODO:</strong> {formatDateBR(dataIni)} a {formatDateBR(dataFim)}
                </div>
              </div>

              <div className="report-section-title">RESUMO DA FREQUÊNCIA</div>
              <div className="grid-4">
                <div className="stat-card" style={{ textAlign: "center" }}>
                  <div className="stat-label" style={{ fontSize: 10 }}>
                    PRESENÇAS
                  </div>
                  <div className="stat-value" style={{ color: "#15803d", fontSize: 22 }}>
                    {presencas}
                  </div>
                </div>
                <div className="stat-card" style={{ textAlign: "center" }}>
                  <div className="stat-label" style={{ fontSize: 10 }}>
                    FALTAS JUSTIFICADAS
                  </div>
                  <div className="stat-value" style={{ color: "#b45309", fontSize: 22 }}>
                    {justificadas}
                  </div>
                </div>
                <div className="stat-card" style={{ textAlign: "center" }}>
                  <div className="stat-label" style={{ fontSize: 10 }}>
                    FALTAS INJUSTIFICADAS
                  </div>
                  <div className="stat-value" style={{ color: "#b91c1c", fontSize: 22 }}>
                    {injustificadas}
                  </div>
                </div>
                <div className="stat-card" style={{ textAlign: "center" }}>
                  <div className="stat-label" style={{ fontSize: 10 }}>
                    DSR
                  </div>
                  <div className="stat-value" style={{ color: "#475569", fontSize: 22 }}>
                    {dsr}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#eaf4ec",
                  padding: "12px 16px",
                  marginTop: 10,
                  textAlign: "center",
                  borderRadius: 4,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: "#192d46" }}>
                  PERCENTUAL DE FREQUÊNCIA
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: "#15803d", margin: "2px 0" }}>
                  {pct}%
                </div>
                <div style={{ fontSize: 11, color: "#334155" }}>
                  {presencas} presenças em {considerados} dias considerados
                </div>
              </div>

              <div className="report-section-title">HISTÓRICO DIÁRIO</div>
              <div className="table-wrap">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th style={{ width: 95 }}>DATA</th>
                      <th>EMPRESA</th>
                      <th style={{ width: 150 }}>STATUS</th>
                      <th>OBSERVAÇÃO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {indRows.map((r) => (
                      <tr key={r.data}>
                        <td>{formatDateBR(r.data)}</td>
                        <td>{r.empresa}</td>
                        <td>{r.status}</td>
                        <td>{r.observacao || ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {observacoesLista.length > 0 && (
                <>
                  <div className="report-section-title">JUSTIFICATIVAS E OBSERVAÇÕES</div>
                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      padding: "8px 12px",
                      fontSize: 12,
                    }}
                  >
                    {observacoesLista.map((o) => (
                      <div key={o.data} style={{ marginBottom: 4 }}>
                        {formatDateBR(o.data)} - {o.status}: {o.observacao}
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div
                style={{
                  marginTop: 20,
                  fontSize: 11,
                  color: "#475569",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>Emitido em: {hojeBR}</span>
                <span>Unidade de Progressão de Ponta Grossa</span>
              </div>
            </div>
          )}
        </div>
      )}

      {editFolhaRow && (
        <Modal
          title="Editar Informação e Observação"
          onClose={() => !salvandoInfo && setEditFolhaRow(null)}
          maxWidth={520}
          closeOnBackdrop={false}
        >
          <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--muted)" }}>
            PPL: <strong>{editFolhaRow.prontuario} — {editFolhaRow.nome}</strong>
          </p>
          <form
            onSubmit={handleSalvarInfoFolha}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <div className="form-row">
              <div className="field">
                <label>Saída</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={editSaida}
                    onChange={(e) => setEditSaida(e.target.value)}
                    placeholder="Ex.: 07:30"
                    autoFocus
                  />
                  {editSaida && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditSaida("")}
                      title="Remover saída"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>

              <div className="field">
                <label>Chegada / Retorno</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={editRetorno}
                    onChange={(e) => setEditRetorno(e.target.value)}
                    placeholder="Ex.: 17:00"
                  />
                  {editRetorno && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditRetorno("")}
                      title="Remover chegada"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="field">
              <label>Informação</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={editInfo}
                  onChange={(e) => setEditInfo(e.target.value)}
                  placeholder="Ex.: Consulta médica, audiência..."
                />
                {editInfo && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditInfo("")}
                    title="Remover informação"
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>

            <div className="field">
              <label>Observações</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={editObs}
                  onChange={(e) => setEditObs(e.target.value)}
                  placeholder="Observação do PPL na folha diária"
                />
                {editObs && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditObs("")}
                    title="Remover observação"
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditFolhaRow(null)}
                disabled={salvandoInfo}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={salvandoInfo}
              >
                {salvandoInfo ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar"
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
