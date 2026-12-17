import { act, createElement, ComponentType, ReactElement } from "react";
import { expect, vi } from "vitest";
import { createServices, mount, settle, waitFor } from "@common/testing";
import { ServicesContext } from "@common/react";
import {
    useForm,
    ControllerManager,
    ControllerManagerContext,
    FieldDefinition,
    FieldModel,
    HiddenFieldModel,
    IDefinition,
    IFormController,
    IPageBinding,
    ISectionBinding,
    ISectionCollectionBinding,
    PageDefinition,
    PageModel,
    SectionCollection,
    SectionCollectionDefinition,
    SectionDefinition,
    SectionModel,
    TValueType
} from "@forms/core";

import { IValueListService, ValueListService } from "@forms/value-lists";

import { DemoCrashFormBase } from "../../src/models/demo-crash-form-base";
import { IDemoCrashService } from "../../src/services";
import { createForm } from "./form";
import { createDemoCrashService, createStandInLists, standInDescription } from "./service";

type AnyField = FieldDefinition<FieldModel<TValueType>>;

/** Any edition of the report. */
type AnyEdition = DemoCrashFormBase<object>;

/** Builds the form a section is mounted over; the base edition unless a test names another. */
export type CreateForm = () => Promise<AnyEdition>;

// filling in a whole section re-renders it for every box, which can outlast vitest's 5s default while every package runs at once
vi.setConfig({ testTimeout: 20_000 });

/** Which page of the form a section sits on. */
export interface ISectionPage<TPage extends PageModel> {
    readonly definition: (form: AnyEdition) => PageDefinition<TPage>;
    readonly page: (form: AnyEdition) => TPage;
}

export const collisionPage: ISectionPage<ReturnType<AnyEdition["getCollisionPage"]>> = { definition: form => form.collisionPage, page: form => form.getCollisionPage() };
export const narrativePage: ISectionPage<ReturnType<AnyEdition["getNarrativePage"]>> = { definition: form => form.narrativePage, page: form => form.getNarrativePage() };
export const personPage: ISectionPage<ReturnType<AnyEdition["getPersonPages"]>[number]> = { definition: form => form.personPage, page: form => form.getPersonPages()[0] };
export const unitPage: ISectionPage<ReturnType<AnyEdition["getUnitPages"]>[number]> = { definition: form => form.unitPage, page: form => form.getUnitPages()[0] };

/** A section, or one row of a collection, mounted over a real form and bound through a real form controller, so a write lands on the form as it would in the report editor. */
export interface IMountedSection<TSection extends SectionModel> {
    /** The fields the section draws: every one but a hidden reference. */
    readonly fields: ReadonlyArray<AnyField>;

    /** The box drawn for a field, by the field's id. */
    box(field: AnyField): HTMLElement | null;
    /** Enters something into a field's box the way a user would: types into a text box, ticks a tick box, picks a coded box's first option, or the one with the code given. */
    enter(field: AnyField, code?: string): Promise<void>;
    /** The section as it now stands on the form. */
    section(): TSection;
    /** A field's value as it now stands on the form. */
    value(field: AnyField): TValueType;
}

/** Mounts a section component over the first page holding it on a freshly built form. */
export async function mountSection<TPage extends PageModel, TSection extends SectionModel>(
    page: ISectionPage<TPage>,
    select: (page: TPage) => SectionDefinition<TSection>,
    component: ComponentType<{ binding: ISectionBinding<TSection> }>,
    create: CreateForm = createForm,
    valueLists: ValueListService = createStandInLists()): Promise<IMountedSection<TSection> & { readonly container: HTMLElement }> {
    const { controller, pageModel, pageBinding } = await load(page, create);
    const definition = select(pageModel);
    const binding = pageBinding.getSection(definition);
    const container = await draw(controller, () => createElement(component, { binding }), valueLists);

    return { container, ...bind(binding, getVisibleFields(definition)) };
}

/** Mounts a section collection's component over the first page holding it, with one handle per row. */
export async function mountRows<TPage extends PageModel, TSection extends SectionModel>(
    page: ISectionPage<TPage>,
    select: (page: TPage) => SectionCollectionDefinition<TSection>,
    component: ComponentType<{ binding: ISectionCollectionBinding<TSection> }>,
    create: CreateForm = createForm,
    valueLists: ValueListService = createStandInLists()): Promise<{ readonly container: HTMLElement; readonly rows: ReadonlyArray<IMountedSection<TSection>> }> {
    const { controller, pageModel, pageBinding } = await load(page, create);
    const definition = select(pageModel);
    const binding = pageBinding.getSectionCollection(definition);
    const container = await draw(controller, () => createElement(component, { binding }), valueLists);
    const fields = getVisibleFields(definition);

    return { container, rows: Array.from({ length: definition.count }, (_, index) => bind(binding.getSection(index), fields)) };
}

