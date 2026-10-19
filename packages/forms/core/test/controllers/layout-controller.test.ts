import { describe, expect, it, vi } from "vitest";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { HiddenFieldModel } from "../../src/models/hidden-field";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { addCitationPage, createTestForm } from "../fixtures/citation-form";

/** A page with a section of nothing but a hidden link, and a section an officer fills. */
class LinkOnlyTestForm extends FormModel<any> { }
class LinkOnlyTestPage extends PageModel { }
class LinkOnlyLinkSection extends SectionModel { }
class LinkOnlyNameSection extends SectionModel { }

const linkOnlyForm = DefinitionFactory.form("link-only-test", LinkOnlyTestForm, {});
const linkOnlyPage = DefinitionFactory.page("link-only", linkOnlyForm, LinkOnlyTestPage);
const linkSection = DefinitionFactory.section("link", linkOnlyPage, LinkOnlyLinkSection);
const nameSection = DefinitionFactory.section("name", linkOnlyPage, LinkOnlyNameSection);

defineFields(linkSection, { unitId: { label: "Unit Link", ctor: HiddenFieldModel } });
defineFields(nameSection, { firstName: { label: "First Name", ctor: StringFieldModel } });

/** A report's layout controller, its pages reported in the tab order given, or the form's own. */
async function setup(form?: FormModel<any>, order?: (pageIds: Array<string>) => Array<string>) {
    const manager = new ControllerManager();
    manager.loadForm(form ?? await createTestForm());

    const pageIds = manager.getFormController().form.getPages().map(page => page.id!);
    manager.getNavigationController().setPageIds(order ? order(pageIds) : pageIds);

    return { layout: manager.getLayoutController(), manager };
}

describe("LayoutController", () => {
    it("lays a report out on paper until told otherwise, and says when it changes", async () => {
        const { layout } = await setup();
        const changed = vi.fn();
        layout.onChanged(changed);

        expect(layout.layout).toBe("paper");

        layout.setLayout("wizard");
        layout.setLayout("wizard");

        expect(layout.layout).toBe("wizard");
        expect(changed).toHaveBeenCalledOnce();
    });

    describe("its steps", () => {
        it("are each page's sections in definition order, headed by the section", async () => {
            const { layout } = await setup();

            expect(layout.getSteps().map(step => step.title)).toEqual(["Violator", "Charge"]);
        });

        it("say which page they are on when the page repeats", async () => {
            const { layout } = await setup(await addCitationPage(await createTestForm()));

            expect(layout.getSteps().map(step => step.title)).toEqual(["Violator · Page 1", "Charge · Page 1", "Violator · Page 2", "Charge · Page 2"]);
        });

        it("follow the pages in the order their tabs show", async () => {
            const { layout, manager } = await setup(await addCitationPage(await createTestForm()), pageIds => [...pageIds].reverse());
            const second = manager.getFormController().form.getPages()[1].id;

            expect(layout.getSteps()[0].pageId).toBe(second);
        });

        it("leave out a section holding nothing but hidden fields", async () => {
            const { layout } = await setup(await new LinkOnlyTestForm().initialize());

            expect(layout.getSteps().map(step => step.section)).toEqual([nameSection]);
        });
    });

    describe("going between steps", () => {
        it("goes to a step, held to the steps there are, and says so only when it moves", async () => {
            const { layout } = await setup();
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.goToStep(1);
            expect(layout.stepIndex).toBe(1);

            layout.goToStep(9);
            expect(layout.stepIndex).toBe(1);

            layout.goToStep(-3);
            expect(layout.stepIndex).toBe(0);

            expect(changed).toHaveBeenCalledTimes(2);
        });

        it("starts over when disposed", async () => {
            const { layout } = await setup();
            layout.setLayout("wizard");
            layout.goToStep(1);

            layout.dispose();

            expect(layout.layout).toBe("paper");
            expect(layout.stepIndex).toBe(0);
        });
    });
});
