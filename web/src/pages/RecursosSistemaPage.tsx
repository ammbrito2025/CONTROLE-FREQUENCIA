import { useEffect, useState } from "react";
import { Activity, Database, HardDrive, RefreshCw, Server } from "lucide-react";
import { api } from "../api";
import type { RecursosSistemaResponse } from "../types";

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

export function RecursosSistemaPage() {
  const [dados, setDados] = useState<RecursosSistemaResponse | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  async function carregar() {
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

  useEffect(() => {
    carregar();
  }, []);

  if (carregando && !dados) {
    return (
      <div className="card">
        <p style={{ margin: 0 }}>Carregando métricas do banco de dados...</p>
      </div>
    );
  }

  if (erro && !dados) {
    return <div className="alert alert-error">{erro}</div>;
  }

  if (!dados) return null;

  const { banco, resumo, acessos, sigep_analises } = dados;
  const pctUso = Math.min(
    100,
    (banco.database_size_bytes / banco.limite_plano_bytes) * 100
  );
  const maxTabelaBytes = Math.max(
    1,
    ...(banco.top_tabelas ?? []).map((t) => t.tamanho_total_bytes)
  );

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}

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
          PostgreSQL <strong>{banco.postgres_version}</strong> — Supabase Cloud
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={carregar}
          disabled={carregando}
        >
          <RefreshCw size={15} className={carregando ? "spin" : undefined} />
          Atualizar Métricas
        </button>
      </div>

      {/* Cards de resumo técnico */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 12, fontWeight: 700 }}>
            <HardDrive size={15} />
            ARMAZENAMENTO USADO
          </div>
          <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
            {banco.database_size_pretty}
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
            {pctUso.toFixed(2).replace(".", ",")}% de {formatBytes(banco.limite_plano_bytes)}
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
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 12, fontWeight: 700 }}>
            <Server size={15} />
            CONEXÕES ATIVAS
          </div>
          <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
            {banco.conexoes_ativas}
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
            Sessões simultâneas no Postgres
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 12, fontWeight: 700 }}>
            <Activity size={15} />
            ACESSOS / EVENTOS (24H)
          </div>
          <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
            {acessos.eventos_24h}
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
            Total histórico: {acessos.auditoria_total} registros
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 12, fontWeight: 700 }}>
            <Database size={15} />
            BASE OPERACIONAL
          </div>
          <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>
            {resumo.ppls_ativos} PPLs
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
            {resumo.implantacoes_ativas} implantados · {resumo.frequencias_total} freq. ·{" "}
            {resumo.usuarios_ativos} usuários
          </div>
        </div>
      </div>

      {/* Ranking das 8 tabelas que ocupam mais espaço */}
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
              {banco.top_tabelas.map((t, idx) => {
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
        {/* Últimos acessos e ações */}
        <div className="card">
          <h3 className="card-title">Últimos Acessos e Ações Registradas</h3>
          {acessos.ultimos_eventos.length === 0 ? (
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
                  {acessos.ultimos_eventos.map((ev) => (
                    <tr key={ev.id}>
                      <td style={{ fontSize: 12.5 }}>{formatDateTimeBR(ev.data_hora)}</td>
                      <td>
                        {ev.usuario_nome}{" "}
                        <span style={{ fontSize: 11.5, color: "var(--muted)" }}>
                          ({ev.usuario_login})
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-blue">{ev.acao}</span>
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

        {/* Análises de layout SIGEP */}
        <div className="card">
          <h3 className="card-title">
            Monitoramento de Layout SIGEP ({sigep_analises.total_divergencias} divergência
            {sigep_analises.total_divergencias === 1 ? "" : "s"})
          </h3>
          {sigep_analises.ultimas.length === 0 ? (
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
                  {sigep_analises.ultimas.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontSize: 12.5 }}>{formatDateTimeBR(a.criado_em)}</td>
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
    </div>
  );
}
