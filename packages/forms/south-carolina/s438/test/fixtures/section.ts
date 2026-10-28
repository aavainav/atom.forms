import { act, createElement, ComponentType, ReactElement } from "react";
import { expect, vi } from "vitest";
import { mount, settle } from "@common/testing";
import {
    useForm,
    ControllerManager,
    FieldDefinition,
    FieldModel,
    HiddenFieldModel,
    IDefinition,
    IFormController,
    ISectionBinding,
    PageDefinition,
    PageModel,
    SectionDefinition,
    SectionModel,
    TValueType
} from "@forms/core";

import { FrontPageModel } from "../../src/models/front-page/front-page";
import { S438FormModel } from "../../src/models/s438-form";
import { TrialPageModel } from "../../src/models/trial-page/trial-page";
import { createForm, createTrialForm } from "./form";

type AnyField = FieldDefinition<FieldModel<TValueType>>;

// filling in a whole section re-renders it for every box, which can outlast vitest's 5s default while every package runs at once
vi.setConfig({ testTimeout: 20_000 });

/** Which page of the form a section sits on, and the form that carries it. */
export interface ISectionPage<TPage extends PageModel> {
    readonly create: () => Promise<S438FormModel>;
    readonly definition: (form: S438FormModel) => PageDefinition<TPage>;
    readonly page: (form: S438FormModel) => TPage;
}

export const frontPage: ISectionPage<FrontPageModel> = { create: createForm, definition: form => form.frontPage, page: form => form.getFrontPageCollection().getFirstPage<FrontPageModel>() };
// a court citation has no trial page, so the trial page's sections are drawn on a trial citation
export const trialPage: ISectionPage<TrialPageModel> = { create: createTrialForm, definition: form => form.trialPage, page: form => form.getTrialPageCollection().getFirstPage<TrialPageModel>() };

/** A section mounted over a real form and bound through a real form controller, so a write lands on the form as it would in the viewer. */
export interface IMountedSection<TSection extends SectionModel> {
    /** The fields the section draws: every one but a hidden reference. */
    readonly fields: ReadonlyArray<AnyField>;

    /** The box drawn for a field, by the field's id. */
    box(field: AnyField): HTMLElement | null;
    /** Enters something into a field's box the way a user would: types into a text box, or ticks a tick box or radio. */
    enter(field: AnyField): Promise<void>;
    /** The section as it now stands on the form. */
    section(): TSection;
    /** Types exactly what is given into a field's box, as a user would, for a box whose mask shapes what is typed. */
    type(field: AnyField, text: string): Promise<void>;
    /** A field's value as it now stands on the form. */
    value(field: AnyField): TValueType;
}

/** Mounts a section component over the first page holding it on a freshly built form. */
export async function mountSection<TPage extends PageModel, TSection extends SectionModel>(
    page: ISectionPage<TPage>,
    select: (page: TPage) => SectionDefinition<TSection>,
    component: ComponentType<{ binding: ISectionBinding<TSection> }>): Promise<IMountedSection<TSection> & { readonly container: HTMLElement }> {
    const { controller, pageModel, pageBinding } = await load(page);
    const definition = select(pageModel);
    const binding = pageBinding.getSection(definition);
    const container = await draw(controller, () => createElement(component, { binding }));

    return { container, ...bind(binding, getVisibleFields(definition)) };
}

async function load<TPage extends PageModel>(page: ISectionPage<TPage>) {
    const controllers = new ControllerManager();
    controllers.loadForm(await page.create());

    const controller = controllers.getFormController<S438FormModel>();
    const pageModel = page.page(controller.form);

    return { controllers, controller, pageModel, pageBinding: controller.getPageBinding(page.definition(controller.form), pageModel.id!) };
}

/** Draws the element, rendering it again on every update as the page holding it does. */
async function draw(controller: IFormController<S438FormModel>, render: () => ReactElement): Promise<HTMLElement> {
    const Host = () => {
        useForm(controller);
        return render();
    };

    const { container } = mount(createElement(Host));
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
        enter: async field => enter(box(field), field),
        section: () => binding.get(),
        type: async (field, text) => typeInto(box(field), field, text),
        value: field => binding.get().get<FieldModel<TValueType>>(field).getValue()
    };
}

