// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { settle } from "@common/testing";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { dictationEvent, dictationTargetAttribute, IDictationController } from "../../src/controllers/dictation-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { BooleanFieldModel } from "../../src/models/boolean-field";
import { OptionFieldModel } from "../../src/models/option-field";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { addCitationPage, createTestForm } from "../fixtures/citation-form";
import { createRowsForm } from "../fixtures/rows-form";

/** Stands in for a host's recognizer: it says what it is told it heard. */
function fakeRecognizer() {
    const interim = new EventEmitter<string>("fake-interim");
    const phrase = new EventEmitter<string>("fake-phrase");
    const stopped = new EventEmitter<string | undefined>("fake-stopped");
    const recognizer = {
        onInterim: interim.event,
        onPhrase: phrase.event,
        onStopped: stopped.event,
        start: vi.fn(),
        stop: vi.fn(() => stopped.emit(undefined))
    };

    return {
        fail: (message: string) => stopped.emit(message),
        hear: async (text: string) => {
            phrase.emit(text);
            await settle();
        },
        hearing: (text: string) => interim.emit(text),
        recognizer
    };
}

/** A box as the controller sees one: marked with its field id, and answering what it is sent. */
function addBox(fieldId: string, answer: (text: string | undefined) => boolean = () => true): HTMLInputElement {
    const box = document.createElement("input");
    box.setAttribute(dictationTargetAttribute, fieldId);
    box.addEventListener(dictationEvent, event => event.detail.respond(Promise.resolve(answer(event.detail.text))));
    document.body.append(box);

    return box;
}

/** A page saying "Sex" twice, for a driver and an owner, each section named for dictation, and a plate known by other names. */
class NamedTestForm extends FormModel<any> { }
class NamedTestPage extends PageModel { }
class NamedDriverSection extends SectionModel { }
class NamedOwnerSection extends SectionModel { }

const namedForm = DefinitionFactory.form("named-test", NamedTestForm, {});
const namedPage = DefinitionFactory.page("named", namedForm, NamedTestPage);
const driverSection = DefinitionFactory.section("driver", namedPage, NamedDriverSection, { dictationName: "driver" });
const ownerSection = DefinitionFactory.section("owner", namedPage, NamedOwnerSection, { dictationName: "owner" });

defineFields(driverSection, {
    driverSex: { label: "Sex", ctor: OptionFieldModel },
    plate: { label: "Plate #", ctor: StringFieldModel, dictationNames: ["plate", "tag"] },
    cdlYes: { label: "Yes", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["cdl yes"] }
});
defineFields(ownerSection, {
    ownerSex: { label: "Sex", ctor: OptionFieldModel }
});

/** A page saying "Name" for a driver and on each of three passenger rows, the rows named for dictation. */
class RowsTestForm extends FormModel<any> { }
class RowsTestPage extends PageModel { }
class RowsDriverSection extends SectionModel { }
class RowsPassengerSection extends SectionModel { }

const rowsTestForm = DefinitionFactory.form("rows-test", RowsTestForm, {});
const rowsTestPage = DefinitionFactory.page("rows", rowsTestForm, RowsTestPage);
const rowsDriverSection = DefinitionFactory.section("driver", rowsTestPage, RowsDriverSection);
const passengersSection = DefinitionFactory.sectionCollection("passengers", rowsTestPage, RowsPassengerSection, 3, { dictationName: "passenger" });

defineFields(rowsDriverSection, {
    driverName: { label: "Name", ctor: StringFieldModel }
});
defineFields(passengersSection, {
    passengerName: { label: "Name", ctor: StringFieldModel }
});

/** Where a field sits, for finding it by its label. */
interface IFieldWhere {
    /** Which page, counting from zero; the first by default. */
    readonly page?: number;
    /** Which row of a section collection, counting from zero; the first by default. */
    readonly row?: number;
}

/** The id of the field with the label, on the page and in the row given. */
function fieldIdFor(manager: ControllerManager, label: string, { page = 0, row = 0 }: IFieldWhere = {}): string {
    const pageId = manager.getFormController().form.getPages()[page].id;
    const found = [...manager.getFormController().locator.placements].find(([, placement]) =>
        placement.definition.label === label && placement.pageId === pageId && placement.sectionOrdinal === row);

    return found![0];
}

