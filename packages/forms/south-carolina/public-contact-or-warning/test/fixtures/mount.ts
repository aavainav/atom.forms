import { act, createElement, ComponentType } from "react";
import { vi, Mock } from "vitest";
import { createServices, mount } from "@common/testing";
import { ServicesContext } from "@common/react";
import { EventEmitter } from "@common/event-emitter";
import { ISectionBinding, FieldDefinition, FieldModel, SectionDefinition, SectionModel, TValueType } from "@forms/core";
import { standardValueLists, IValueListService, ValueListService } from "@forms/value-lists";

import { RecordPageModel } from "../../src/models/record-page/record-page";
import { IPublicContactOrWarningService, PublicContactOrWarningService } from "../../src/services";
import { publicContactOrWarningValueLists } from "../../src/value-lists";
import { createForm } from "./form";

/** The real value lists: the national ones and the form's own. */
export function createValueLists(): ValueListService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...publicContactOrWarningValueLists].forEach(definition => valueLists.registerList(definition));

    return valueLists;
}

/** The form's own service over the real value lists, as the app builds it. */
export function createPublicContactOrWarningService(valueLists: IValueListService = createValueLists()): PublicContactOrWarningService {
    return new PublicContactOrWarningService(valueLists);
}

const services = createServices(registration => registration.registerInstance(IPublicContactOrWarningService, createPublicContactOrWarningService()));

/** A section as mounted: its definition, the section instance it was drawn from, and what it wrote back. */
export interface IMountedSection<TSection extends SectionModel> {
    readonly definition: SectionDefinition<TSection>;
    readonly section: TSection;
    readonly setValue: Mock<ISectionBinding<TSection>["setValue"]>;
    readonly update: Mock<ISectionBinding<TSection>["update"]>;

    /** Runs the last update the section asked for against the section it was drawn from. */
    applyLastUpdate(): TSection;
}

type SectionComponent<TSection extends SectionModel> = ComponentType<{ binding: ISectionBinding<TSection> }>;

/** Renders one of the record page's section components against that section of a real, freshly built form, optionally changed first, recording what it writes back. */
export async function mountRecordSection<TSection extends SectionModel>(
    select: (page: RecordPageModel) => SectionDefinition<TSection>,
    component: SectionComponent<TSection>,
    prepare: (section: TSection) => TSection = section => section): Promise<IMountedSection<TSection>> {
    const page = (await createForm()).getRecordPageCollection().getFirstPage<RecordPageModel>();
    const definition = select(page);
    const section = prepare(page.get<TSection>(definition));
    const setValue = vi.fn<ISectionBinding<TSection>["setValue"]>();
    const update = vi.fn<ISectionBinding<TSection>["update"]>();
    const binding: ISectionBinding<TSection> = { onChanged: new EventEmitter<void>("fake-binding:changed").event, sectionDefinition: definition, find: () => section, get: () => section, setValue, update };

    mount(createElement(ServicesContext.Provider, { value: services }, createElement(component, { binding })));

    return { definition, section, setValue, update, applyLastUpdate: () => update.mock.lastCall![0].update(section) };
}

/** The ids of every field the section definition declares, as the section instance carries them. */
export function getFieldIds(section: SectionModel, definition: SectionDefinition<SectionModel>): Array<string> {
    return definition.children
        .filter((child): child is FieldDefinition<FieldModel<TValueType>> => child instanceof FieldDefinition)
        .map(child => section.get<FieldModel<TValueType>>(child).id!);
}

/** Finds a field's box by the field's id -- an input, or a select's toggle button -- failing if the component drew none. */
export function getControl(id: string | undefined): HTMLInputElement | HTMLButtonElement {
    const control = id ? document.getElementById(id) : null;

    if (!(control instanceof HTMLInputElement || control instanceof HTMLButtonElement)) {
        throw new Error(`No box was drawn for the field ${id}.`);
    }

    return control;
}

/** Finds a field's input by the field's id, failing if the component drew no input for it. */
export function getInput(id: string | undefined): HTMLInputElement {
    const input = getControl(id);

    if (!(input instanceof HTMLInputElement)) {
        throw new Error(`The field ${id} was not drawn as an input.`);
    }

    return input;
}

/** Types into an input the way a user would; React ignores a value set straight on the element. */
export function type(input: HTMLInputElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

/** Clicks an element the way a user would, letting React settle. */
export function click(element: HTMLElement): void {
    act(() => element.click());
}
