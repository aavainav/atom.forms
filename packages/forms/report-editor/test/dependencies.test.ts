// @vitest-environment node
/// <reference types="node" />
import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** One workspace package naming another, in any of its dependency lists. */
interface IDependency {
    /** The package naming it. */
    readonly from: string;
    /** The package it names. */
    readonly to: string;
}

/** The parts of a package.json these rules read. */
interface IPackageJson {
    /** What it needs to run. */
    readonly dependencies?: Readonly<Record<string, string>>;
    /** What it needs to build and test. */
    readonly devDependencies?: Readonly<Record<string, string>>;
    /** Its name. */
    readonly name: string;
    /** What whoever installs it must install beside it. */
    readonly peerDependencies?: Readonly<Record<string, string>>;
}

/** The root package.json, for where the workspace packages are. */
interface IRootPackageJson {
    /** The globs that find the workspace packages' folders. */
    readonly workspaces: ReadonlyArray<string>;
}

/** The features a package other than a product may use, for the data they hold; one is added here on purpose. */
const featuresOthersMayUse: ReadonlyArray<string> = ["@forms/feature-audit", "@forms/feature-review", "@forms/feature-violations"];

/** What a host renders. */
const products: ReadonlyArray<string> = ["@forms/report-editor"];

/** The frame the products draw in. */
const workbench = "@forms/workbench";

const root = fileURLToPath(new URL("../../../../", import.meta.url));

/** A host, such as the sandbox, may use anything. */
const isHost = (name: string): boolean => name.startsWith("@examples/");

const isProduct = (name: string): boolean => products.includes(name);

/** Reads a JSON file under the repo's root. */
function readJson<T>(path: string): T {
    return JSON.parse(readFileSync(join(root, path), "utf8"));
}

/** Every dependency of one workspace package on another, finding the packages as yarn does. */
function readDependencies(): ReadonlyArray<IDependency> {
    const { workspaces } = readJson<IRootPackageJson>("package.json");
    const files = globSync(workspaces.map(workspace => `${workspace}/package.json`), { cwd: root, exclude: path => basename(path) === "node_modules" });
    const packages = files.map(file => readJson<IPackageJson>(file));
    const names = new Set<string>(packages.map(json => json.name));

    return packages.flatMap(json => Object.keys({ ...json.dependencies, ...json.devDependencies, ...json.peerDependencies })
        .filter(name => names.has(name))
        .map(name => ({ from: json.name, to: name })));
}

/** Each circle the dependencies go round, as the packages along it. */
function findCycles(dependencies: ReadonlyArray<IDependency>): ReadonlyArray<string> {
    const cycles: string[] = [];
    const finished = new Set<string>();
    const path: string[] = [];

    const visit = (name: string): void => {
        if (path.includes(name)) {
            cycles.push([...path.slice(path.indexOf(name)), name].join(" -> "));
        } else if (!finished.has(name)) {
            path.push(name);
            dependencies.filter(dependency => dependency.from === name).forEach(dependency => visit(dependency.to));
            path.pop();
            finished.add(name);
        }
    };

    new Set<string>(dependencies.map(dependency => dependency.from)).forEach(visit);

    return cycles;
}

/** How a failure lists a dependency. */
function describeDependency(dependency: IDependency): string {
    return `${dependency.from} -> ${dependency.to}`;
}

describe("the dependencies between workspace packages", () => {
    const dependencies = readDependencies();

    /** The build doesn't catch one: each package builds alone, against the others' last build. */
    it("never go round in a circle", () => {
        expect(findCycles(dependencies)).toEqual([]);
    });

    it("reach a product only from a host", () => {
        expect(dependencies.filter(({ from, to }) => isProduct(to) && !isHost(from)).map(describeDependency)).toEqual([]);
    });

    it("reach the workbench only from a product or a host", () => {
        expect(dependencies.filter(({ from, to }) => to === workbench && !isProduct(from) && !isHost(from)).map(describeDependency)).toEqual([]);
    });

    it("reach a feature from outside a product only when others may use it", () => {
        expect(dependencies
            .filter(({ from, to }) => to.startsWith("@forms/feature-") && !featuresOthersMayUse.includes(to) && !isProduct(from) && !isHost(from))
            .map(describeDependency)).toEqual([]);
    });
});
