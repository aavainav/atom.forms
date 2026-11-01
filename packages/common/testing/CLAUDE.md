# `@common/testing`

Shared support for the packages' tests. Dev-only: a package lists it under `devDependencies`, and nothing in any
`src/` imports it.

| Export | What it does |
| --- | --- |
| `fake(Type, members?)` | A fake built on `Type`'s own prototype, with only `members` set: it has every real method, so a class gaining members never breaks it, and needs no cast. `Partial<Type>` checks each member. Build fake forms, rules and rule contexts with it. |
| `fakeMediaQueryList(query, matches)` | A `MediaQueryList` answering `matches`, which never changes. jsdom has no `matchMedia`, so the setup file installs one answering every query unmatched, as on a desktop; a test playing a phone stubs one that matches: `vi.stubGlobal("matchMedia", (query: string) => fakeMediaQueryList(query, true))`. |
| `fakeConfigurator({ next?, services? })` | A shrub module configurator for a module's `configure` step, typed in full with no cast: it hands the module the services given (an empty collection otherwise) and `next` (a no-op otherwise), and throws if the module reads its `config` or `options`. |
| `createServices(registration => ...)` | A real shrub `ServiceMap` holding what the test registers, as a module's `configureServices` would: `registration.registerInstance(IFooService, new FooService())`. `registerInstance` checks the instance against the key's interface, so register the real service and `vi.spyOn` the calls a test watches or can't run, never a plain object. Asking for a service not registered throws. |
| `mount(element)` | Draws a React element into a container attached to the document and answers `{ container, render, unmount }`. Taken down after the test. |
| `renderHook(hook, wrap?)` | Calls a hook inside a component, answering `{ result, renders, rerender, unmount }`; `wrap` puts the component inside what the hook needs, such as a provider. Taken down after the test. |
| `settle()` | Lets pending work finish inside `act`: three rounds of promises, which covers effects and option loads. |
| `waitFor(check, message?, timeout?)` | Settles until `check()` passes, failing with `message` after `timeout` ms (1000 by default), then settles once more so what the change set off lands inside `act`. For what arrives at no fixed moment, such as a lazy panel; never a fixed sleep. |
| `unmountAll()` | Takes down everything mounted and clears the document. The setup file calls it after every test; call it yourself only to take things down mid-test. |

**The setup file** (`src/setup.ts`) is in every forms package's vitest config (`vitest.config.base.mts`) and
`@common/react`'s: it sets `IS_REACT_ACT_ENVIRONMENT` and runs `unmountAll` after each test. So a test file never sets
the flag, keeps a `mounted` list or writes an `afterEach` to unmount. Under jsdom it also gives `window` the unmatched
`matchMedia` above. **It imports nothing from React** (the list of
mounted things lives in `src/mounted.ts`), so a test's own `vi.hoisted` globals -- `AnimationEvent`, say -- are in
place before `react-dom` first loads.

Tests run on this package's source through the vitest alias; `yarn build` builds it so `yarn test-types` can resolve
it through the workspace link.
