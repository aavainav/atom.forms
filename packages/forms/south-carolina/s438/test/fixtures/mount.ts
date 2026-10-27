import { act, createElement, ComponentType } from "react";
import { mount } from "@common/testing";
import { vi, Mock } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { ISectionBinding, FieldDefinition, FieldModel, PageModel, SectionDefinition, SectionModel, TValueType } from "@forms/core";

import { FrontPageModel } from "../../src/models/front-page/front-page";
import { TrialPageModel } from "../../src/models/trial-page/trial-page";
import { createForm, createTrialForm } from "./form";

/** A section as mounted: its definition, the section instance it was drawn from, and what it wrote back. */
export interface IMountedSection<TSection extends SectionModel> {
    readonly definition: SectionDefinition<TSection>;
    readonly section: TSection;
    readonly setValue: Mock<ISectionBinding<TSection>["setValue"]>;
    readonly update: Mock<ISectionBinding<TSection>["update"]>;
}

type SectionComponent<TSection extends SectionModel> = ComponentType<{ binding: ISectionBinding<TSection> }>;

/** Renders one of the front page's section components against that section of a real, freshly built form, recording what it writes back. */
export async function mountFrontSection<TSection extends SectionModel>(
    select: (page: FrontPageModel) => SectionDefinition<TSection>,
    component: SectionComponent<TSection>): Promise<IMountedSection<TSection>> {
    const page = (await createForm()).getFrontPageCollection().getFirstPage<FrontPageModel>();

    return mountSection(page, select(page), component);
}

/** Renders one of the trial page's section components against that section of a real, freshly built form, recording what it writes back. */
export async function mountTrialSection<TSection extends SectionModel>(
    select: (page: TrialPageModel) => SectionDefinition<TSection>,
    component: SectionComponent<TSection>): Promise<IMountedSection<TSection>> {
    const page = (await createTrialForm()).getTrialPageCollection().getFirstPage<TrialPageModel>();

    return mountSection(page, select(page), component);
}

function mountSection<TSection extends SectionModel>(page: PageModel, definition: SectionDefinition<TSection>, component: SectionComponent<TSection>): IMountedSection<TSection> {
    const section = page.get<TSection>(definition);
    const setValue = vi.fn<ISectionBinding<TSection>["setValue"]>();
    const update = vi.fn<ISectionBinding<TSection>["update"]>();
    const binding: ISectionBinding<TSection> = { onChanged: new EventEmitter<void>("fake-binding:changed").event, sectionDefinition: definition, find: () => section, get: () => section, setValue, update };

    mount(createElement(component, { binding }));

    return { definition, section, setValue, update };
}

/** The ids of every field the section definition declares, as the section instance carries them. */
export function getFieldIds(section: SectionModel, definition: SectionDefinition<SectionModel>): Array<string> {
    return definition.children
        .filter((child): child is FieldDefinition<FieldModel<TValueType>> => child instanceof FieldDefinition)
        .map(child => section.get<FieldModel<TValueType>>(child).id!);
}

/** Finds a field's input by the field's id, failing if the component drew no box for it. */
export function getInput(id: string | undefined): HTMLInputElement {
    const input = id ? document.getElementById(id) : null;

    if (!(input instanceof HTMLInputElement)) {
        throw new Error(`No input was drawn for the field ${id}.`);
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
