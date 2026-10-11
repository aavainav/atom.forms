import { IExternalContent, IOptionValue } from "../models/field";

/** Whether a value is an option box's `{ value, description }` pair: one field, not two. */
export function isOptionValue(value: unknown): value is IOptionValue {
    return typeof value === "object" && value !== null && !Array.isArray(value)
        && Object.keys(value).length === 2 && "value" in value && "description" in value;
}

/** Whether a value is what a third-party editor handed back: one field, not three. */
export function isExternalContent(value: unknown): value is IExternalContent {
    return typeof value === "object" && value !== null && !Array.isArray(value)
        && "image" in value && typeof value.image === "string" && "vendor" in value && typeof value.vendor === "string";
}

/** Whether a value in extracted data is a group of fields to walk key by key, rather than one field's value. */
export function isFieldGroup(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value) && !isOptionValue(value) && !isExternalContent(value);
}