/** A report with the fake recognizer set, its focus reported as the report viewer reports it. */
async function setup(form?: FormModel<any>) {
    const manager = new ControllerManager();
    manager.loadForm(form ?? await createTestForm());

    const dictation = manager.getController<IDictationController>(IDictationController);
    const fake = fakeRecognizer();
    dictation.setRecognizer(fake.recognizer);

    const onFocusIn = (event: FocusEvent): void => dictation.focusIn(event.target);
    document.addEventListener("focusin", onFocusIn);
    focusListeners.push(onFocusIn);

    return { dictation, fake, fieldIds: [...manager.getFormController().locator.placements.keys()], manager };
}

const focusListeners: Array<(event: FocusEvent) => void> = [];

afterEach(() => {
    focusListeners.splice(0).forEach(listener => document.removeEventListener("focusin", listener));
    document.body.innerHTML = "";
});

describe("DictationController", () => {
    it("has nothing to dictate with until the host gives a recognizer, and says so when it does", () => {
        const dictation = new ControllerManager().getController<IDictationController>(IDictationController);
        const changed = vi.fn();
        dictation.onChanged(changed);

        expect(dictation.canDictate).toBe(false);

        dictation.setRecognizer(fakeRecognizer().recognizer);

        expect(dictation.canDictate).toBe(true);
        expect(changed).toHaveBeenCalled();
    });

    describe("its target", () => {
        it("is the box of the report's last focused", async () => {
            const { dictation, fieldIds } = await setup();

            addBox(fieldIds[0]).focus();

            expect(dictation.targetFieldId).toBe(fieldIds[0]);
        });

        it("stays when focus moves to something that is not a box, such as the microphone", async () => {
            const { dictation, fieldIds } = await setup();
            const button = document.body.appendChild(document.createElement("button"));

            addBox(fieldIds[0]).focus();
            button.focus();

            expect(dictation.targetFieldId).toBe(fieldIds[0]);
        });

        it("is never a box of another report's", async () => {
            const { dictation } = await setup();

            addBox("another-report-field").focus();

            expect(dictation.targetFieldId).toBeUndefined();
        });
    });

    describe("listening", () => {
        it("starts and stops the recognizer", async () => {
            const { dictation, fake } = await setup();

            dictation.toggleListening();
            expect(dictation.isListening).toBe(true);
            expect(fake.recognizer.start).toHaveBeenCalledOnce();

            dictation.toggleListening();
            expect(dictation.isListening).toBe(false);
            expect(fake.recognizer.stop).toHaveBeenCalledOnce();
        });

        it("keeps the words heard so far of a phrase still being spoken", async () => {
            const { dictation, fake } = await setup();
            dictation.listen();

            fake.hearing("four four");

            expect(dictation.heard).toBe("four four");
        });

        it("says what went wrong when the recognizer fails", async () => {
            const { dictation, fake } = await setup();
            dictation.listen();

            fake.fail("The microphone was not allowed.");

            expect(dictation.isListening).toBe(false);
            expect(dictation.message).toBe("The microphone was not allowed.");
        });

        /** Another report comes in: nothing it heard or aimed at belongs to it, but the host's recognizer still does. */
        it("stops and forgets what it heard and where it was going when reset, keeping the recognizer", async () => {
            const { dictation, fake, fieldIds } = await setup();
            addBox(fieldIds[0]).focus();
            dictation.listen();
            fake.hearing("four four");

            dictation.reset();

            expect(fake.recognizer.stop).toHaveBeenCalledOnce();
            expect([dictation.isListening, dictation.heard, dictation.message, dictation.targetFieldId]).toEqual([false, undefined, undefined, undefined]);
            expect(dictation.canDictate).toBe(true);
        });
    });

    describe("a phrase", () => {
        it("goes to the target box", async () => {
            const { dictation, fake, fieldIds } = await setup();
            const answer = vi.fn(() => true);
            addBox(fieldIds[0], answer).focus();
            dictation.listen();

            await fake.hear(" 4471 KD ");

            expect(answer).toHaveBeenCalledWith("4471 KD");
            expect(dictation.message).toBeUndefined();
            expect(dictation.heard).toBeUndefined();
        });

        it("that the box refuses is said not to fit", async () => {
            const { dictation, fake, fieldIds } = await setup();
            addBox(fieldIds[0], () => false).focus();
            dictation.listen();

            await fake.hear("banana");

            expect(dictation.message).toBe("\"banana\" doesn't fit that box.");
        });

        it("asks for a box when there is none, or the one there was is gone", async () => {
            const { dictation, fake, fieldIds } = await setup();
            dictation.listen();

            await fake.hear("hello");
            expect(dictation.message).toBe("Click a box to dictate into it.");

            const box = addBox(fieldIds[0]);
            box.focus();
            box.remove();

            await fake.hear("hello");
            expect(dictation.message).toBe("Click a box to dictate into it.");
        });
    });

    describe("the spoken commands", () => {
        it("empties the target box on \"erase field\"", async () => {
            const { dictation, fake, fieldIds } = await setup();
            const answer = vi.fn(() => true);
            addBox(fieldIds[0], answer).focus();
            dictation.listen();

            await fake.hear("Erase field.");

            expect(answer).toHaveBeenCalledWith(undefined);
        });

        it("moves to the next and previous box on \"next field\" and \"previous field\", a select by its toggle", async () => {
            const { dictation, fake, fieldIds } = await setup();
            const first = addBox(fieldIds[0]);
            const select = document.body.appendChild(document.createElement("div"));
            select.setAttribute(dictationTargetAttribute, fieldIds[1]);
            const toggle = select.appendChild(document.createElement("button"));
            first.focus();
            dictation.listen();

            await fake.hear("next field");
            expect(document.activeElement).toBe(toggle);
            expect(dictation.targetFieldId).toBe(fieldIds[1]);

            await fake.hear("previous field");
            expect(document.activeElement).toBe(first);
            expect(dictation.targetFieldId).toBe(fieldIds[0]);
        });

        it("stops listening on \"stop listening\"", async () => {
            const { dictation, fake } = await setup();
            dictation.listen();

            await fake.hear("stop listening");

            expect(dictation.isListening).toBe(false);
        });
    });

    it("leaves a phrase to the report that is listening, when two share a recognizer", async () => {
        const { dictation, fake, fieldIds } = await setup();
        const other = new ControllerManager().getController<IDictationController>(IDictationController);
        other.setRecognizer(fake.recognizer);
        const answer = vi.fn(() => true);
        addBox(fieldIds[0], answer).focus();
        dictation.listen();

        await fake.hear("hello");

        expect(answer).toHaveBeenCalledOnce();
        expect(other.message).toBeUndefined();
    });

    it("stops listening when its recognizer is taken away, or it is disposed", async () => {
        const { dictation, fake } = await setup();

        dictation.listen();
        dictation.setRecognizer(undefined);
        expect(fake.recognizer.stop).toHaveBeenCalledOnce();
        expect(dictation.canDictate).toBe(false);

        dictation.setRecognizer(fake.recognizer);
        dictation.listen();
        dictation.dispose();
        expect(fake.recognizer.stop).toHaveBeenCalledTimes(2);
    });

    it("forgets what it last said once disposed", async () => {
        const { dictation, fake } = await setup();
        dictation.listen();
        fake.fail("The microphone is off.");

        dictation.dispose();

        expect(dictation.message).toBeUndefined();
        expect(dictation.isListening).toBe(false);
    });

    it("says nothing when it is given the recognizer it already has", async () => {
        const { dictation, fake } = await setup();
        const changed = vi.fn();
        dictation.onChanged(changed);

        dictation.setRecognizer(fake.recognizer);

        expect(changed).not.toHaveBeenCalled();
    });

    it("does not start listening when its manager starts it", () => {
        const manager = new ControllerManager();
        const fake = fakeRecognizer();
        const dictation = manager.getController<IDictationController>(IDictationController);

        dictation.setRecognizer(fake.recognizer);

        expect(dictation.isListening).toBe(false);
        expect(fake.recognizer.start).not.toHaveBeenCalled();
    });

    describe("values after labels", () => {
        /** A report with every field mounted as a box, the first page showing, and what each box was sent. */
        async function labelled(form?: FormModel<any>) {
            const report = await setup(form);
            const said = new Map<string, string | undefined>();
            const refuse = new Set<string>();

            for (const fieldId of report.fieldIds) {
                addBox(fieldId, text => {
                    said.set(fieldId, text);
                    return text !== "" && !refuse.has(fieldId);
                });
            }

            report.manager.getController<INavigationController>(INavigationController).setActivePage(report.manager.getFormController().form.getPages()[0].id);
            report.dictation.listen();

            return { ...report, refuse, said };
        }

        it("fills each box named in the phrase, says which, and leaves the target on the last", async () => {
            const { dictation, fake, manager, said } = await labelled();

            await fake.hear("First name Dana offense description following too closely");

            expect(said.get(fieldIdFor(manager, "First name"))).toBe("Dana");
            expect(said.get(fieldIdFor(manager, "Offense description"))).toBe("following too closely");
            expect(dictation.message).toBe("Filled First name, Offense description.");
            expect(dictation.targetFieldId).toBe(fieldIdFor(manager, "Offense description"));
        });

        it("reads a label whatever its case and punctuation, and # as number", async () => {
            const { fake, manager, said } = await labelled(await createRowsForm());

            await fake.hear("NAME: Dana # 12");

            expect(said.get(fieldIdFor(manager, "Name"))).toBe("Dana");
            expect(said.get(fieldIdFor(manager, "Number"))).toBe("12");
        });

        it("sends a phrase that does not start with a label to the target", async () => {
            const { fake, manager, said } = await labelled();
            document.querySelector<HTMLInputElement>(`[${dictationTargetAttribute}="${fieldIdFor(manager, "First name")}"]`)!.focus();

            await fake.hear("Dana first name");

            expect(said.get(fieldIdFor(manager, "First name"))).toBe("Dana first name");
        });

        it("names the box a value did not fit, and still fills the rest", async () => {
            const { dictation, fake, manager, refuse, said } = await labelled();
            refuse.add(fieldIdFor(manager, "First name"));

            await fake.hear("first name 42 offense description speeding");

            expect(dictation.message).toBe("\"42\" doesn't fit First name.");
            expect(said.get(fieldIdFor(manager, "Offense description"))).toBe("speeding");
        });

        it("asks for a value when a label has none after it", async () => {
            const { dictation, fake } = await labelled();

            await fake.hear("first name");

            expect(dictation.message).toBe("Say a value after First name.");
        });

        it("fills the box on the page showing, not the same box on another page", async () => {
            const { fake, manager, said } = await labelled(await addCitationPage(await createTestForm()));
            manager.getController<INavigationController>(INavigationController).setActivePage(manager.getFormController().form.getPages()[1].id);

            await fake.hear("first name Dana");

            expect(said.get(fieldIdFor(manager, "First name", { page: 1 }))).toBe("Dana");
            expect(said.has(fieldIdFor(manager, "First name", { page: 0 }))).toBe(false);
        });

        it("sends a label repeated on the page to the last target's row, else to the first", async () => {
            const { fake, manager, said } = await labelled(await createRowsForm());

            await fake.hear("name Dana");
            expect(said.get(fieldIdFor(manager, "Name", { row: 0 }))).toBe("Dana");

            document.querySelector<HTMLInputElement>(`[${dictationTargetAttribute}="${fieldIdFor(manager, "Number", { row: 2 })}"]`)!.focus();
            await fake.hear("name Lee");
            expect(said.get(fieldIdFor(manager, "Name", { row: 2 }))).toBe("Lee");
        });
    });

    describe("pages", () => {
        /** A report of two pages, both reported as tabs, the first showing, with every field mounted as a box. */
        async function paged() {
            const report = await setup(await addCitationPage(await createTestForm()));
            const navigation = report.manager.getController<INavigationController>(INavigationController);
            const pageIds = report.manager.getFormController().form.getPages().map(page => page.id!);

            report.fieldIds.forEach(fieldId => addBox(fieldId));
            navigation.setPageIds(pageIds);
            navigation.setActivePage(pageIds[0]);
            report.dictation.listen();

            return { ...report, navigation, pageIds };
        }

        it("goes to the tab asked for by its number, written as a word or a digit", async () => {
            const { fake, navigation, pageIds } = await paged();

            for (const phrase of ["page two", "go to page 2", "Open page two."]) {
                navigation.clear();
                await fake.hear(phrase);

                expect(navigation.target?.pageId).toBe(pageIds[1]);
            }
        });

        it("steps to the next and previous tab", async () => {
            const { fake, navigation, pageIds } = await paged();

            await fake.hear("next page");
            expect(navigation.target?.pageId).toBe(pageIds[1]);

            navigation.setActivePage(pageIds[1]);
            await fake.hear("previous page");
            expect(navigation.target?.pageId).toBe(pageIds[0]);
        });

        it("says there is no such page", async () => {
            const { dictation, fake, navigation } = await paged();

            await fake.hear("page seven");

            expect(dictation.message).toBe("There is no page 7.");
            expect(navigation.target).toBeUndefined();
        });

        it("focuses the first open box on the page once it shows, making it the target", async () => {
            const { dictation, fake, manager, navigation, pageIds } = await paged();

            await fake.hear("page two");
            navigation.setActivePage(pageIds[1]);

            await vi.waitFor(() => expect(dictation.targetFieldId).toBe(manager.getFormController().locator.getFieldIds(pageIds[1])[0]));
        });

        it("leaves focus alone when a page is opened by its tab", async () => {
            const { dictation, navigation, pageIds } = await paged();

            navigation.setActivePage(pageIds[1]);
            await new Promise(resolve => requestAnimationFrame(resolve));

            expect(dictation.targetFieldId).toBeUndefined();
        });
    });

    describe("erasing", () => {
        /** A report with every field mounted as a box that records what it was sent, the first page showing. */
        async function erasable() {
            const report = await setup();
            const said = new Map<string, string | undefined>();

            report.fieldIds.forEach(fieldId => addBox(fieldId, text => {
                said.set(fieldId, text);
                return text !== "";
            }));
            report.manager.getController<INavigationController>(INavigationController).setActivePage(report.manager.getFormController().form.getPages()[0].id);
            report.dictation.listen();

            return { ...report, said };
        }

        it("empties a box named before or after \"erase\", and says so", async () => {
            const { dictation, fake, manager, said } = await erasable();

            await fake.hear("first name erase");
            expect(said.get(fieldIdFor(manager, "First name"))).toBeUndefined();
            expect(said.has(fieldIdFor(manager, "First name"))).toBe(true);
            expect(dictation.message).toBe("Erased First name.");

            await fake.hear("erase offense description");
            expect(said.has(fieldIdFor(manager, "Offense description"))).toBe(true);
            expect(dictation.message).toBe("Erased Offense description.");
        });

        it("says both what it filled and what it erased", async () => {
            const { dictation, fake } = await erasable();

            await fake.hear("first name Dana offense description erase");

            expect(dictation.message).toBe("Filled First name. Erased Offense description.");
        });

        it("leaves a value that only sounds like clearing to be a value", async () => {
            const { fake, manager, said } = await erasable();

            await fake.hear("first name clear");
            expect(said.get(fieldIdFor(manager, "First name"))).toBe("clear");

            await fake.hear("first name Clearfield");
            expect(said.get(fieldIdFor(manager, "First name"))).toBe("Clearfield");
        });
    });

    describe("help", () => {
        it("lists every command, each with what it does", () => {
            const { commands } = new ControllerManager().getController<IDictationController>(IDictationController);

            expect(commands.map(command => command.phrase)).toEqual(["next field", "previous field", "erase field", "next page", "previous page", "dictation help", "stop listening"]);
            expect(commands.every(command => command.description.length > 0)).toBe(true);
        });

        it("opens its help on \"dictation help\", or says there is none", async () => {
            const { dictation, fake } = await setup();
            const open = vi.fn();
            dictation.listen();

            await fake.hear("dictation help");
            expect(dictation.message).toBe("Help isn't available here.");

            dictation.setHelpOpener(open);
            await fake.hear("Dictation help.");
            expect(open).toHaveBeenCalledOnce();
        });

        it("names the boxes on the page showing, once each, in form order", async () => {
            const { dictation, manager } = await setup(await createRowsForm());

            expect(dictation.getDictationNames()).toEqual([]);

            manager.getController<INavigationController>(INavigationController).setActivePage(manager.getFormController().form.getPages()[0].id);

            expect(dictation.getDictationNames().map(box => box.label)).toEqual(["Title", "Name", "Number", "Seat", "Belted", "Position", "Label"]);
            expect(dictation.getDictationNames().every(box => box.names.length === 0)).toBe(true);
        });
    });
});

