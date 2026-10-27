import { IModuleConfigurator, IServiceCollection, ServiceMap } from "@shrub/core";

import { fake } from "./fake";

/** What a fake configurator hands a module. */
export interface IFakeConfiguratorOptions {
    /** Runs what the module's dependencies configure; does nothing unless given. */
    readonly next?: () => Promise<void>;
    /** The services the module resolves; an empty collection unless given. */
    readonly services?: IServiceCollection;
}

/** A configurator for a module's configure step, handing it services and `next`; a module asking it for anything else fails the test. */
export function fakeConfigurator({ next = async () => undefined, services = fake<ServiceMap>(ServiceMap) }: IFakeConfiguratorOptions = {}): IModuleConfigurator {
    const unread = (): never => { throw new Error("The module read something from its configurator it was not expected to."); };

    return { config: { get: unread }, next, options: { get: unread }, services, settings: {} };
}
