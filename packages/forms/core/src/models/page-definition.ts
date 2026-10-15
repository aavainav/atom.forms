import { IDefinition, Definition } from "./definition";
import { FormDefinition } from "./form-definition";
import { FormModel } from "./form";
import { PageModel, PageModelConstructor } from "./page";
import { PageCollection } from "./page-collection";
import { ISectionCollectionDefinition } from "./section-collection-definition";
import { ISectionDefinition } from "./section-definition";

/** Defines the definition of a page within a form. */
export interface IPageDefinition extends IDefinition {
    /** The page's display title, shown wherever a human-readable name is needed. Falls back to a title-cased version of `name` when not given. */
    readonly title: string;

    /** Registers a section, or section collection, definition as a child of this page. */
    registerSection(sectionDefinition: ISectionDefinition | ISectionCollectionDefinition): void;
    /** Creates a new, empty page collection for this definition. */
    createNew(): PageCollection;
    /** Creates a new page model instance for this definition. */
    createPage(): PageModel;
}

/** The page properties a caller may set when declaring a page; everything else is resolved from `name` or defaulted. */
export type IPageDefinitionOptions = Partial<Pick<IPageDefinition, "title">>;

/** Represents the definition of a page within a form. */
export class PageDefinition<TPage extends PageModel = PageModel> extends Definition implements IPageDefinition {
    readonly title: string;

    constructor(
        name: string,
        formDefinition: FormDefinition<FormModel<any>>,
        private readonly ctor: PageModelConstructor<TPage>,
        options?: IPageDefinitionOptions) {
        super(
            name,
            ctor,
            formDefinition
        );

        this.title = options?.title ?? this.getDisplayName();

        formDefinition?.registerPage(this);

    }

    public registerSection(sectionDefinition: ISectionDefinition | ISectionCollectionDefinition): void {
        this.registerChild(sectionDefinition);
    }

    public createNew(): PageCollection {
        return new PageCollection();
    }

    public createPage(): TPage {
        // the page carries this definition, so the same model class can serve two schemas
        return new this.ctor({ definition: this }).setName(this.name);
    }
}
