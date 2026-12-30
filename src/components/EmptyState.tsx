import type { ReactNode } from "react";

interface EmptyStateProps {
    title: string;
    children: ReactNode;
    /** Extra content below the actions */
    footer?: ReactNode;
    actions: { label: string; onClick: () => void }[];
}

/** The first action is shown as the primary one */
export default function EmptyState({ title, children, footer, actions }: EmptyStateProps) {
    return (
        <div className="empty-state">
            <h2>{title}</h2>
            <p>{children}</p>
            <div className="empty-actions">
                {actions.map((action, i) => (
                    <button
                        key={action.label}
                        type="button"
                        className={`btn${i === 0 ? " btn-primary" : ""}`}
                        onClick={action.onClick}
                    >
                        {action.label}
                    </button>
                ))}
            </div>
            {footer}
        </div>
    );
}
