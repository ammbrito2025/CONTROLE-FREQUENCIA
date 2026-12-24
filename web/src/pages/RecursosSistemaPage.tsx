import { useEffect, useState } from "react";
import {
  Activity,
  Database,
  Eye,
  HardDrive,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
} from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type {
  AuditoriaItem,
  RecursosSistemaResponse,
  UsuarioItem,
} from "../types";

type SubAba = "recursos" | "auditoria";

const ACAO_LABELS: Record<string, string> = {
  LOGIN: "Login no sistema",
  PRIMEIRO_ACESSO: "Primeiro acesso",
  INSERT: "Cadastro",
  UPDATE: "Edição",
  STATUS: "Alteração de status",
  RESET_SENHA: "Redefinição de senha",
  IMPLANTAR_LOTE: "Implantação em lote",
  TRANSFERIR_LOTE: "Transferência em lote",
  DESIMPLANTAR_LOTE: "Desimplantação em lote",
  REGISTRAR_LOTE: "Lançamento de frequência",
  CORRIGIR_FREQUENCIA: "Edição de frequência",
  SINCRONIZAR_SIGEP: "Sincronia SIGEP",
  PULAR_SINCRONIA: "Pulo de sincronia (emergência)",
};

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 2).replace(".", ",")} ${units[idx]}`;
}

function formatDateTimeBR(iso: string): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR");
}

function formatJsonPretty(raw: string | null): string {
  if (!raw) return "—";
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function RecursosSistemaPage() {
  const [subAba, setSubAba] = useState<SubAba>("recursos");

  const [dados, setDados] = useState<RecursosSistemaResponse | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Auditoria
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [auditoria, setAuditoria] = useState<AuditoriaItem[]>([]);
  const [carregandoAud, setCarregandoAud] = useState(false);
  const [filtroUsuarioId, setFiltroUsuarioId] = useState<string>("");
  const [filtroTabela, setFiltroTabela] = useState<string>("");
  const [filtroAcao, setFiltroAcao] = useState<string>("");
  const [filtroDataIni, setFiltroDataIni] = useState<string>("");
  const [filtroDataFim, setFiltroDataFim] = useState<string>("");
  const [eventoDetalhe, setEventoDetalhe] = useState<AuditoriaItem | null>(null);

  async function carregarRecursos() {
    setCarregando(true);
    setErro("");
    try {
      const res = await api.obterRecursosSistema();
      setDados(res);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar recursos do sistema.");
    } finally {
      setCarregando(false);
    }
  }

  async function carregarAuditoria() {
    setCarregandoAud(true);
    setErro("");
    try {
      const lista = await api.listarAuditoria({
        usuarioId: filtroUsuarioId ? Number(filtroUsuarioId) : undefined,
        tabela: filtroTabela || undefined,
        acao: filtroAcao || undefined,
        dataInicial: filtroDataIni || undefined,
        dataFinal: filtroDataFim || undefined,
        limite: 150,
      });
      setAuditoria(lista);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar auditoria.");
    } finally {
      setCarregandoAud(false);
    }
  }

  useEffect(() => {
    carregarRecursos();
    api
      .listarUsuarios()
      .then(setUsuarios)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (subAba === "auditoria" && auditoria.length === 0) {
      carregarAuditoria();
    }
  }, [subAba]);

  const pctUso = dados
    ? Math.min(100, (dados.banco.database_size_bytes / dados.banco.limite_plano_bytes) * 100)
    : 0;
  const maxTabelaBytes = dados
    ? Math.max(1, ...(dados.banco.top_tabelas ?? []).map((t) => t.tamanho_total_bytes))
    : 1;

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${subAba === "recursos" ? "active" : ""}`}
          onClick={() => setSubAba("recursos")}
        >
          Banco de Dados & Recursos
        </button>
        <button
          type="button"
          className={`tab-btn ${subAba === "auditoria" ? "active" : ""}`}
          onClick={() => setSubAba("auditoria")}
        >
          Auditoria Completa (Acessos e Ações)
        </button>
      </div>

      {subAba === "recursos" && (
        <>
          {carregando && !dados ? (
            <div className="card">
              <p style={{ margin: 0 }}>Carregando métricas do banco de dados...</p>
            </div>
          ) : dados ? (
            <>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 13.5, color: "var(--muted)" }}>
                  PostgreSQL <strong>{dados.banco.postgres_version}</strong> — Supabase Cloud
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={carregarRecursos}
                  disabled={carregando}
                >
                  <RefreshCw size={15} className={carregando ? "spin" : undefined} />
                  Atualizar Métricas
                </button>
              </div>

              <div className="grid-4" style={{ marginBottom: 20 }}>
                <div className="card" style={{ marginBottom: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: "var(--muted)",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <HardDrive size={15} />
                    ARMAZENAMENTO USADO
                  </div>
                  <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
                    {dados.banco.database_size_pretty}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    {pctUso.toFixed(2).replace(".", ",")}% de{" "}
                    {formatBytes(dados.banco.limite_plano_bytes)}
                  </div>
                  <div
                    style={{
                      height: 6,
                      background: "#e2e8f0",
                      borderRadius: 999,
                      marginTop: 8,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.max(2, pctUso)}%`,
                        background: pctUso > 80 ? "var(--danger)" : "var(--navy-700)",
                      }}
                    />
                  </div>
                </div>

                <div className="card" style={{ marginBottom: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: "var(--muted)",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <Server size={15} />
                    CONEXÕES ATIVAS
                  </div>
                  <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
                    {dados.banco.conexoes_ativas}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    Sessões simultâneas no Postgres
                  </div>
                </div>

                <div className="card" style={{ marginBottom: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: "var(--muted)",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <Activity size={15} />
                    ACESSOS / EVENTOS (24H)
                  </div>
                  <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
                    {dados.acessos.eventos_24h}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    Total histórico: {dados.acessos.auditoria_total} registros
                  </div>
                </div>

                <div className="card" style={{ marginBottom: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: "var(--muted)",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <Database size={15} />
                    BASE OPERACIONAL
                  </div>
                  <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
                    {dados.resumo.ppls_ativos} PPLs
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    {dados.resumo.implantacoes_ativas} implantados ·{" "}
                    {dados.resumo.frequencias_total} freq. · {dados.resumo.usuarios_ativos}{" "}
                    usuários
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="card-title">
                  Ranking das 8 Tabelas que Ocupam Mais Espaço no Banco
                </h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 42 }}>#</th>
                        <th>Tabela</th>
                        <th>Linhas</th>
                        <th>Dados</th>
                        <th>Índices</th>
                        <th>Tamanho Total</th>
                        <th style={{ minWidth: 130 }}>Uso Relativo</th>
                        <th>Leituras (Seq / Idx)</th>
                        <th>Escritas (Ins/Upd/Del)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dados.banco.top_tabelas.map((t, idx) => {
                        const barPct = Math.max(
                          4,
                          Math.round((t.tamanho_total_bytes / maxTabelaBytes) * 100)
                        );
                        return (
                          <tr key={t.tabela}>
                            <td>{idx + 1}º</td>
                            <td>
                              <code>{t.tabela}</code>
                            </td>
                            <td>{t.linhas_estimadas}</td>
                            <td>{formatBytes(t.tamanho_dados_bytes)}</td>
                            <td>{formatBytes(t.tamanho_indices_bytes)}</td>
                            <td>
                              <strong>{t.tamanho_total_pretty}</strong>
                            </td>
                            <td>
                              <div
                                style={{
                                  height: 8,
                                  background: "#e2e8f0",
                                  borderRadius: 999,
                                  overflow: "hidden",
                                }}
                              >
                                <div
                                  style={{
                                    height: "100%",
                                    width: `${barPct}%`,
                                    background: "var(--navy-700)",
                                  }}
                                />
                              </div>
                            </td>
                            <td>
                              {t.leituras_seq} / {t.leituras_idx}
                            </td>
                            <td>
                              {t.insercoes} / {t.atualizacoes} / {t.exclusoes}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 14,
                    }}
                  >
                    <h3 className="card-title" style={{ margin: 0 }}>
                      Últimos Acessos e Ações
                    </h3>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSubAba("auditoria")}
                    >
                      Ver Auditoria Completa
                    </button>
                  </div>
                  {dados.acessos.ultimos_eventos.length === 0 ? (
                    <p style={{ color: "var(--muted)", margin: 0 }}>
                      Nenhum evento registrado ainda.
                    </p>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Data/Hora</th>
                            <th>Usuário</th>
                            <th>Ação</th>
                            <th>Tabela</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dados.acessos.ultimos_eventos.map((ev) => (
                            <tr key={ev.id}>
                              <td style={{ fontSize: 12.5 }}>
                                {formatDateTimeBR(ev.data_hora)}
                              </td>
                              <td>
                                {ev.usuario_nome}{" "}
                                <span style={{ fontSize: 11.5, color: "var(--muted)" }}>
                                  ({ev.usuario_login})
                                </span>
                              </td>
                              <td>
                                <span className="badge badge-blue">
                                  {ACAO_LABELS[ev.acao] ?? ev.acao}
                                </span>
                              </td>
                              <td>
                                <code>{ev.tabela}</code>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="card">
                  <h3 className="card-title">
                    Monitoramento de Layout SIGEP ({dados.sigep_analises.total_divergencias}{" "}
                    divergência
                    {dados.sigep_analises.total_divergencias === 1 ? "" : "s"})
                  </h3>
                  {dados.sigep_analises.ultimas.length === 0 ? (
                    <p style={{ color: "var(--muted)", margin: 0 }}>
                      Nenhuma análise de arquivo SIGEP registrada até o momento.
                    </p>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Data/Hora</th>
                            <th>Arquivo</th>
                            <th>Status</th>
                            <th>Extraídos</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dados.sigep_analises.ultimas.map((a) => (
                            <tr key={a.id}>
                              <td style={{ fontSize: 12.5 }}>
                                {formatDateTimeBR(a.criado_em)}
                              </td>
                              <td style={{ fontSize: 12.5 }}>{a.arquivo_nome || "-"}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    !a.valido
                                      ? "badge-red"
                                      : a.tem_divergencias
                                      ? "badge-amber"
                                      : "badge-green"
                                  }`}
                                >
                                  {!a.valido
                                    ? "Recusado"
                                    : a.tem_divergencias
                                    ? "Com divergências"
                                    : "OK"}
                                </span>
                              </td>
                              <td>{a.total_extraido}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </>
      )}

      {subAba === "auditoria" && (
        <>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <ShieldCheck size={18} color="var(--navy-800)" />
              <h3 className="card-title" style={{ margin: 0 }}>
                Filtros de Auditoria (Visível apenas para Administradores)
              </h3>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Usuário</label>
                <select
                  value={filtroUsuarioId}
                  onChange={(e) => setFiltroUsuarioId(e.target.value)}
                >
                  <option value="">Todos os usuários</option>
                  {usuarios.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome} ({u.login})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Tabela</label>
                <select
                  value={filtroTabela}
                  onChange={(e) => setFiltroTabela(e.target.value)}
                >
                  <option value="">Todas</option>
                  <option value="usuarios">usuarios</option>
                  <option value="frequencias">frequencias</option>
                  <option value="implantacoes">implantacoes</option>
                  <option value="ppls">ppls</option>
                  <option value="setores">setores</option>
                  <option value="sincronizacoes_sigep">sincronizacoes_sigep</option>
                </select>
              </div>

              <div className="field">
                <label>Ação</label>
                <select
                  value={filtroAcao}
                  onChange={(e) => setFiltroAcao(e.target.value)}
                >
                  <option value="">Todas</option>
                  {Object.entries(ACAO_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field" style={{ maxWidth: 165 }}>
                <label>Data Inicial</label>
                <input
                  type="date"
                  value={filtroDataIni}
                  onChange={(e) => setFiltroDataIni(e.target.value)}
                />
              </div>

              <div className="field" style={{ maxWidth: 165 }}>
                <label>Data Final</label>
                <input
                  type="date"
                  value={filtroDataFim}
                  onChange={(e) => setFiltroDataFim(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={carregarAuditoria}
                disabled={carregandoAud}
              >
                <Search size={15} />
                {carregandoAud ? "Consultando..." : "Filtrar"}
              </button>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">
              Registros de Auditoria ({auditoria.length})
            </h3>
            {carregandoAud ? (
              <p>Carregando registros...</p>
            ) : auditoria.length === 0 ? (
              <p style={{ color: "var(--muted)", margin: 0 }}>
                Nenhum registro encontrado para os filtros informados.
              </p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Data / Hora</th>
                      <th>Usuário</th>
                      <th>Ação</th>
                      <th>Tabela</th>
                      <th>Reg. ID</th>
                      <th>Detalhes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditoria.map((ev) => (
                      <tr key={ev.id}>
                        <td style={{ whiteSpace: "nowrap", fontSize: 13 }}>
                          {formatDateTimeBR(ev.data_hora)}
                        </td>
                        <td>
                          <strong>{ev.usuario_nome}</strong>{" "}
                          <span style={{ fontSize: 12, color: "var(--muted)" }}>
                            ({ev.usuario_login})
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-blue">
                            {ACAO_LABELS[ev.acao] ?? ev.acao}
                          </span>
                        </td>
                        <td>
                          <code>{ev.tabela}</code>
                        </td>
                        <td>{ev.registro_id || "—"}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEventoDetalhe(ev)}
                          >
                            <Eye size={13} />
                            Detalhes
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {eventoDetalhe && (
        <Modal
          title={`Detalhes da Auditoria #${eventoDetalhe.id}`}
          onClose={() => setEventoDetalhe(null)}
          maxWidth={640}
        >
          <div style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 14 }}>
            <div>
              <strong>Data / Hora:</strong> {formatDateTimeBR(eventoDetalhe.data_hora)}
            </div>
            <div>
              <strong>Usuário:</strong> {eventoDetalhe.usuario_nome} (
              {eventoDetalhe.usuario_login})
            </div>
            <div>
              <strong>Ação:</strong> {ACAO_LABELS[eventoDetalhe.acao] ?? eventoDetalhe.acao}{" "}
              (<code>{eventoDetalhe.acao}</code>)
            </div>
            <div>
              <strong>Tabela / Registro ID:</strong> <code>{eventoDetalhe.tabela}</code> /{" "}
              {eventoDetalhe.registro_id || "—"}
            </div>
          </div>

          <div className="grid-2">
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Dados Anteriores
              </div>
              <pre
                style={{
                  background: "#f8fafc",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: 10,
                  fontSize: 12,
                  overflowX: "auto",
                  margin: 0,
                  maxHeight: 240,
                }}
              >
                {formatJsonPretty(eventoDetalhe.dados_anteriores)}
              </pre>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Dados Novos
              </div>
              <pre
                style={{
                  background: "#f8fafc",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: 10,
                  fontSize: 12,
                  overflowX: "auto",
                  margin: 0,
                  maxHeight: 240,
                }}
              >
                {formatJsonPretty(eventoDetalhe.dados_novos)}
              </pre>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setEventoDetalhe(null)}
            >
              Fechar
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
