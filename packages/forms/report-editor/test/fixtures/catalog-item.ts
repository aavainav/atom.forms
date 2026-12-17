import { ILoadedFormCatalogItem, IResolvedFormCatalogItem } from "@forms/catalog";
import { FormModel, Schema } from "@forms/core";

/** A form class of its own, since a form class backs exactly one definition. */
class CatalogTestForm extends FormModel<any> { }

/** A schema that builds nothing; nothing reading the catalog item constructs it. */
class CatalogTestSchema extends Schema { }

/** The fake form's catalog item, loaded: everything an option, a panel or the report editor reads off one. */
export function fakeCatalogItem(): IResolvedFormCatalogItem {
    const loaded: ILoadedFormCatalogItem = { component: () => null, ctor: CatalogTestForm, schema: CatalogTestSchema };

    return { ...loaded, description: "Fake Form", name: "Fake Form", type: "crash", version: "1.0", load: async () => loaded };
}