describe("names for dictation", () => {
    /** The named form, every field mounted as a box that records what it was sent, its page showing. */
    async function named() {
        const report = await setup(await new NamedTestForm().initialize());
        const said = new Map<string, string | undefined>();
        const sexes = report.fieldIds.filter(fieldId => report.manager.getFormController().locator.placements.get(fieldId)!.definition.label === "Sex");

        report.fieldIds.forEach(fieldId => addBox(fieldId, text => {
            said.set(fieldId, text);
            return true;
        }));
        report.manager.getController<INavigationController>(INavigationController).setActivePage(report.manager.getFormController().form.getPages()[0].id);
        report.dictation.listen();

        return { ...report, driverSex: sexes[0], ownerSex: sexes[1], said };
    }

    it("reaches a field by any of its other names, and says its label", async () => {
        const { dictation, fake, manager, said } = await named();
        const plate = fieldIdFor(manager, "Plate #");

        await fake.hear("tag 4471 KD");

        expect(said.get(plate)).toBe("4471 KD");
        expect(dictation.message).toBe("Filled Plate #.");
    });

    it("picks a repeated label's box by its section's name", async () => {
        const { driverSex, fake, ownerSex, said } = await named();

        await fake.hear("owner sex female driver sex male");

        expect(said.get(ownerSex)).toBe("female");
        expect(said.get(driverSex)).toBe("male");
    });

    it("reaches a field whose label is turned off only by its names, and calls it by the first", async () => {
        const { dictation, fake, manager, said } = await named();
        const cdlYes = fieldIdFor(manager, "Yes");

        // its label is not a name, so with no box in hand "yes" has nowhere to go
        await fake.hear("yes");
        expect(said.has(cdlYes)).toBe(false);
        expect(dictation.message).toBe("Click a box to dictate into it.");

        await fake.hear("cdl yes");
        expect(said.get(cdlYes)).toBe("");
        expect(dictation.message).toBe("Filled cdl yes.");
    });

    it("keeps the repeated label alone to the first box, as before", async () => {
        const { driverSex, fake, said } = await named();

        await fake.hear("sex male");

        expect(said.get(driverSex)).toBe("male");
    });

    it("names each box on the page for the help, with its other names and its section's name before them", async () => {
        const { dictation } = await named();

        expect(dictation.getDictationNames()).toEqual([
            { label: "Sex", names: ["driver sex", "owner sex"] },
            { label: "Plate #", names: ["plate", "tag", "driver plate #", "driver plate", "driver tag"] },
            { label: "Yes", names: ["cdl yes", "driver cdl yes"] }
        ]);
    });
});

