import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileBarChart2,
  KeyRound,
  LogOut,
  RefreshCw,
  Server,
  Shield,
  Users,
} from "lucide-react";
import { api, getToken, setToken } from "./api";
import { GlobalProgressOverlay } from "./components/GlobalProgressOverlay";
import { ModalSincroniaSigep } from "./components/ModalSincroniaSigep";
import { ModalTrocarSenha } from "./components/ModalTrocarSenha";
import { FrequenciaPage } from "./pages/FrequenciaPage";
import { ImplantacoesPage } from "./pages/ImplantacoesPage";
import { LoginPage } from "./pages/LoginPage";
import { PPLsPage } from "./pages/PPLsPage";
import { RecursosSistemaPage } from "./pages/RecursosSistemaPage";
import { RelatoriosPage } from "./pages/RelatoriosPage";
import { SetoresInternosPage } from "./pages/SetoresInternosPage";
import { SetoresPage } from "./pages/SetoresPage";
import { UsuariosPage } from "./pages/UsuariosPage";
import type { StatusSincronizacao, UsuarioSessao } from "./types";
import { formatDateBR } from "./utils/date";

type PageKey =
  | "frequencia"
  | "implantacoes"
  | "ppls"
  | "setores"
  | "setoresInternos"
  | "relatorios"
  | "usuarios"
  | "recursos";

const PAGE_TITLES: Record<PageKey, string> = {
  frequencia: "Registrar Frequência",
  implantacoes: "Implantação / Transferência de PPLs",
  ppls: "Cadastro de PPLs",
  setores: "Empresas / Canteiros",
  setoresInternos: "Cadastro de Setores Internos",
  relatorios: "Relatórios",
  usuarios: "Gerenciar Usuários",
  recursos: "Gerenciamento dos Recursos do Sistema",
};

export default function App() {
  const [carregando, setCarregando] = useState(true);
  const [existeUsuario, setExisteUsuario] = useState(true);
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [avisoInatividade, setAvisoInatividade] = useState<string | null>(null);
  const [pagina, setPagina] = useState<PageKey>("frequencia");

  const [statusSync, setStatusSync] = useState<StatusSincronizacao | null>(null);
  const [mostrarModalSync, setMostrarModalSync] = useState(false);
  const [mostrarTrocarSenha, setMostrarTrocarSenha] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);

  async function verificarSincronia() {
    try {
      const st = await api.statusSincronizacao();
      setStatusSync(st);
    } catch {
      // Se falhar a checagem, não trava o acesso
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const status = await api.authStatus();
        setExisteUsuario(status.existeUsuario);
        if (status.existeUsuario && getToken()) {
          const me = await api.me();
          setUsuario(me.user);
          if (!me.user.trocar_senha) {
            await verificarSincronia();
          }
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

  function sair(motivo?: string) {
    setToken(null);
    setUsuario(null);
    setStatusSync(null);
    setMostrarModalSync(false);
    setAvisoInatividade(motivo ?? null);
  }

  // Logout automático após 30 minutos de inatividade
  useEffect(() => {
    if (!usuario) return;
    const INATIVIDADE_MS = 30 * 60 * 1000;
    let timer: number;

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        sair("Sessão encerrada automaticamente após 30 minutos de inatividade.");
      }, INATIVIDADE_MS);
    };

    const eventos: (keyof WindowEventMap)[] = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
    ];
    eventos.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      window.clearTimeout(timer);
      eventos.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [usuario]);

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
        avisoInatividade={avisoInatividade}
        onSuccess={(u) => {
          setAvisoInatividade(null);
          setExisteUsuario(true);
          setUsuario(u);
          if (!u.trocar_senha) {
            verificarSincronia();
          }
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img
            src="/logo-policia-penal-pr.png"
            alt="Polícia Penal PR"
            className="sidebar-logo"
          />
          <div>
            <h1>CONTROLE DE FREQUÊNCIA</h1>
            <p>Polícia Penal PR · PEPG-UP</p>
          </div>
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
            className={`nav-item ${pagina === "setoresInternos" ? "active" : ""}`}
            onClick={() => setPagina("setoresInternos")}
          >
            <Briefcase size={18} />
            Setores Internos
          </button>

          <button
            className={`nav-item ${pagina === "relatorios" ? "active" : ""}`}
            onClick={() => setPagina("relatorios")}
          >
            <FileBarChart2 size={18} />
            Relatórios
          </button>

          {usuario.perfil === "Administrador" && (
            <>
              <button
                className={`nav-item ${pagina === "usuarios" ? "active" : ""}`}
                onClick={() => setPagina("usuarios")}
              >
                <Shield size={18} />
                Gerenciar Usuários
              </button>
              <button
                className={`nav-item ${pagina === "recursos" ? "active" : ""}`}
                onClick={() => setPagina("recursos")}
              >
                <Server size={18} />
                Recursos do Sistema
              </button>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontWeight: 600 }}>{usuario.nome}</div>
          <div style={{ color: "#cbd5e1", fontSize: 12, marginBottom: 10 }}>
            Perfil: {usuario.perfil}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <button
              className="btn btn-secondary btn-sm"
              style={{ width: "100%" }}
              onClick={() => setMostrarTrocarSenha(true)}
            >
              <KeyRound size={14} />
              Alterar Senha
            </button>
            <button
              className="btn btn-secondary btn-sm"
              style={{ width: "100%" }}
              onClick={() => sair()}
            >
              <LogOut size={14} />
              Sair
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <h2>{PAGE_TITLES[pagina]}</h2>
            <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>
              Polícia Penal do Paraná · Unidade de Progressão de Ponta Grossa
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setMostrarModalSync(true)}
            >
              <RefreshCw size={14} />
              {statusSync?.sincronizadoHoje
                ? `SIGEP sincronizado (${formatDateBR(statusSync.dataHoje)})`
                : "Sincronizar SIGEP"}
            </button>
          </div>
        </header>

        <div className="content" key={syncVersion}>
          {pagina === "frequencia" && <FrequenciaPage />}
          {pagina === "implantacoes" && <ImplantacoesPage />}
          {pagina === "ppls" && <PPLsPage />}
          {pagina === "setores" && (
            <SetoresPage ehAdmin={usuario.perfil === "Administrador"} />
          )}
          {pagina === "setoresInternos" && <SetoresInternosPage />}
          {pagina === "relatorios" && <RelatoriosPage />}
          {pagina === "usuarios" && usuario.perfil === "Administrador" && (
            <UsuariosPage usuarioLogado={usuario} />
          )}
          {pagina === "recursos" && usuario.perfil === "Administrador" && (
            <RecursosSistemaPage />
          )}
        </div>
      </main>

      {mostrarModalSync && !usuario.trocar_senha && (
        <ModalSincroniaSigep
          status={statusSync}
          onConcluido={async () => {
            setMostrarModalSync(false);
            const st = await api.statusSincronizacao().catch(() => null);
            if (st) setStatusSync(st);
            setSyncVersion((v) => v + 1);
          }}
          onPulado={() => {
            setMostrarModalSync(false);
          }}
        />
      )}

      {(usuario.trocar_senha || mostrarTrocarSenha) && (
        <ModalTrocarSenha
          obrigatoria={Boolean(usuario.trocar_senha)}
          onConcluido={(u) => {
            const eraObrigatoria = Boolean(usuario.trocar_senha);
            setUsuario(u);
            setMostrarTrocarSenha(false);
            if (eraObrigatoria) {
              verificarSincronia();
            }
          }}
          onCancelar={() => setMostrarTrocarSenha(false)}
        />
      )}

      <GlobalProgressOverlay />
    </div>
  );
}
