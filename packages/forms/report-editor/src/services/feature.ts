import { ComponentType } from "react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { IActor, IController, IControllerManager, IControllerToken, IFormController, IModalOptions, FormModel, FormStatus, FormType, ReportRole, TooltipPlacement } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

import { IReportBundle, IReportEditorDataManager } from "./report-editor";

export const IFeatureService = createService<IFeatureService>("forms-report-editor-feature-service");

/** Holds the features the report editor offers, and decides where their options and panels are offered. */
export interface IFeatureService {
    /** The context options are decided in: the form as it stands, its host, and how the user stands to it. */
    getOptionContext: (controllers: IControllerManager, dataManager?: IReportEditorDataManager<any>) => IReportEditorOptionContext;
    /** The controllers whether an option shows is worked out from: the form, which the rules read, and what each option's `dependencies` names. */
    getOptionDependencies: () => ReadonlyArray<IControllerToken<IController>>;
    /** The form's options, in the order the bar renders them. */
    getOptions: (context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides) => Array<IReportEditorOption>;
    /** The panel registered under the id; undefined for an id never registered. */
    getPanel: (id: string) => IReportEditorPanel | undefined;
    /** Whether the identified option is offered: its rules, the host's over them, then its `canShow`. False for an id never registered. */
    isOptionShown: (id: string, context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides) => boolean;
    /** Whether the identified panel is offered: where its own feature's option of the same id is shown, and always when the feature has none. False for an id never registered. */
    isPanelOffered: (id: string, context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides) => boolean;
    /** Registers a feature: the built-ins by `ReportEditorModule`, then a host's own. A feature, option or panel id registered twice throws, and nothing of that feature is kept. */
    registerFeature: (feature: IReportEditorFeature) => void;
}

/** A feature of the report editor: what it adds, under one id. A host registers its own the same way. */
export interface IReportEditorFeature {
    /** Identifies the feature; registering the same id twice throws. */
    readonly id: string;
    /** The buttons it adds to the options bar, in the order the bar renders them. */
    readonly options?: ReadonlyArray<IReportEditorOption>;
    /** The panels it shows in the workbench's side panel, each opened by its id. */
    readonly panels?: ReadonlyArray<IReportEditorPanel>;
}

/** When an option is offered. Each list narrows it; a list left out does not. */
export interface IReportEditorOptionRules {
    /** Whether it is offered at all; a host turns on an option that is off by default. Default true. */
    readonly enabled?: boolean;
    /** The form types it is offered on, such as "crash" or "citation". */
    readonly formTypes?: ReadonlyArray<FormType>;
    /** The roles it is offered to. */
    readonly roles?: ReadonlyArray<ReportRole>;
    /** The statuses it is offered in, such as "draft". */
    readonly statuses?: ReadonlyArray<FormStatus>;
}

/** What an option's `canShow` is handed: the form as it stands, its controllers, its host, and how the user stands to it. */
export interface IReportEditorOptionContext {
    /** The report's controllers, for a `canShow` that reads one besides the form. */
    readonly controllers: IControllerManager;
    /** The host's data manager, when the report was rendered with one. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** The form as it stands. */
    readonly form: FormModel<any>;
    /** How the user stands to the report. */
    readonly role: ReportRole;
}

/** The host's changes to the report editor's own rules for its options, by option id. */
export type ReportEditorOptionRuleOverrides = Readonly<Record<string, IReportEditorOptionRules>>;

/** The groups the toolbar sorts its options into, in the order it shows them. */
export type ReportEditorOptionGroup = "entry" | "checks" | "report" | "display";

/** Describes an option offered in the report editor's options bar, in the order the bar renders them. */
export interface IReportEditorOption {
    /** Identifies the option; registering the same id twice throws. */
    readonly id: string;
    /** What the option is called, shown as its tooltip and by anything listing what a form offers. */
    readonly title: string;
    /** The toolbar group it sits in, kept apart from the others by a divider. */
    readonly group: ReportEditorOptionGroup;
    /** The component rendered for the option. Every one of them is loaded lazily, so the bar renders them under a suspense boundary. */
    readonly Component: ComponentType<IReportEditorOptionProps>;
    /** When it is offered, in the terms most options need: role, status, form type. Offered always when omitted. */
    readonly rules?: IReportEditorOptionRules;
    /** The controllers `canShow` reads besides the form, so the bar asks again when one changes. */
    readonly dependencies?: ReadonlyArray<IControllerToken<IController>>;

    /** Anything the rules cannot say -- whether the host has presets, whether there are comments yet -- asked after them. */
    readonly canShow?: (context: IReportEditorOptionContext) => boolean;
}

/** Describes a panel a feature shows in the workbench's side panel, where one is open at a time. */
export interface IReportEditorPanel {
    /** Identifies the panel, which opens it; registering the same id twice throws. */
    readonly id: string;
    /** What the spinner says while contents loaded lazily arrive. */
    readonly loadingMessage?: string;

    /** The panel's contents: its header, body and footer. */
    readonly Component: ComponentType<IReportEditorPanelProps>;
}

