import { ComponentType } from "react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { IActor, IController, IControllerManager, IControllerToken, IFormController, IModalOptions, FormModel, FormStatus, FormType, ReportRole, TooltipPlacement } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

import { IReportEditorDataManager } from "./report-editor";

export const IFeatureService = createService<IFeatureService>("forms-report-editor-feature-service");

/** Holds what the report editor offers, and decides where each is shown. */
export interface IFeatureService {
    /** The context options are decided in: the form as it stands, its host, and how the user stands to it. */
    getOptionContext: (controllers: IControllerManager, dataManager?: IReportEditorDataManager<any>) => IReportEditorOptionContext;
    /** The controllers whether an option shows is worked out from: the form, which the rules read, and what each option's `dependencies` names. */
    getOptionDependencies: () => ReadonlyArray<IControllerToken<IController>>;
    /** The form's options, in the order the bar renders them. */
    getOptions: (context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides) => Array<IReportEditorOption>;
    /** Whether the identified option is offered: its rules, the host's over them, then its `canShow`. False for an id never registered. */
    isOptionShown: (id: string, context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides) => boolean;
    /** Registers an option to render in the report editor's options bar: the built-ins by `ReportEditorModule`, then a host's own. Registering the same id twice throws. */
    registerOption: (option: IReportEditorOption) => void;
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

/** Defines the props handed to every panel mounted at the report editor's root. */
export interface IReportEditorPanelProps {
    /** The catalog item the form was loaded from, which carries its identity. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** Reports a failure to the user through the report editor's own notifications. */
    readonly onError: (message: string) => void;
}

/** Defines the props handed to every option rendered in the report editor's options bar. */
export interface IReportEditorOptionProps extends IReportEditorPanelProps {
    /** The name the option is offered under, which it shows as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as the toolbar lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
    /** The data manager the form was rendered with, if any. Save writes through it. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** Who is using the report, which a change to it is attributed to. Without one a transition cannot be made. */
    readonly user?: IActor;

    /** Opens a modal at the report editor's root -- never inside the toolbar, which is a stacking context. */
    readonly showModal: (options: IModalOptions) => void;
}

@Singleton
export class FeatureService implements IFeatureService {
    private readonly options = new Map<string, IReportEditorOption>();

    getOptionContext(controllers: IControllerManager, dataManager?: IReportEditorDataManager<any>): IReportEditorOptionContext {
        return { controllers, dataManager, form: controllers.getFormController().form, role: controllers.role };
    }

    getOptionDependencies(): ReadonlyArray<IControllerToken<IController>> {
        const tokens = new Map<string, IControllerToken<IController>>([[IFormController.key, IFormController]]);

        for (const option of this.options.values()) {
            for (const token of option.dependencies ?? []) {
                tokens.set(token.key, token);
            }
        }

        return [...tokens.values()];
    }

    getOptions(context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides): Array<IReportEditorOption> {
        return Array.from(this.options.values()).filter(option => this.shows(option, context, overrides?.[option.id]));
    }

    isOptionShown(id: string, context: IReportEditorOptionContext, overrides?: ReportEditorOptionRuleOverrides): boolean {
        const option = this.options.get(id);
        return !!option && this.shows(option, context, overrides?.[id]);
    }

    registerOption(option: IReportEditorOption): void {
        if (this.options.has(option.id)) {
            throw new Error(`An option with the id of ${option.id} has already been registered with the report editor.`);
        }

        this.options.set(option.id, option);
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
