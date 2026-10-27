import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

import { buildClasses } from "../../utils/class-names";

export type FModalSize = "sm" | "lg" | "xl";

/** Shows the user why a modal's action failed. */
export type ShowModalError = (message: string) => void;

/** Defines public functions for the modal component. */
export interface IFModal {
    /** The hide function for the modal. */
    hideModal(): void;
    /** The show function for the modal. */
    showModal(): void;
}

/** Defines an action that will be appended to the modal footer. */
export interface IModalAction {
    /** True to emphasise it as the main choice. */
    readonly primary?: boolean;
    /** The button's text. */
    readonly title: string;

    /** Runs the action; the modal closes when it succeeds. */
    readonly invoke: () => Promise<IModalResult>;
}

/** Defines a special action that will add a close 'x' button to the title bar for the modal. */
export interface IModalCloseAction {
    readonly invoke: () => Promise<IModalResult>;
}

/** Represents the result of a modal action. */
export interface IModalResult {
    /** True if an action was successful and the modal should close; otherwise false to indicate the action failed and the modal will remain open. */
    readonly result: boolean;
}

/** Options for opening a modal; kept here so a package can type a handed-in showModal without the service. */
export interface IModalOptions {
    /** A set of actions for the modal that will get rendered as buttons in the footer. */
    readonly actions?: IModalAction[];
    /** An optional close action that will enable a close button in the title bar if defined. */
    readonly close?: IModalCloseAction;
    /** A React component type or a string message. */
    readonly content: React.ComponentType<any> | string;
    /** The options to pass to the content component as props if the content is a React component. */
    readonly contentProps?: Record<string, unknown>;
    /** True if the modal should be shown full screen. */
    readonly fullscreen?: boolean;
    /** True if the modal should remain open if clicking outside of the box; otherwise false to indicate the modal should close automatically. */
    readonly persistent?: boolean;
    /** An optional custom size for the modal when not full screen. */
    readonly size?: FModalSize;
    /** An optional title for the modal. */
    readonly title?: string;
}

interface IFModalProps {
    /** The buttons in the footer. */
    readonly actions?: IModalAction[];
    /** True to draw a backdrop behind the modal; defaults to true. */
    readonly backdrop?: boolean;
    /** Adds a close button to the title bar; the backdrop runs it too. */
    readonly close?: IModalCloseAction;
    /** True to fill the screen; defaults to false. */
    readonly fullscreen?: boolean;
    /** Its place among open modals, 0 for the first, so each sits over the one beneath. */
    readonly modalIndex?: number;
    /** True to stay open when the backdrop is clicked; defaults to false. */
    readonly persistent?: boolean;
    /** True to show the modal; defaults to true. */
    readonly show?: boolean;
    /** Its size when not full screen; defaults to bootstrap's. */
    readonly size?: FModalSize;
    /** The title in the header. */
    readonly title?: string;

    /** Called when the modal should close: an action succeeded, or the backdrop was clicked. */
    onClose?: () => void;
    /** Told why an action failed; the modal stays open, its buttons usable again. */
    onError?: ShowModalError;
}

