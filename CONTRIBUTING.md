# Contributing to Coltivio

Thank you for your interest in contributing! Coltivio is a nonprofit open-source farm management platform.

## Getting started

1. Fork the repository
2. Follow the setup instructions in [README.md](README.md)
3. Create a feature branch from `main`

## Development workflow

```bash
yarn install             # install dependencies
yarn ios                 # run on iOS simulator
yarn android             # run on Android emulator
yarn typecheck           # typecheck (tsc --noEmit)
yarn lint                # lint
```

## Submitting changes

1. Make sure `yarn typecheck` passes with no errors
2. Make sure `yarn lint` passes
3. Open a pull request against `main` -- don't worry about commit history, we squash merge

## Code style

- TypeScript strict mode, no `any` types
- Use `styled-components` for styling
- Feature-based folder structure under `features/`
- Use React Navigation for routing (not expo-router)

## Reporting issues

Open an issue on GitHub. For security vulnerabilities, please email the maintainers directly instead of opening a public issue.

## License

Coltivio is published under the GNU Affero General Public License, version 3,
with an additional app-store distribution permission and a trademark term. See
[LICENSE](LICENSE) for the full terms and [LICENSE-AGPL](LICENSE-AGPL) for the
AGPL text.

Contributions are accepted under the Coltivio Contributor License Agreement,
see [CLA.md](CLA.md). In short: you keep the copyright in your contribution, and
you grant Verein AgriColtivio a perpetual, sublicensable license to distribute
it, including under a future license adopted by the association's general
assembly under Art. 15 of its statutes.

The CLA has to be accepted once, on your first pull request. Contributions are
voluntary and create no claim to remuneration.
