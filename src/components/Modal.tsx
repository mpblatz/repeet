import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { XIcon } from "lucide-react";

interface ModalProps {
    title: string;
    onClose: () => void;
    size?: "wide" | "wider";
    children: ReactNode;
}

/**
 * Shared dialog. The native element traps focus, handles Escape, and returns focus on close.
 * Mark the field that should start focused with data-autofocus.
 */
export default function Modal({ title, onClose, size, children }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useLayoutEffect(() => {
        const dialog = dialogRef.current!;
        dialog.showModal();
        // Skip fields in a hidden part of the dialog, which can't take focus
        const fields = [...dialog.querySelectorAll<HTMLElement>("[data-autofocus]")];
        fields.find((field) => field.offsetParent !== null)?.focus();
        return () => dialog.close();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="modal-overlay animate-fade-in"
            aria-labelledby={titleId}
            onCancel={(e) => {
                e.preventDefault();
                onClose();
            }}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className={`modal-card${size ? ` modal-card--${size}` : ""}`}>
                <div className="modal-header">
                    <h2 id={titleId}>{title}</h2>
                    <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
                        <XIcon size={18} />
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
}
