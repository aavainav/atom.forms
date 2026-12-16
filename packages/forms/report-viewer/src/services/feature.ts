import { ComponentType } from "react";
import { IResolvedFormCatalogItem } from "@forms/catalog";
import { IActor, IController, IControllerManager, IControllerToken, IFormController, IModalOptions, FormModel, FormStatus, FormType, ReportRole, TooltipPlacement } from "@forms/core";
import { createService, Singleton } from "@shrub/core";

import { IReportViewerDataManager } from "./report-viewer";

export const IFeatureService = createService<IFeatureService>("forms-report-viewer-feature-service");

/** Holds what the report viewer offers, and decides where each is shown. */
export interface IFeatureService {
    /** The context options are decided in: the form as it stands, its host, and how the user stands to it. */
    getOptionContext: (controllers: IControllerManager, dataManager?: IReportViewerDataManager<any>) => IReportViewerOptionContext;
    /** The controllers whether an option shows is worked out from: the form, which the rules read, and what each option's `dependencies` names. */
    getOptionDependencies: () => ReadonlyArray<IControllerToken<IController>>;
    /** The form's options, in the order the bar renders them. */
    getOptions: (context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides) => Array<IReportViewerOption>;
    /** Whether the identified option is offered: its rules, the host's over them, then its `canShow`. False for an id never registered. */
    isOptionShown: (id: string, context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides) => boolean;
    /** Registers an option to render in the report viewer's options bar: the built-ins by `ReportViewerModule`, then a host's own. Registering the same id twice throws. */
    registerOption: (option: IReportViewerOption) => void;
}

/** When an option is offered. Each list narrows it; a list left out does not. */
export interface IReportViewerOptionRules {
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
export interface IReportViewerOptionContext {
    /** The report's controllers, for a `canShow` that reads one besides the form. */
    readonly controllers: IControllerManager;
    /** The host's data manager, when the report was rendered with one. */
    readonly dataManager?: IReportViewerDataManager<any>;
    /** The form as it stands. */
    readonly form: FormModel<any>;
    /** How the user stands to the report. */
    readonly role: ReportRole;
}

/** The host's changes to the report viewer's own rules for its options, by option id. */
export type ReportViewerOptionRuleOverrides = Readonly<Record<string, IReportViewerOptionRules>>;

/** The groups the toolbar sorts its options into, in the order it shows them. */
export type ReportViewerOptionGroup = "entry" | "checks" | "report" | "display";

/** Describes an option offered in the report viewer's options bar, in the order the bar renders them. */
export interface IReportViewerOption {
    /** Identifies the option; registering the same id twice throws. */
    readonly id: string;
    /** What the option is called, shown as its tooltip and by anything listing what a form offers. */
    readonly title: string;
    /** The toolbar group it sits in, kept apart from the others by a divider. */
    readonly group: ReportViewerOptionGroup;
    /** The component rendered for the option. Every one of them is loaded lazily, so the bar renders them under a suspense boundary. */
    readonly Component: ComponentType<IReportViewerOptionProps>;
    /** When it is offered, in the terms most options need: role, status, form type. Offered always when omitted. */
    readonly rules?: IReportViewerOptionRules;
    /** The controllers `canShow` reads besides the form, so the bar asks again when one changes. */
    readonly dependencies?: ReadonlyArray<IControllerToken<IController>>;

    /** Anything the rules cannot say -- whether the host has presets, whether there are comments yet -- asked after them. */
    readonly canShow?: (context: IReportViewerOptionContext) => boolean;
}

/** Defines the props handed to every panel mounted at the report viewer's root. */
export interface IReportViewerPanelProps {
    /** The catalog item the form was loaded from, which carries its identity. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** Reports a failure to the user through the report viewer's own notifications. */
    readonly onError: (message: string) => void;
}

/** Defines the props handed to every option rendered in the report viewer's options bar. */
export interface IReportViewerOptionProps extends IReportViewerPanelProps {
    /** The name the option is offered under, which it shows as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as the toolbar lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
    /** The data manager the form was rendered with, if any. Save writes through it. */
    readonly dataManager?: IReportViewerDataManager<any>;
    /** Who is using the report, which a change to it is attributed to. Without one a transition cannot be made. */
    readonly user?: IActor;

    /** Opens a modal at the report viewer's root -- never inside the toolbar, which is a stacking context. */
    readonly showModal: (options: IModalOptions) => void;
}

@Singleton
export class FeatureService implements IFeatureService {
    private readonly options = new Map<string, IReportViewerOption>();

    getOptionContext(controllers: IControllerManager, dataManager?: IReportViewerDataManager<any>): IReportViewerOptionContext {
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

    getOptions(context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides): Array<IReportViewerOption> {
        return Array.from(this.options.values()).filter(option => this.shows(option, context, overrides?.[option.id]));
    }

    isOptionShown(id: string, context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides): boolean {
        const option = this.options.get(id);
        return !!option && this.shows(option, context, overrides?.[id]);
    }

    registerOption(option: IReportViewerOption): void {
        if (this.options.has(option.id)) {
            throw new Error(`An option with the id of ${option.id} has already been registered with the report viewer.`);
        }

        this.options.set(option.id, option);
    }

    /** Applies an option's rules, the host's over its own one key at a time, then its canShow. */
    private shows(option: IReportViewerOption, context: IReportViewerOptionContext, override?: IReportViewerOptionRules): boolean {
        const rules = { ...option.rules, ...override };
        const allows = <T>(list: ReadonlyArray<T> | undefined, value: T): boolean => !list || list.includes(value);

        return rules.enabled !== false
            && allows(rules.formTypes, context.form.type)
            && allows(rules.roles, context.role)
            && allows(rules.statuses, context.form.status)
            && (!option.canShow || option.canShow(context));
    }
}
