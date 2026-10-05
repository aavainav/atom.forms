import { HiddenFieldModel } from "../models/hidden-field";
import { SectionModel } from "../models/section";

/** Every id rendered under the section's hidden fields; empty when none. */
export function getRenderedHiddenFieldIds(container: ParentNode, section: SectionModel): Array<string> {
    return section.getChildDefinitions()
        .filter(definition => definition.valueType === HiddenFieldModel)
        .map(definition => section.get<HiddenFieldModel>(definition).id)
        .filter((id): id is string => !!id && !!container.querySelector(`#${CSS.escape(id)}`));
}
