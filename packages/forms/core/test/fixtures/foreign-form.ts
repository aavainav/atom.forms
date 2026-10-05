import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** A second form, for a page definition the citation form does not own. */
class ForeignForm extends FormModel<any> { }
class ForeignPage extends PageModel { }
class ForeignSection extends SectionModel { }

export const formDefinition = DefinitionFactory.form("foreign", ForeignForm, {});
export const pageDefinition = DefinitionFactory.page("foreign-page", formDefinition, ForeignPage);
export const sectionDefinition = DefinitionFactory.section("foreign-section", pageDefinition, ForeignSection);

const fields = defineFields(sectionDefinition, {
    reference: { label: "Reference", ctor: StringFieldModel }
});

export const foreignField = fields.reference;
