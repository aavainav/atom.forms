import React, { useCallback, useEffect, useRef, useState } from "react";

import { FLoadingIndicator } from "../loading-indicator";

export interface IAsyncOperation<TReturn = any> {
    (): Promise<TReturn>;
}

export interface IAsyncLoaderController {
    /** True if the loader is currently loading. */
    readonly isLoading: boolean;
    /** Forces the loader to reload and execute the async operation. */
    reload(): void;
}

/** How an operation failed, kept so a failure with no error object still counts as one. */
interface ILoadFailure {
    /** What the operation rejected with. */
    readonly error: unknown;
}

interface IFAsyncLoaderProps<TResult> {
    /** Disables caching the result of the async operation; the operation is re-run after every render. */
    readonly disableCache?: boolean;
    /** What to show when the operation fails, with the controller to try again; without it a failure is left uncaught, as it was. */
    readonly error?: (error: unknown, controller: IAsyncLoaderController) => React.ReactNode;
    /** What to show while the operation runs; defaults to a loading indicator. */
    readonly loading?: React.ReactNode;
    /** The operation to run as it mounts, and again on each reload. */
    readonly op: IAsyncOperation<TResult>;
    /** Renders the operation's result, with the controller to reload it; nothing is rendered for a result of undefined. */
    readonly children: (result: TResult, controller: IAsyncLoaderController) => React.ReactNode;
    /** Called once as it mounts, with the controller, for an owner that reloads it from outside. */
    onInitialized?: (controller: IAsyncLoaderController) => void;
}

/** Executes an async operation and renders `children` with the result once it resolves. */
export default function FAsyncLoader<TResult = any>({ disableCache = false, error, op, loading, children, onInitialized }: IFAsyncLoaderProps<TResult>): React.JSX.Element {
    const [isLoading, setIsLoading] = useState(true);
    const isLoadingRef = useRef(isLoading);
    isLoadingRef.current = isLoading;

    const resultRef = useRef<TResult | undefined>(undefined);
    const opRef = useRef(op);
    opRef.current = op;

    const failureRef = useRef<ILoadFailure | undefined>(undefined);
    // read when the operation fails, which may be after a render that changed it
    const errorRef = useRef(error);
    errorRef.current = error;

    const load = useCallback((): void => {
        setIsLoading(true);
        failureRef.current = undefined;

        opRef.current().then(result => {
            resultRef.current = result;
        }).catch((reason: unknown) => {
            // a caller with nowhere to show it gets it back, uncaught, as before
            if (!errorRef.current) {
                throw reason;
            }

            failureRef.current = { error: reason };
        }).finally(() => setIsLoading(false));
    }, []);

    const controllerRef = useRef<IAsyncLoaderController | undefined>(undefined);
    if (!controllerRef.current) {
        controllerRef.current = {
            get isLoading() {
                return isLoadingRef.current;
            },
            reload: load
        };
    }

    useEffect(() => {
        load();
        onInitialized?.(controllerRef.current!);
    }, []);

    if (isLoading) {
        return <>{loading ?? <FLoadingIndicator />}</>;
    }

    if (failureRef.current && error) {
        return <>{error(failureRef.current.error, controllerRef.current!)}</>;
    }

    if (resultRef.current === undefined) {
        return <div />;
    }

    if (disableCache) {
        queueMicrotask(load);
    }

    return <>{children(resultRef.current, controllerRef.current)}</>;
}
