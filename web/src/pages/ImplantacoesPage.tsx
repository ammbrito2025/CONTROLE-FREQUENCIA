import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api";
import type { ImplantacaoAtiva, PPLDisponivel, Setor } from "../types";
import { formatDateBR, todayISO } from "../utils/date";

type Modo = "implantar" | "transferir" | "desimplantar";
const MAX_PRONTUARIOS = 20;

export function ImplantacoesPage() {
  const [modo, setModo] = useState<Modo>("implantar");
  const [ativas, setAtivas] = useState<ImplantacaoAtiva[]>([]);
  const [disponiveis, setDisponiveis] = useState<PPLDisponivel[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);

  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [setorId, setSetorId] = useState<number>(0);
  const [dataRef, setDataRef] = useState<string>(todayISO());
  const [motivo, setMotivo] = useState("");
  const [filtroEmpresa, setFiltroEmpresa] = useState("");

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [processando, setProcessando] = useState(false);

  async function carregar() {
    setCarregando(true);
    try {
      const [a, d, s] = await Promise.all([
        api.listarImplantacoesAtivas(),
        api.listarPPLsDisponiveis(),
        api.listarSetores(true),
      ]);
      setAtivas(a);
      setDisponiveis(d);
      setSetores(s);
      if (s.length > 0 && setorId === 0) setSetorId(s[0].id);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar dados.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function trocarModo(novo: Modo) {
    setModo(novo);
    setSelecionados([]);
    setMotivo("");
    setErro("");
    setSucesso("");
  }

  function toggleSelecionado(pplId: number) {
    setSelecionados((prev) => {
      if (prev.includes(pplId)) {
        return prev.filter((id) => id !== pplId);
      }
      if (prev.length >= MAX_PRONTUARIOS) {
        setErro(`O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`);
        return prev;
      }
      setErro("");
      return [...prev, pplId];
    });
  }

  async function handleExecutar(e: React.FormEvent) {
    e.preventDefault();
    if (processando) return;
    if (selecionados.length > MAX_PRONTUARIOS) {
      setErro(`O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`);
      return;
    }
    setErro("");
    setSucesso("");
    setProcessando(true);
    try {
      if (modo === "implantar") {
        await api.implantarLote({
          pplIds: selecionados,
          setorId,
          dataInicio: dataRef,
          motivo,
        });
        setSucesso("PPL(s) implantado(s) com sucesso.");
      } else if (modo === "transferir") {
        await api.transferirLote({
          pplIds: selecionados,
          novoSetorId: setorId,
          dataTransferencia: dataRef,
          motivo,
        });
        setSucesso("PPL(s) transferido(s) com sucesso.");
      } else {
        await api.desimplantarLote({
          pplIds: selecionados,
          dataFim: dataRef,
          motivo,
        });
        setSucesso("PPL(s) desimplantado(s) com sucesso.");
      }
      setSelecionados([]);
      setMotivo("");
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro na operação.");
    } finally {
      setProcessando(false);
    }
  }

  const ativasFiltradas = filtroEmpresa
    ? ativas.filter((a) => a.empresa === filtroEmpresa)
    : ativas;

  const listaSelecao =
    modo === "implantar"
      ? disponiveis.map((d) => ({
          ppl_id: d.id,
          prontuario: d.prontuario,
          nome: d.nome,
          info: "Disponível",
        }))
      : ativasFiltradas.map((a) => ({
          ppl_id: a.ppl_id,
          prontuario: a.prontuario,
          nome: a.ppl_nome,
          info: `${a.empresa} (desde ${formatDateBR(a.data_inicio)})`,
        }));

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <div className="tabs">
        <button
          className={`tab-btn ${modo === "implantar" ? "active" : ""}`}
          onClick={() => trocarModo("implantar")}
        >
          Implantar PPLs
        </button>
        <button
          className={`tab-btn ${modo === "transferir" ? "active" : ""}`}
          onClick={() => trocarModo("transferir")}
        >
          Transferir PPLs
        </button>
        <button
          className={`tab-btn ${modo === "desimplantar" ? "active" : ""}`}
          onClick={() => trocarModo("desimplantar")}
        >
          Desimplantar PPLs
        </button>
      </div>

      <div className="card">
        <h3 className="card-title">
          {modo === "implantar" && "Nova Implantação em Lote"}
          {modo === "transferir" && "Transferência de Empresa / Canteiro em Lote"}
          {modo === "desimplantar" && "Desimplantação em Lote"}
        </h3>

        <form onSubmit={handleExecutar}>
          <div className="form-row">
            {modo !== "desimplantar" && (
              <div className="field">
                <label>
                  {modo === "implantar" ? "Empresa / Canteiro" : "Nova Empresa / Canteiro"}
                </label>
                <select
                  value={setorId}
                  onChange={(e) => setSetorId(Number(e.target.value))}
                  required
                >
                  {setores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="field" style={{ maxWidth: 200 }}>
              <label>
                {modo === "implantar" && "Data de Início"}
                {modo === "transferir" && "Data da Transferência"}
                {modo === "desimplantar" && "Data da Desimplantação"}
              </label>
              <input
                type="date"
                value={dataRef}
                onChange={(e) => setDataRef(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>
                {modo === "desimplantar" ? "Motivo (obrigatório)" : "Motivo / Observação"}
              </label>
              <input
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                required={modo === "desimplantar"}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={selecionados.length === 0 || processando}
            >
              {processando ? (
                <>
                  <Loader2 size={16} className="spin" />
                  {modo === "implantar"
                    ? "Implantando..."
                    : modo === "transferir"
                    ? "Transferindo..."
                    : "Desimplantando..."}
                </>
              ) : (
                `Confirmar (${selecionados.length} selecionado${
                  selecionados.length === 1 ? "" : "s"
                })`
              )}
            </button>
          </div>
        </form>

        <div style={{ marginTop: 18 }}>
          {modo !== "implantar" && (
            <div style={{ marginBottom: 10, display: "flex", gap: 10, alignItems: "center" }}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Filtrar empresa atual:</label>
              <select
                value={filtroEmpresa}
                onChange={(e) => setFiltroEmpresa(e.target.value)}
                style={{ maxWidth: 260 }}
              >
                <option value="">Todas</option>
                {Array.from(new Set(ativas.map((a) => a.empresa)))
                  .sort()
                  .map((emp) => (
                    <option key={emp} value={emp}>
                      {emp}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {carregando ? (
            <p>Carregando...</p>
          ) : listaSelecao.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              Nenhum PPL disponível para esta operação.
            </p>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 340, overflowY: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>
                      <input
                        type="checkbox"
                        checked={
                          listaSelecao.length > 0 &&
                          selecionados.length === listaSelecao.length
                        }
                        onChange={(e) => {
                          if (!e.target.checked) {
                            setSelecionados([]);
                            setErro("");
                            return;
                          }
                          if (listaSelecao.length > MAX_PRONTUARIOS) {
                            setErro(
                              `O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários. Foram selecionados os 20 primeiros.`
                            );
                            setSelecionados(
                              listaSelecao.slice(0, MAX_PRONTUARIOS).map((i) => i.ppl_id)
                            );
                          } else {
                            setErro("");
                            setSelecionados(listaSelecao.map((i) => i.ppl_id));
                          }
                        }}
                      />
                    </th>
                    <th>Prontuário</th>
                    <th>Nome</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {listaSelecao.map((item) => (
                    <tr key={item.ppl_id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selecionados.includes(item.ppl_id)}
                          onChange={() => toggleSelecionado(item.ppl_id)}
                        />
                      </td>
                      <td>{item.prontuario}</td>
                      <td>{item.nome}</td>
                      <td>{item.info}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Implantações Ativas ({ativas.length})</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Prontuário</th>
                <th>PPL</th>
                <th>Empresa / Canteiro</th>
                <th>Data Início</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {ativas.map((a) => (
                <tr key={a.implantacao_id}>
                  <td>{a.prontuario}</td>
                  <td>{a.ppl_nome}</td>
                  <td>{a.empresa}</td>
                  <td>{formatDateBR(a.data_inicio)}</td>
                  <td>{a.motivo || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
