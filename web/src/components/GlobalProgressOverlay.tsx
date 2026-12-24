import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { onMutationProgress } from "../api";

export function GlobalProgressOverlay() {
  const [visivel, setVisivel] = useState(false);
  const [label, setLabel] = useState("");
  const [segundos, setSegundos] = useState(0);

  useEffect(() => {
    let delayTimer: number | null = null;
    let tickTimer: number | null = null;

    const unsubscribe = onMutationProgress((state) => {
      if (delayTimer) {
        window.clearTimeout(delayTimer);
        delayTimer = null;
      }
      if (tickTimer) {
        window.clearInterval(tickTimer);
        tickTimer = null;
      }

      if (state.active) {
        setLabel(state.label);
        setSegundos(0);
        // Exibe o overlay se a operação demorar mais que 350ms
        delayTimer = window.setTimeout(() => {
          setVisivel(true);
          const inicio = Date.now();
          tickTimer = window.setInterval(() => {
            setSegundos(Math.floor((Date.now() - inicio) / 1000));
          }, 500);
        }, 350);
      } else {
        setVisivel(false);
        setSegundos(0);
      }
    });

    return () => {
      unsubscribe();
      if (delayTimer) window.clearTimeout(delayTimer);
      if (tickTimer) window.clearInterval(tickTimer);
    };
  }, []);

  if (!visivel) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(2px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 2000,
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: 380,
          width: "100%",
          marginBottom: 0,
          textAlign: "center",
          padding: "24px 22px",
        }}
      >
        <Loader2
          size={34}
          className="spin"
          color="var(--navy-800)"
          style={{ marginBottom: 12 }}
        />
        <div style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>
          {label || "Processando operação..."}
        </div>
        <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 6 }}>
          {segundos >= 3
            ? `Aguarde, gravando informações no banco de dados (${segundos}s)...`
            : "Aguarde um instante, não feche esta página."}
        </div>
      </div>
    </div>
  );
}
