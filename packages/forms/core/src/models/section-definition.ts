import { IDefinition, Definition } from "./definition";
import { IFieldDefinition } from "./field-definition";
import { PageModel } from "./page";
import { PageDefinition } from "./page-definition";
import { SectionModel, SectionModelConstructor } from "./section";
import { SectionCollectionDefinition } from "./section-collection-definition";

/** A section definition of either kind: an ordinary section holding one instance, or a section collection holding a fixed number of them. */
export type AnySectionDefinition = SectionDefinition<SectionModel> | SectionCollectionDefinition<SectionModel>;

/** Defines the definition of a section within a form. */
export interface ISectionDefinition extends IDefinition {
    /** What dictation calls the section, said before a field's name to pick its box from a repeated label: "owner" for "owner sex". */
    readonly dictationName?: string;
    /** Whether the section holds the same values on every instance of its page, writing through to all of them. */
    readonly isShared: boolean;
    /** The section's display title, shown wherever a human-readable name is needed. Falls back to a title-cased version of `name` when not given. */
    readonly title: string;

    /** Creates a new section model instance from this definition. */
    createNew(): SectionModel;
    /** Returns the page definition that this section belongs to. */
    getPageDefinition(): PageDefinition<PageModel>;
    /** Registers a field definition as a child of this section. */
    registerField(fieldDefinition: IFieldDefinition): void;
}

/** The section properties a caller may set when declaring a section; everything else is resolved from `name` or defaulted. */
export type ISectionDefinitionOptions = Partial<Pick<ISectionDefinition, "dictationName" | "isShared" | "title">>;

/** Represents the definition of a section within a form. */
export class SectionDefinition<TSection extends SectionModel = SectionModel> extends Definition implements ISectionDefinition {
    readonly dictationName?: string;
    readonly isShared: boolean;
    readonly title: string;

    constructor(
        name: string,
        pageDefinition: PageDefinition<PageModel>,
        private readonly ctor: SectionModelConstructor<TSection>,
        options?: ISectionDefinitionOptions
    ) {
        super(
            name,
            ctor,
            pageDefinition
        );

        this.dictationName = options?.dictationName;
        this.isShared = options?.isShared ?? false;
        this.title = options?.title ?? this.getDisplayName();

        pageDefinition.registerSection(this);

    }

    public createNew(): TSection {
        // the section carries this definition, so the same model class can serve two schemas
        return new this.ctor({ definition: this });
    }

    public getPageDefinition(): PageDefinition<PageModel> {
        return this.parent as PageDefinition<PageModel>;
    }

    public registerField(fieldDefinition: IFieldDefinition): void {
        this.registerChild(fieldDefinition);
    }
}