/** Mounts a page component over the first page of its kind on a freshly built form. */
export async function mountPage<TPage extends PageModel>(
    page: ISectionPage<TPage>,
    component: ComponentType<{ binding: IPageBinding<TPage> }>,
    create: CreateForm = createForm,
    valueLists: ValueListService = createStandInLists()): Promise<{ readonly container: HTMLElement; readonly page: TPage }> {
    const { controllers, controller, pageModel, pageBinding } = await load(page, create);
    const container = await draw(controller, () => createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(component, { binding: pageBinding })), valueLists);

    return { container, page: pageModel };
}

async function load<TPage extends PageModel>(page: ISectionPage<TPage>, create: CreateForm) {
    const controllers = new ControllerManager();
    controllers.loadForm(await create());

    const controller = controllers.getFormController<AnyEdition>();
    const pageModel = page.page(controller.form);

    return { controllers, controller, pageModel, pageBinding: controller.getPageBinding(page.definition(controller.form), pageModel.id!) };
}

/** Checks each of the page's sections is drawn marked, in order, so the wizard layout can show it alone, and which headings are left to paper. */
export function expectSectionsMarked(container: HTMLElement, page: PageModel, paperOnly: ReadonlyArray<string>): void {
    const sections = page.getChildDefinitions().filter(definition => definition instanceof SectionDefinition || definition instanceof SectionCollectionDefinition);

    expect(Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"))).toEqual(sections.map(section => section.id));
    expect(Array.from(container.querySelectorAll(".f-show-in--paper"), heading => heading.textContent)).toEqual(paperOnly);
}

/** A box a field on a page is drawn in. */
export interface IPageBox {
    /** The definition of the field drawn in it. */
    readonly definition: AnyField;
    /** The field as the page holds it, whose id is the box's. */
    readonly field: FieldModel<TValueType>;
}

/** The boxes every field on the page should be drawn in, section by section and row by row; hidden references are left out. */
export function getPageBoxes(page: PageModel): Array<IPageBox> {
    return page.getChildDefinitions().flatMap(definition => {
        const sections = definition instanceof SectionCollectionDefinition
            ? page.get<SectionCollection<SectionModel>>(definition).getSections()
            : definition instanceof SectionDefinition ? [page.get<SectionModel>(definition)] : [];

        return sections.flatMap(section => getVisibleFields(definition).map(field => ({ definition: field, field: section.get<FieldModel<TValueType>>(field) })));
    });
}

/** The ids of the boxes every field on the page should be drawn in, section by section and row by row; hidden references are left out. */
export function getPageFieldIds(page: PageModel): Array<string> {
    return getPageBoxes(page).map(box => box.field.id!);
}

/** Draws the element with the form's real service over the value lists given, rendering it again on every update as the page holding it does. */
async function draw(controller: IFormController<AnyEdition>, render: () => ReactElement, valueLists: ValueListService): Promise<HTMLElement> {
    const services = createServices(registration => {
        registration.registerInstance(IDemoCrashService, createDemoCrashService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const Host = () => {
        useForm(controller);
        return render();
    };

    const { container } = mount(createElement(ServicesContext.Provider, { value: services }, createElement(Host)));

    // a coded box loads its options after the first render
    await settle();

    return container;
}

function bind<TSection extends SectionModel>(binding: ISectionBinding<TSection>, fields: ReadonlyArray<AnyField>): IMountedSection<TSection> {
    const box = (field: AnyField) => {
        const id = binding.get().get<FieldModel<TValueType>>(field).id;
        return id ? document.getElementById(id) : null;
    };

    return {
        fields,
        box,
        enter: async (field, code) => enter(box(field), field, code),
        section: () => binding.get(),
        value: field => binding.get().get<FieldModel<TValueType>>(field).getValue()
    };
}

async function enter(box: HTMLElement | null, field: AnyField, code?: string): Promise<void> {
    if (!box) {
        throw new Error(`No box was drawn for ${field.name}.`);
    }

    // a browser takes nothing into a closed box, but jsdom would let the events through
    if ((box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement || box instanceof HTMLButtonElement) && box.disabled) {
        throw new Error(`The box for ${field.name} is closed, so nothing can be entered; a test expecting that lists it as closed.`);
    }

    if (box instanceof HTMLInputElement && (box.type === "checkbox" || box.type === "radio")) {
        act(() => box.click());
    } else if (box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement) {
        // a masked box refuses what does not fit its shape, so a letter is tried where a digit is refused; what is typed differs from what is there
        const before = box.value;

        for (const text of ["1", "2", "A", "B"]) {
            type(box, text);

            if (box.value && box.value !== before) {
                break;
            }
        }

        act(() => box.dispatchEvent(new FocusEvent("blur")));
    } else if (box instanceof HTMLButtonElement) {
        // a coded box: open its menu and pick the option with the code, or the first
        act(() => box.click());

        // the menu is drawn at the end of the document, found by the id its box names
        const menu = document.getElementById(box.getAttribute("aria-controls") ?? "");
        const find = (): HTMLElement | undefined => {
            const items = Array.from(menu?.querySelectorAll<HTMLElement>(".f-field-select__dropdown-item") ?? []);
            return code === undefined ? items[0] : items.find(candidate => candidate.textContent?.startsWith(`${code} - `));
        };

        // a real list loads its options in a chunk of its own, after the box opens
        await waitFor(() => !!menu?.querySelector(".f-field-select__dropdown-item"), `The coded box for ${field.name} offered nothing to pick.`);

        // a long list shows only its first options, so a code further down is searched for, as an officer would
        const search = menu?.querySelector<HTMLInputElement>(".f-field-select__search input");
        if (code !== undefined && search && !find()) {
            type(search, code);
            await waitFor(() => !!find(), `The coded box for ${field.name} found nothing for ${code}.`);
        }

        if (!find()) {
            throw new Error(`The coded box for ${field.name} offered nothing for ${code}.`);
        }

        act(() => find()!.click());
    } else {
        throw new Error(`The box for ${field.name} is a ${box.tagName}, which this fixture cannot fill in.`);
    }

    await settle();
}

/** Types into a box the way a user would; React ignores a value set straight on the element. */
export function type(box: HTMLInputElement | HTMLTextAreaElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(box), "value")!.set!;

    act(() => {
        setValue.call(box, value);
        box.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

/** A section's own fields that are drawn: every one but a hidden reference. */
export function getVisibleFields(definition: IDefinition): Array<AnyField> {
    return definition.children.filter((child): child is AnyField => child instanceof FieldDefinition && child.valueType !== HiddenFieldModel);
}

export interface IEveryBoxOptions {
    /** Fields drawn closed, which take nothing; checked to be disabled rather than filled in, and free to change as others are, since the form writes them. */
    readonly closed?: ReadonlyArray<AnyField>;
    /** The list each coded box draws from; every coded box the section draws is named here. */
    readonly lists?: ReadonlyArray<readonly [AnyField, string]>;
}

/**
 * Fills in every box the section draws, in the order its fields are declared, checking each writes to its own field and to no other --
 * a box wired to the wrong field fails, as a mapper writing into the neighbouring box fails its round trip.
 */
export async function expectEveryBoxWritesItsField<TSection extends SectionModel>(mounted: IMountedSection<TSection>, options: IEveryBoxOptions = {}): Promise<void> {
    const closed = new Set(options.closed);
    const { fields } = mounted;
    expect(fields.length, "the section draws some box").toBeGreaterThan(0);

    for (const field of fields) {
        const box = mounted.box(field);
        expect(box, `a box for ${field.name}`).not.toBeNull();

        if (closed.has(field)) {
            expect(box, `${field.name} is closed`).toHaveProperty("disabled", true);
            continue;
        }

        const open = fields.filter(other => !closed.has(other));
        const before = new Map(open.map(other => [other, mounted.value(other)]));
        const list = box instanceof HTMLButtonElement && box.closest(".f-field-select") ? listOf(field, options) : undefined;
        await mounted.enter(field);

        expect(mounted.value(field), `${field.name} takes what is entered`).not.toEqual(before.get(field));

        if (list) {
            expect(mounted.value(field), `${field.name} draws from ${list}`).toMatchObject({ description: standInDescription(list) });
        }

        for (const other of open.filter(other => other !== field)) {
            expect(mounted.value(other), `entering ${field.name} leaves ${other.name} alone`).toEqual(before.get(other));
        }
    }
}

/** The list a coded box should draw from, which a test checking every box must name. */
function listOf(field: AnyField, options: IEveryBoxOptions): string {
    const list = options.lists?.find(([candidate]) => candidate === field)?.[1];

    if (!list) {
        throw new Error(`${field.name} is a coded box, so the test names the list it draws from.`);
    }

    return list;
}
