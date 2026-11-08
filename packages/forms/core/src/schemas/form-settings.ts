import { z } from "zod";

import { ICitationFormSettings, ICrashFormSettings, IFormSettings, IWarningFormSettings } from "../models/form-settings";

// `satisfies` rather than a `z.ZodType` annotation, which would hide the `shape` each override is checked against

/** Checks the settings every form has. */
export const formSettingsSchema = z.object({}) satisfies z.ZodType<IFormSettings>;

/** Checks a citation's settings. */
export const citationFormSettingsSchema = formSettingsSchema.extend({
    locksAdditionalPages: z.boolean()
}) satisfies z.ZodType<ICitationFormSettings>;

/** Checks a crash report's settings. */
export const crashFormSettingsSchema = formSettingsSchema.extend({}) satisfies z.ZodType<ICrashFormSettings>;

/** Checks a warning's settings. */
export const warningFormSettingsSchema = formSettingsSchema.extend({}) satisfies z.ZodType<IWarningFormSettings>;