/** Defines the props handed to every part of a feature: its options and its panels. */
export interface IReportEditorFeatureProps {
    /** The catalog item the form was loaded from, which carries its identity. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** The data manager the form was rendered with, if any. */
    readonly dataManager?: IReportEditorDataManager<any>;

    /** Everything held about the report as it stands when called -- its data, audit history and comments -- as `writeBundle` would be handed it. */
    readonly getBundle: () => IReportBundle;
    /** Reports a failure to the user through the report editor's own notifications. */
    readonly onError: (message: string) => void;
    /** Tells the user something went as asked, through the report editor's own notifications. */
    readonly onSuccess: (message: string) => void;
    /** Opens a modal at the report editor's root -- never inside the toolbar or the side panel, which are stacking contexts. */
    readonly showModal: (options: IModalOptions) => void;
}

/** Defines the props handed to every option rendered in the report editor's options bar. */
export interface IReportEditorOptionProps extends IReportEditorFeatureProps {
    /** The name the option is offered under, which it shows as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as the toolbar lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
    /** Who is using the report, which a change to it is attributed to. Without one a transition cannot be made. */
    readonly user?: IActor;
}

/** Defines the props handed to every panel shown in the workbench's side panel. */
export interface IReportEditorPanelProps extends IReportEditorFeatureProps {
    /** Whether the identified panel is offered, for a link to it. */
    readonly isPanelOffered: (id: string) => boolean;
    /** Closes the panel. */
    readonly onClose: () => void;
    /** Opens the identified panel in this one's place, where it is offered. */
    readonly showPanel: (id: string) => void;
}

/** What an id registered with the report editor names. */
type RegistrationKind = "feature" | "option" | "panel";

@Singleton
export class FeatureService implements IFeatureService {
    private readonly features = new Map<string, IReportEditorFeature>();

    getOptionContext(controllers: IControllerManager, dataManager?: IReportEditorDataManager<any>): IReportEditorOptionContext {
        return { controllers, dataManager, form: controllers.getFormController().form, role: controllers.role };
    }

    getOptionDependencies(): ReadonlyArray<IControllerToken<IController>> {
        const tokens = new Map<string, IControllerToken<IController>>([[IFormController.key, IFormController]]);

        for (const option of this.options) {
            for (const token of option.dependencies ?? []) {
                tokens.set(token.key, token);
            }
        }

        return [...tokens.values()];
    }

    getOptions(context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides): Array<IReportEditorOption> {
        return this.options.filter(option => this.shows(option, context, overrides?.[option.id]));
    }

    getPanel(id: string): IReportEditorPanel | undefined {
        return this.panels.find(panel => panel.id === id);
    }

    isOptionShown(id: string, context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides): boolean {
        const option = this.options.find(candidate => candidate.id === id);
        return !!option && this.shows(option, context, overrides?.[id]);
    }

    isPanelOffered(id: string, context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides): boolean {
        const feature = [...this.features.values()].find(candidate => candidate.panels?.some(panel => panel.id === id));
        // only the panel's own feature decides it, through its option of the same id
        const option = feature?.options?.find(candidate => candidate.id === id);

        return !!feature && (!option || this.shows(option, context, overrides?.[id]));
    }

    registerFeature(feature: IReportEditorFeature): void {
        // checked before anything is kept, so a feature that repeats an id leaves nothing of itself behind
        this.assertUnused("feature", [feature.id], [...this.features.keys()]);
        this.assertUnused("option", feature.options?.map(option => option.id) ?? [], this.options.map(option => option.id));
        this.assertUnused("panel", feature.panels?.map(panel => panel.id) ?? [], this.panels.map(panel => panel.id));

        this.features.set(feature.id, feature);
    }

    /** Every feature's options, feature by feature in the order they were registered. */
    private get options(): Array<IReportEditorOption> {
        return [...this.features.values()].flatMap(feature => feature.options ?? []);
    }

    /** Every feature's panels, feature by feature in the order they were registered. */
    private get panels(): Array<IReportEditorPanel> {
        return [...this.features.values()].flatMap(feature => feature.panels ?? []);
    }

    /** Throws for an id already registered, or given twice by the one feature. */
    private assertUnused(kind: RegistrationKind, ids: ReadonlyArray<string>, registered: ReadonlyArray<string>): void {
        const repeated = ids.find((id, index) => registered.includes(id) || ids.indexOf(id) !== index);

        if (repeated !== undefined) {
            throw new Error(`The ${kind} id "${repeated}" has already been registered with the report editor.`);
        }
    }

    /** Applies an option's rules, the host's over its own one key at a time, then its canShow. */
    private shows(option: IReportEditorOption, context: IReportEditorOptionContext, override?: IReportEditorOptionRules): boolean {
        const rules = { ...option.rules, ...override };
        const allows = <T>(list: ReadonlyArray<T> | undefined, value: T): boolean => !list || list.includes(value);

        return rules.enabled !== false
            && allows(rules.formTypes, context.form.type)
            && allows(rules.roles, context.role)
            && allows(rules.statuses, context.form.status)
            && (!option.canShow || option.canShow(context));
    }
}
