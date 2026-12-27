import { useEffect, useState } from "react";
import { AlertTriangle, Building2, Loader2, Pencil, Trash2 } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type { Setor } from "../types";

export function SetoresPage({ ehAdmin = false }: { ehAdmin?: boolean }) {
  const [setores, setSetores] = useState<Setor[]>([]);
  const [modalAberto, setModalAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Modal de exclusão segura (apenas Administrador)
  const [setorExcluir, setSetorExcluir] = useState<Setor | null>(null);
  const [confirmacaoNome, setConfirmacaoNome] = useState("");
  const [confirmouCiente, setConfirmouCiente] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState("");

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function carregar() {
    setCarregando(true);
    try {
      const lista = await api.listarSetores(false);
      setSetores(lista);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar setores.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrirNovo() {
    setErro("");
    setEditId(null);
    setNome("");
    setModalAberto(true);
  }

  function abrirEditar(s: Setor) {
    setErro("");
    setEditId(s.id);
    setNome(s.nome);
    setModalAberto(true);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (salvando) return;
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      if (editId) {
        await api.editarSetor(editId, nome);
        setSucesso("Empresa/canteiro atualizado com sucesso.");
      } else {
        await api.adicionarSetor(nome);
        setSucesso("Empresa/canteiro cadastrado com sucesso.");
      }
      setModalAberto(false);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleStatus(setor: Setor) {
    setErro("");
    setSucesso("");
    try {
      await api.alterarStatusSetor(setor.id, !setor.ativo);
      setSucesso(
        `Empresa/canteiro "${setor.nome}" ${setor.ativo ? "inativado" : "ativado"}.`
      );
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao alterar status.");
    }
  }

  function abrirExcluir(setor: Setor) {
    if (!ehAdmin) return;
    setErro("");
    setSucesso("");
    setErroExcluir("");
    setConfirmacaoNome("");
    setConfirmouCiente(false);
    setSetorExcluir(setor);
  }

  async function handleConfirmarExclusao(e: React.FormEvent) {
    e.preventDefault();
    if (!ehAdmin || !setorExcluir || excluindo) return;
    if (confirmacaoNome.trim() !== setorExcluir.nome || !confirmouCiente) {
      setErroExcluir("Preencha o nome exato da empresa e marque a caixa de confirmação.");
      return;
    }
    setErroExcluir("");
    setExcluindo(true);
    try {
      await api.excluirSetor(setorExcluir.id, confirmacaoNome.trim());
      const nomeExcluido = setorExcluir.nome;
      setSetorExcluir(null);
      setSucesso(`Empresa/canteiro "${nomeExcluido}" excluído permanentemente.`);
      await carregar();
    } catch (err) {
      setErroExcluir(
        err instanceof Error ? err.message : "Erro ao excluir empresa/canteiro."
      );
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <div className="card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <h3 className="card-title" style={{ margin: 0 }}>
            Empresas / Canteiros Cadastrados ({setores.length})
          </h3>
          <button type="button" className="btn btn-primary" onClick={abrirNovo}>
            <Building2 size={16} />
            Nova Empresa / Canteiro
          </button>
        </div>

        {carregando ? (
          <p>Carregando...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {setores.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>{s.nome}</td>
                    <td>
                      <span className={`badge ${s.ativo ? "badge-green" : "badge-red"}`}>
                        {s.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => abrirEditar(s)}
                      >
                        <Pencil size={13} />
                        Editar
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${s.ativo ? "btn-danger" : "btn-success"}`}
                        onClick={() => handleStatus(s)}
                      >
                        {s.ativo ? "Inativar" : "Ativar"}
                      </button>
                      {ehAdmin && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => abrirExcluir(s)}
                          title="Excluir empresa permanentemente (apenas Administrador)"
                        >
                          <Trash2 size={13} />
                          Excluir
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalAberto && (
        <Modal
          title={editId ? "Editar Empresa / Canteiro" : "Nova Empresa / Canteiro"}
          onClose={() => !salvando && setModalAberto(false)}
          maxWidth={460}
        >
          <form onSubmit={handleSalvar}>
            <div className="field">
              <label>Nome da Empresa / Canteiro</label>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Haiar Transportes"
                autoFocus
                required
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalAberto(false)}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={salvando}>
                {salvando ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Salvando...
                  </>
                ) : editId ? (
                  "Salvar Alteração"
                ) : (
                  "Cadastrar"
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {setorExcluir && ehAdmin && (
        <Modal
          title="Excluir Empresa / Canteiro"
          onClose={() => !excluindo && setSetorExcluir(null)}
          maxWidth={500}
          closeOnBackdrop={false}
        >
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              borderRadius: 8,
              padding: "12px 14px",
              fontSize: 13.5,
              lineHeight: 1.5,
              marginBottom: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, marginBottom: 4 }}>
              <AlertTriangle size={17} />
              Atenção: Exclusão Permanente
            </div>
            Você está prestes a excluir <strong>{setorExcluir.nome}</strong> e todo o
            histórico encerrado de implantações e frequências vinculado a esta empresa.
            <br />
            Empresas com PPLs atualmente implantados são bloqueadas automaticamente.
          </div>

          {erroExcluir && <div className="alert alert-error">{erroExcluir}</div>}

          <form
            onSubmit={handleConfirmarExclusao}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <div className="field">
              <label>
                Para confirmar, digite exatamente:{" "}
                <strong style={{ color: "#991b1b" }}>{setorExcluir.nome}</strong>
              </label>
              <input
                value={confirmacaoNome}
                onChange={(e) => setConfirmacaoNome(e.target.value)}
                placeholder="Digite o nome exato da empresa"
                autoFocus
                required
              />
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={confirmouCiente}
                onChange={(e) => setConfirmouCiente(e.target.checked)}
                style={{ marginTop: 3 }}
              />
              <span>
                Estou ciente de que esta exclusão é permanente e não poderá ser desfeita.
              </span>
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSetorExcluir(null)}
                disabled={excluindo}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-danger"
                disabled={
                  excluindo ||
                  !confirmouCiente ||
                  confirmacaoNome.trim() !== setorExcluir.nome
                }
              >
                {excluindo ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Excluindo...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Excluir Permanentemente
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
