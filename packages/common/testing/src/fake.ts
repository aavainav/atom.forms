/** A fake built on a class's own prototype: it has every method the real one has, and only the members given set on it. */
export function fake<T extends object>(type: abstract new (...args: never[]) => T, members: Partial<T> = {}): T {
    return Object.assign(Object.create(type.prototype), members);
}
