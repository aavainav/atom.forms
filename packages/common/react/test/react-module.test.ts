import { act, createElement } from "react";
import { Root } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { fakeConfigurator } from "@common/testing";
import { IModuleInitializer, ServiceMap } from "@shrub/core";

import { IReactConfiguration, IReactConfiguration as ReactConfiguration, IReactRootService, IReactRootService as ReactRootService, ReactModule } from "../src/index";

/** Initializes the module, watching what it asks the initializer for, and gives back the configuration it registers. */
function initialize(module: ReactModule) {
    let configuration: unknown;
    const config = vi.fn((_type: unknown) => undefined);
    const initializer: IModuleInitializer = {
        config: type => {
            config(type);
            return { register: make => { configuration = make(fakeConfigurator()); } };
        },
        settings: { bindToOptions: () => undefined }
    };

    module.initialize(initializer);

    // the initializer is one for every configuration, so what it was handed comes back untyped
    return { config, configuration: configuration as ReactConfiguration };
}

/** Registers the module's services with a real service map, watching what it registers, and gives back the root service. */
function registerServices(module: ReactModule) {
    const services = new ServiceMap();
    const registerInstance = vi.spyOn(services, "registerInstance");

    module.configureServices(services);

    return { registerInstance, rootService: services.get<ReactRootService>(IReactRootService) };
}

function addRootElement(): HTMLElement {
    const element = document.createElement("div");
    element.id = "root";
    document.body.append(element);

    return element;
}

/** Runs the module's configure step, with what its dependencies configure done through `next`. */
async function configure(module: ReactModule, next: () => Promise<void> = async () => undefined): Promise<void> {
    await act(async () => { await module.configure(fakeConfigurator({ next })); });
}

describe("ReactModule", () => {
    it("is named for what it does", () => {
        expect(new ReactModule().name).toBe("react");
    });

    describe("initializing", () => {
        it("registers its configuration under the configuration's own token", () => {
            const { config } = initialize(new ReactModule());

            expect(config).toHaveBeenCalledWith(IReactConfiguration);
        });

        it("makes a configuration that takes the app to render", () => {
            expect(initialize(new ReactModule()).configuration.render).toBeTypeOf("function");
        });

        it("refuses a second app, since there is only one root to render into", () => {
            const { configuration } = initialize(new ReactModule());

            configuration.render(createElement("p", undefined, "First"));

            expect(() => configuration.render(createElement("p", undefined, "Second"))).toThrow("A root app has already been rendered.");
        });
    });

    describe("registering its services", () => {
        it("registers the root service, under its own token", () => {
            const { registerInstance } = registerServices(new ReactModule());

            expect(registerInstance).toHaveBeenCalledTimes(1);
            expect(registerInstance.mock.calls[0][0]).toBe(IReactRootService);
        });

        it("has no root to give until the module has been configured", () => {
            expect(registerServices(new ReactModule()).rootService.root).toBeUndefined();
        });
    });

    describe("configuring", () => {
        it("refuses when the page has nowhere to render the app", async () => {
            await expect(new ReactModule().configure(fakeConfigurator()))
                .rejects.toThrow("An element with the id of 'root' must be defined in order for the react app to render.");
        });

        it("renders the app it was given into the root element", async () => {
            const root = addRootElement();
            const module = new ReactModule();
            const { configuration } = initialize(module);
            configuration.render(createElement("p", { id: "app" }, "Hello"));

            await configure(module);

            expect(root.querySelector("#app")!.textContent).toBe("Hello");
        });

        it("renders nothing when it was given no app", async () => {
            const root = addRootElement();

            await configure(new ReactModule());

            expect(root.innerHTML).toBe("");
        });

        it("lets what it depends on configure the root before anything is rendered", async () => {
            const root = addRootElement();
            const module = new ReactModule();
            const { configuration } = initialize(module);
            configuration.render(createElement("p", { id: "app" }, "Hello"));
            let configured: Root | undefined;
            let renderedWhenConfigured: boolean | undefined;

            await configure(module, async () => {
                configuration.configure(given => { configured = given; });
                renderedWhenConfigured = root.querySelector("#app") !== null;
            });

            expect(configured).toBeDefined();
            expect(renderedWhenConfigured).toBe(false);
            expect(root.querySelector("#app")).not.toBeNull();
        });

        it("gives the root it made to the root service", async () => {
            addRootElement();
            const module = new ReactModule();
            const { rootService } = registerServices(module);
            const { configuration } = initialize(module);
            let configured: Root | undefined;

            await configure(module, async () => { configuration.configure(given => { configured = given; }); });

            expect(rootService.root).toBe(configured);
        });
    });
});
