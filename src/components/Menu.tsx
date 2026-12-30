import { useEffect, useRef, useState, type ReactNode } from "react";

interface MenuProps {
    /** Names the button for screen readers, since it only shows an icon */
    label: string;
    icon: ReactNode;
    /** Shown above the items */
    heading?: string;
    items: { label: string; onClick: () => void; danger?: boolean }[];
}

/** A small dropdown for actions that are used rarely */
export default function Menu({ label, icon, heading, items }: MenuProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            triggerRef.current?.focus();
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    return (
        <div className="menu" ref={rootRef}>
            <button
                ref={triggerRef}
                type="button"
                className="btn"
                aria-label={label}
                title={label}
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
            >
                {icon}
            </button>
            {open && (
                <div className="menu-panel">
                    {heading && <p className="menu-heading">{heading}</p>}
                    {items.map((item) => (
                        <button
                            key={item.label}
                            type="button"
                            className={`menu-item${item.danger ? " menu-item--danger" : ""}`}
                            onClick={() => {
                                // Hand focus back first so the dialog can return it here when it closes
                                triggerRef.current?.focus();
                                setOpen(false);
                                item.onClick();
                            }}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
