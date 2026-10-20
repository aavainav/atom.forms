import { IDefinition, Definition } from "./definition";
import { IFieldDefinition } from "./field-definition";
import { PageModel } from "./page";
import { PageDefinition } from "./page-definition";
import { SectionCollection } from "./section-collection";
import { SectionModel, SectionModelConstructor } from "./section";

/** Defines the definition of a section that repeats a fixed number of times within one page. */
export interface ISectionCollectionDefinition extends IDefinition {
    /** How many times the section repeats. */
    readonly count: number;
    /** What dictation calls the collection's rows, said before a field's name to pick its box from a repeated label: "passenger" for "passenger date of birth". */
    readonly dictationName?: string;
    /** Always `false` -- a section collection's own sections are never copied across page instances the way a shared section's one value is; there is no cross-page sharing to ask of it. */
    readonly isShared: boolean;
    /** What one of its rows is called, numbered in the wizard's switcher ("Passenger 2"); the collection's title when not given. */
    readonly itemTitle: string;
    /** The collection's display title, shown wherever a human-readable name is needed. Falls back to a title-cased version of `name` when not given. */
    readonly title: string;

    /** Creates a new section collection from this definition, with `count` fresh instances. */
    createNew(): SectionCollection<SectionModel>;
    /** Returns the page definition that this section collection belongs to. */
    getPageDefinition(): PageDefinition<PageModel>;
    /** Registers a field definition as a child of every section in the collection. */
    registerField(fieldDefinition: IFieldDefinition): void;
}

/** The section-collection properties a caller may set when declaring one; everything else is resolved from `name` or defaulted. */
export type ISectionCollectionDefinitionOptions = Partial<Pick<ISectionCollectionDefinition, "dictationName" | "itemTitle" | "title">>;

/** A section repeating a fixed number of times on one page, such as a passenger table's rows. */
export class SectionCollectionDefinition<TSection extends SectionModel = SectionModel> extends Definition implements ISectionCollectionDefinition {
    readonly count: number;
    readonly dictationName?: string;
    readonly isShared: boolean = false;
    readonly itemTitle: string;
    readonly title: string;

    constructor(
        name: string,
        pageDefinition: PageDefinition<PageModel>,
        private readonly ctor: SectionModelConstructor<TSection>,
        count: number,
        options?: ISectionCollectionDefinitionOptions
    ) {
        super(
            name,
            ctor,
            pageDefinition
        );

        this.count = count;
        this.dictationName = options?.dictationName;
        this.title = options?.title ?? this.getDisplayName();
        this.itemTitle = options?.itemTitle ?? this.title;

        pageDefinition.registerSection(this);

    }

    public createNew(): SectionCollection<TSection> {
        // each section carries this definition, so the same model class can serve two schemas
        const create = (): TSection => new this.ctor({ definition: this });

        return new SectionCollection(Array.from({ length: this.count }, create));
    }

    public getPageDefinition(): PageDefinition<PageModel> {
        return this.parent as PageDefinition<PageModel>;
    }

    public registerField(fieldDefinition: IFieldDefinition): void {
        this.registerChild(fieldDefinition);
    }
}
