/** The sandbox's own settings, read as it builds. */
interface ImportMetaEnv {
    /** "claude" has the assistant ask Claude through the dev server; anything else uses the fake. */
    readonly VITE_SANDBOX_ASSISTANT?: string;
}
