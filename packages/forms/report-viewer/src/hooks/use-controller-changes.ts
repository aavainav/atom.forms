import { useEffect, useState } from "react";
import { IControllerManager } from "@forms/core";

/** Re-renders whenever one of the manager's controllers changes. */
export function useControllerChanges(controllers: IControllerManager): void {
    const [, setVersion] = useState(0);

    useEffect(() => {
        const listener = controllers.onControllerChanged(() => setVersion(version => version + 1));
        return () => listener.remove();
    }, [controllers]);
}