const FModal = forwardRef<IFModal, React.PropsWithChildren<IFModalProps>>(function FModal({
    actions,
    backdrop = true,
    close,
    fullscreen = false,
    modalIndex = 0,
    persistent = false,
    show = true,
    size,
    title,
    children,
    onClose,
    onError
}, ref) {
    const rootRef = useRef<HTMLDivElement>(null);
    const backdropElementRef = useRef<HTMLElement | undefined>(undefined);
    const [isShown, setIsShown] = useState(false);
    const [pendingAction, setPendingAction] = useState(false);
    const [currentAction, setCurrentAction] = useState<IModalAction | IModalCloseAction>();

    const invokeAction = useCallback(async (action: IModalAction | IModalCloseAction): Promise<void> => {
        setCurrentAction(action);
        setPendingAction(true);

        try {
            if ((await action.invoke()).result) {
                onClose?.();
            }
        }
        catch (error) {
            // a failed action leaves the modal open, so the user can try again or choose another
            onError?.(error instanceof Error && error.message
                ? error.message
                : "title" in action
                    ? `${action.title} didn't work. Try again, or choose another option.`
                    : "That didn't work. Try again.");
        }
        finally {
            setCurrentAction(undefined);
            setPendingAction(false);
        }
    }, [onClose, onError]);

    const dismiss = useCallback((): void => {
        if (close) {
            void invokeAction(close);
        } else {
            onClose?.();
        }
    }, [close, invokeAction, onClose]);

    const hideModal = useCallback((): void => {
        if (isShown && rootRef.current) {
            setIsShown(false);

            document.body.classList.remove("modal-open");

            rootRef.current.removeAttribute("aria-modal");
            rootRef.current.removeAttribute("role");
            rootRef.current.setAttribute("aria-hidden", "true");
            rootRef.current.classList.remove("show");

            if (backdropElementRef.current) {
                backdropElementRef.current.remove();
                backdropElementRef.current = undefined;
            }
        }
    }, [isShown]);

    const showModal = useCallback((): void => {
        if (!isShown && rootRef.current) {
            setIsShown(true);
            document.body.classList.add("modal-open");

            rootRef.current.removeAttribute("aria-hidden");
            rootRef.current.setAttribute("aria-modal", "true");
            rootRef.current.setAttribute("role", "dialog");
            rootRef.current.classList.add("show");

            if (backdrop) {
                const backdropElement = document.createElement("div");
                backdropElement.classList.add("modal-backdrop", "fade", "show");

                if (modalIndex > 0) {
                    // 1060 is the z-index used by Bootstrap 5 for modals: https://getbootstrap.com/docs/5.0/layout/z-index/
                    backdropElement.style.zIndex = (1060 + modalIndex).toString();
                }

                if (!persistent) {
                    backdropElement.addEventListener("click", dismiss);
                }

                document.body.append(backdropElement);
                backdropElementRef.current = backdropElement;
            }
        }
    }, [backdrop, dismiss, isShown, modalIndex, persistent]);

    useImperativeHandle(ref, () => ({ hideModal, showModal }), [hideModal, showModal]);

    useEffect(() => {
        if (show) {
            showModal();
        } else {
            hideModal();
        }
    }, [hideModal, show, showModal]);

    useEffect(() => {
        return () => {
            document.body.classList.remove("modal-open");

            if (backdropElementRef.current) {
                backdropElementRef.current.remove();
                backdropElementRef.current = undefined;
            }
        };
    }, []);

    return (
        <div ref={rootRef} className="f-modal modal fade" tabIndex={-1} style={{ display: isShown ? "block" : "none", zIndex: 1060 + modalIndex + 1 }}>
            <div className={buildClasses(
                "modal-dialog", "modal-dialog-centered", "modal-dialog-scrollable",
                fullscreen ? "modal-fullscreen" : "",
                size === "sm" ? "modal-sm" : "",
                size === "lg" ? "modal-lg" : "",
                size === "xl" ? "modal-xl" : ""
            )}>
                <span tabIndex={0} />
                <div className="f-modal__content modal-content rounded-0">
                    <header className="modal-header">
                        <h5 className="modal-title">{title}</h5>
                        {close && (
                            <button type="button" className="btn-close" aria-label="Close" onClick={() => void invokeAction(close)} />
                        )}
                    </header>
                    <div className="modal-body">{children}</div>
                    {actions && actions.length > 0 && (
                        <footer className="modal-footer">
                            {actions.map((action) => (
                                <button
                                    key={action.title}
                                    type="button"
                                    className={buildClasses("btn", action.primary ? "btn-primary" : "btn-outline-secondary")}
                                    disabled={pendingAction}
                                    onClick={() => void invokeAction(action)}
                                >
                                    {currentAction === action && (
                                        <>
                                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                                            <span className="visually-hidden">Waiting...</span>
                                        </>
                                    )}
                                    {action.title}
                                </button>
                            ))}
                        </footer>
                    )}
                </div>
                <span tabIndex={0} />
            </div>
        </div>
    );
});

export default FModal;