describe("rows by number", () => {
    /** The rows form, every field mounted as a box that records what it was sent, its page showing. */
    async function rows() {
        const report = await setup(await new RowsTestForm().initialize());
        const said = new Map<string, string | undefined>();
        const placements = report.manager.getFormController().locator.placements;

        report.fieldIds.forEach(fieldId => addBox(fieldId, text => {
            said.set(fieldId, text);
            return true;
        }));
        report.manager.getController<INavigationController>(INavigationController).setActivePage(report.manager.getFormController().form.getPages()[0].id);
        report.dictation.listen();

        /** The id of a passenger row's Name, counting rows from zero. */
        const passenger = (row: number) => report.fieldIds.find(fieldId => placements.get(fieldId)!.definition.getSectionDefinition() === passengersSection && placements.get(fieldId)!.sectionOrdinal === row)!;

        return { ...report, passenger, said };
    }

    it("reaches a row by its number, whichever row it is in", async () => {
        const { fake, passenger, said } = await rows();

        await fake.hear("passenger 3 name Lee");
        expect(said.get(passenger(2))).toBe("Lee");

        await fake.hear("passenger 1 name Kim");
        expect(said.get(passenger(0))).toBe("Kim");
    });

    it("reads a row's number said as a word", async () => {
        const { fake, passenger, said } = await rows();

        await fake.hear("passenger two name Ray");

        expect(said.get(passenger(1))).toBe("Ray");
    });

    /** Number words are read as digits only to find the box. */
    it("sends a value's number words as they were heard", async () => {
        const { fake, passenger, said } = await rows();

        await fake.hear("passenger 2 name Room Four");

        expect(said.get(passenger(1))).toBe("Room Four");
    });

    it("names a list's boxes for the help with # for the row", async () => {
        const { dictation } = await rows();

        expect(dictation.getDictationNames()).toEqual([{ label: "Name", names: ["passenger name", "passenger # name"] }]);
    });
});
