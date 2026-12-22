import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Building2,
  ClipboardCheck,
  FileBarChart2,
  LogOut,
  Shield,
  Users,
} from "lucide-react";
import { api, getToken, setToken } from "./api";
import { FrequenciaPage } from "./pages/FrequenciaPage";
import { ImplantacoesPage } from "./pages/ImplantacoesPage";
import { LoginPage } from "./pages/LoginPage";
import { PPLsPage } from "./pages/PPLsPage";
import { RelatoriosPage } from "./pages/RelatoriosPage";
import { SetoresPage } from "./pages/SetoresPage";
import { UsuariosPage } from "./pages/UsuariosPage";
import type { UsuarioSessao } from "./types";

type PageKey =
  | "frequencia"
  | "implantacoes"
  | "ppls"
  | "setores"
  | "relatorios"
  | "usuarios";

const PAGE_TITLES: Record<PageKey, string> = {
  frequencia: "Registrar Frequência",
  implantacoes: "Implantação / Transferência de PPLs",
  ppls: "Cadastro de PPLs",
  setores: "Empresas / Canteiros",
  relatorios: "Relatórios",
  usuarios: "Gerenciar Usuários",
};

export default function App() {
  const [carregando, setCarregando] = useState(true);
  const [existeUsuario, setExisteUsuario] = useState(true);
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [pagina, setPagina] = useState<PageKey>("frequencia");

  useEffect(() => {
    async function init() {
      try {
        const status = await api.authStatus();
        setExisteUsuario(status.existeUsuario);
        if (status.existeUsuario && getToken()) {
          const me = await api.me();
          setUsuario(me.user);
        }
      } catch {
        setToken(null);
        setUsuario(null);
      } finally {
        setCarregando(false);
      }
    }
    init();
  }, []);

  function sair() {
    setToken(null);
    setUsuario(null);
  }

  if (carregando) {
    return (
      <div className="login-wrapper">
        <div className="login-card" style={{ textAlign: "center" }}>
          <p style={{ margin: 0 }}>Conectando ao sistema...</p>
        </div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <LoginPage
        existeUsuario={existeUsuario}
        onSuccess={(u) => {
          setExisteUsuario(true);
          setUsuario(u);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>CONTROLE DE FREQUÊNCIA</h1>
          <p>Unidade de Progressão</p>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`nav-item ${pagina === "frequencia" ? "active" : ""}`}
            onClick={() => setPagina("frequencia")}
          >
            <ClipboardCheck size={18} />
            Registrar Frequência
          </button>

          <button
            className={`nav-item ${pagina === "implantacoes" ? "active" : ""}`}
            onClick={() => setPagina("implantacoes")}
          >
            <ArrowLeftRight size={18} />
            Implantação / Transferência
          </button>

          <button
            className={`nav-item ${pagina === "ppls" ? "active" : ""}`}
            onClick={() => setPagina("ppls")}
          >
            <Users size={18} />
            Cadastro de PPLs
          </button>

          <button
            className={`nav-item ${pagina === "setores" ? "active" : ""}`}
            onClick={() => setPagina("setores")}
          >
            <Building2 size={18} />
            Empresas / Canteiros
          </button>

          <button
            className={`nav-item ${pagina === "relatorios" ? "active" : ""}`}
            onClick={() => setPagina("relatorios")}
          >
            <FileBarChart2 size={18} />
            Relatórios
          </button>

          {usuario.perfil === "Administrador" && (
            <button
              className={`nav-item ${pagina === "usuarios" ? "active" : ""}`}
              onClick={() => setPagina("usuarios")}
            >
              <Shield size={18} />
              Gerenciar Usuários
            </button>
          )}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontWeight: 600 }}>{usuario.nome}</div>
          <div style={{ color: "#cbd5e1", fontSize: 12, marginBottom: 10 }}>
            Perfil: {usuario.perfil}
          </div>
          <button
            className="btn btn-secondary btn-sm"
            style={{ width: "100%" }}
            onClick={sair}
          >
            <LogOut size={14} />
            Sair
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <h2>{PAGE_TITLES[pagina]}</h2>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>
            Conectado ao Supabase
          </span>
        </header>

        <div className="content">
          {pagina === "frequencia" && <FrequenciaPage />}
          {pagina === "implantacoes" && <ImplantacoesPage />}
          {pagina === "ppls" && <PPLsPage />}
          {pagina === "setores" && <SetoresPage />}
          {pagina === "relatorios" && <RelatoriosPage />}
          {pagina === "usuarios" && usuario.perfil === "Administrador" && (
            <UsuariosPage usuarioLogado={usuario} />
          )}
        </div>
      </main>
    </div>
  );
}
