import { IServiceCollection, IServiceRegistration, ServiceMap } from "@shrub/core";

/** A real service collection holding the services the test registers, as a module's `configureServices` would. */
export function createServices(register: (registration: IServiceRegistration) => void): IServiceCollection {
    const services = new ServiceMap();
    register(services);

    return services;
}
