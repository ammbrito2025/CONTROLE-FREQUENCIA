import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: number;
  closeOnBackdrop?: boolean;
}

export function Modal({
  title,
  onClose,
  children,
  maxWidth = 500,
  closeOnBackdrop = true,
}: ModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [customSize, setCustomSize] = useState<{
    width?: number;
    height?: number;
  } | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && closeOnBackdrop) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, closeOnBackdrop]);

  function startResize(
    e: React.PointerEvent<HTMLDivElement>,
    dir: "right" | "bottom" | "corner"
  ) {
    e.preventDefault();
    e.stopPropagation();
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = rect.width;
    const startH = rect.height;

    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";

    function onMove(ev: PointerEvent) {
      const dx = (ev.clientX - startX) * 2;
      const dy = (ev.clientY - startY) * 2;
      const maxW = window.innerWidth - 32;
      const maxH = window.innerHeight - 32;

      setCustomSize((prev) => ({
        width:
          dir === "right" || dir === "corner"
            ? Math.round(Math.min(maxW, Math.max(320, startW + dx)))
            : prev?.width ?? Math.round(startW),
        height:
          dir === "bottom" || dir === "corner"
            ? Math.round(Math.min(maxH, Math.max(200, startH + dy)))
            : prev?.height,
      }));
    }

    function onUp() {
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        className="modal-card"
        style={{
          maxWidth: customSize?.width ? "calc(100vw - 32px)" : maxWidth,
          width: customSize?.width ? `${customSize.width}px` : undefined,
          height: customSize?.height ? `${customSize.height}px` : undefined,
          maxHeight: customSize?.height ? "calc(100vh - 32px)" : undefined,
        }}
      >
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>
        {children}

        <div
          className="modal-resize-right"
          onPointerDown={(e) => startResize(e, "right")}
          title="Arraste para ajustar a largura"
        />
        <div
          className="modal-resize-bottom"
          onPointerDown={(e) => startResize(e, "bottom")}
          title="Arraste para ajustar a altura"
        />
        <div
          className="modal-resize-corner"
          onPointerDown={(e) => startResize(e, "corner")}
          title="Arraste para redimensionar"
        />
      </div>
    </div>
  );
}
