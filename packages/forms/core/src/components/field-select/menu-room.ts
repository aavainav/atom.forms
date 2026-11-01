/** The side a menu opens on, and the most it may be cut to there. */
export interface IMenuRoom {
    /** The height the menu is held to, in pixels. */
    readonly height: number;
    /** Below its box, or above it. */
    readonly side: "bottom" | "top";
}

/** The least a menu is cut to, so a cramped spot still shows a few options: 8rem. */
const minHeight = 128;

/** Below while the menu fits there or there is no more room above, above otherwise; held to that side's room, never under the floor. */
export function getMenuRoom(above: number, below: number, menuHeight: number): IMenuRoom {
    const side = menuHeight <= below || below >= above ? "bottom" : "top";

    return { height: Math.max(side === "bottom" ? below : above, minHeight), side };
}