async function enter(box: HTMLElement | null, field: AnyField): Promise<void> {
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
        // a masked box refuses what does not fit its shape, so a letter is tried where a digit is refused; a date box takes only a date
        const before = box.value;

        for (const text of box.type === "date" ? ["2024-01-02"] : ["1", "2", "A", "B"]) {
            type(box, text);

            if (box.value && box.value !== before) {
                break;
            }
        }

        act(() => box.dispatchEvent(new FocusEvent("blur")));
    } else {
        throw new Error(`The box for ${field.name} is a ${box.tagName}, which this fixture cannot fill in.`);
    }

    await settle();
}

/** Types exactly the text given into a field's text box, then leaves it. */
async function typeInto(box: HTMLElement | null, field: AnyField, text: string): Promise<void> {
    if (!(box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement)) {
        throw new Error(`No text box was drawn for ${field.name}.`);
    }

    type(box, text);
    act(() => box.dispatchEvent(new FocusEvent("blur")));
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

/** The ids of every field the section definition declares, as the section instance carries them; for a page's tests. */
export function getFieldIds(section: SectionModel, definition: SectionDefinition<SectionModel>): Array<string> {
    return definition.children
        .filter((child): child is AnyField => child instanceof FieldDefinition)
        .map(child => section.get<FieldModel<TValueType>>(child).id!);
}

/** Finds a field's input by the field's id, failing if the component drew no box for it; for a page's tests. */
export function getInput(id: string | undefined): HTMLInputElement {
    const input = id ? document.getElementById(id) : null;

    if (!(input instanceof HTMLInputElement)) {
        throw new Error(`No input was drawn for the field ${id}.`);
    }

    return input;
}

export interface IEveryBoxOptions {
    /** Fields drawn closed, which take nothing; checked to be disabled rather than filled in, and free to change as others are, since the form writes them. */
    readonly closed?: ReadonlyArray<AnyField>;
    /** Fields the section declares but does not draw yet; checked not to be drawn. */
    readonly notDrawn?: ReadonlyArray<AnyField>;
    /** Sets of boxes answering one question, as the paper prints them: choosing one clears the rest, so they may change one another. */
    readonly oneOf?: ReadonlyArray<ReadonlyArray<AnyField>>;
}

/**
 * Fills in every box the section draws, in the order its fields are declared, checking each writes to its own field and to no other --
 * a box wired to the wrong field fails, as a mapper writing into the neighbouring box fails its round trip.
 */
export async function expectEveryBoxWritesItsField<TSection extends SectionModel>(mounted: IMountedSection<TSection>, options: IEveryBoxOptions = {}): Promise<void> {
    const closed = new Set(options.closed);
    const notDrawn = new Set(options.notDrawn);
    const fields = mounted.fields.filter(field => !notDrawn.has(field));
    expect(fields.length, "the section draws some box").toBeGreaterThan(0);

    for (const field of notDrawn) {
        expect(mounted.box(field), `no box for ${field.name}, which is not drawn yet`).toBeNull();
    }

    for (const field of fields) {
        const box = mounted.box(field);
        expect(box, `a box for ${field.name}`).not.toBeNull();

        if (closed.has(field)) {
            expect(box, `${field.name} is closed`).toHaveProperty("disabled", true);
            continue;
        }

        const open = fields.filter(other => !closed.has(other));
        const before = new Map(open.map(other => [other, mounted.value(other)]));
        await mounted.enter(field);

        expect(mounted.value(field), `${field.name} takes what is entered`).not.toEqual(before.get(field));

        const answeringTogether = options.oneOf?.find(set => set.includes(field)) ?? [];

        for (const other of open.filter(other => other !== field && !answeringTogether.includes(other))) {
            expect(mounted.value(other), `entering ${field.name} leaves ${other.name} alone`).toEqual(before.get(other));
        }
    }
}
