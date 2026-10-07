import { FieldDefinition } from "./field-definition";
import { HiddenFieldModel } from "./hidden-field";

/** One page pointing at another: the reference field on the first holds the id field of the second, as a person page holds its unit's id. */
export interface IPageLink {
    /** The reference field, on the page that points. */
    readonly from: FieldDefinition<HiddenFieldModel>;
    /** Adding a page on the `from` side adds and links one on the `to` side, and removing either removes both. */
    readonly isPaired?: boolean;
    /** The id field, on the page pointed at. */
    readonly to: FieldDefinition<HiddenFieldModel>;
}
