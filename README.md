# hmpps-community-payback-ui

[![repo standards badge](https://img.shields.io/endpoint?labelColor=231f20&color=005ea5&style=flat&label=MoJ%20Compliant&url=https%3A%2F%2Foperations-engineering-reports-prod.cloud-platform.service.justice.gov.uk%2Fapi%2Fv1%2Fcompliant_public_repositories%2Fendpoint%2Fhmpps-community-payback-ui&logo=data:image/png;base64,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)](https://operations-engineering-reports-prod.cloud-platform.service.justice.gov.uk/public-report/hmpps-community-payback-ui)
[![Docker Repository on ghcr](https://img.shields.io/badge/ghcr.io-repository-2496ED.svg?logo=docker)](https://ghcr.io/ministryofjustice/hmpps-community-payback-ui)

UI for Community Payback

## Running the application

### Requirements

- **Node.js**: 26
- **Npm**: ^11.10

### Using CP stack

In order to spin up a full local stack with the API (integrating with dependent services) use [CP stack](https://github.com/ministryofjustice/hmpps-community-payback-api/tree/main/tools/cp-stack).

NB. This project is the focus of our development tooling and is likely to receive future updates.

After following the setup the common commands are:

When running the API as a docker container and deploying everything (inc. this UI):

```bash
cp-stack start --local-ui

# or
script/server
```

When running the API locally and deploying everything (inc. this UI):

```bash
cp-stack start --local-ui --local-api

# or
script/server --local-api
```

The service should then be available at http://localhost:3000

The same credentials used to login to the dev instance of the Community Payback UI should be used.

To stop the deployment:

```
cp-stack stop
```

## Run tests

### Run all tests

You can run all lint checks and tests in the project in one go by running:

```
script/test
```

This script will also generate the latest types from the API schema (generated locally, to enable testing against a specific branch). You can rollback these changes if the test suite passes—as we have an automated workflow to handle this type generation when the Community Payback API main branch is updated.

#### Pre-requisites

The script will set up most of your dependencies for you, but you will need to do the following to get it running:

- Set up [CP Stack](https://github.com/ministryofjustice/hmpps-community-payback-api/tree/main/tools/cp-stack)
- Run `./script/generate-e2e-env.sh` to generate an `.e2e.env` configuration file (this will automatically be created if running `npm run test:e2e:local`)

#### Test options

You can customise the test script with any or all of the following options:

```bash
script/test
  --skip-update # => skip installation of dependencies
  --skip-build # => skip building the project
  --skip-server # => run checks against existing local running application
  --skip-generate-types # => run checks without generating any new types against the API project

  --skip-all # => or combine all of the above skip options
```

### Run linter

- `npm run lint` runs `eslint`.
- `npm run typecheck` runs the TypeScript compiler `tsc`.

### Run unit tests

`npm run test`

### Running integration tests

For local running, use:

`npm run test:integration:local`

Or to run with Cypress UI:

`npm run test:integration:local:ui`

## Running e2e tests

1. Run `./script/generate-e2e-env.sh` to generate an `.e2e.env` configuration file (this will automatically be created if running `npm run test:e2e:local`)

2. Install Playwright

```bash
npm run setup
npx playwright install
```

3. Start the server

```bash
script/server
```

4. Test with and without UI

```bash
npm run test:e2e:local:ui
# or
npm run test:e2e:local
```

### Seed data specs

By default seed-data specs will not run - as they are for use via a GitHub workflow ()

However, if you want to run them locally then you just need to add an environment variable to your e2e test setup.

1. Open `.e2e.env.template`
2. Add one of the following:
   - `SEED_DATA_PATH=relative_path_to_yml` if you want to run a spec other than the Incentives Scheme one
   - `SEED_INCENTIVES_SCHEME_TEST_CASES=true` if you want to run the Incentives Scheme spec (this one does not take a
     path to a seed data file). It writes the seeded test cases to `e2e-tests/test_results/incentives_scheme.csv`.
     - Also add `CHECK_INCENTIVES_SCHEME_TEST_CASES_WHEN_SEEDING=true` if you want it to then check the Incentives
       Scheme calculations that the UI displays for each test case against the expected result. This requires the UI to
       have `INCENTIVES_SCHEME_ENABLED=true`, which at the time of writing is not the case for any deployed environment,
       so you'll need to run it against your local UI (i.e. change the `baseURL` for the `incentives-scheme` project in
       `playwright.config.ts` to `http://localhost:3000`)
   - `CHECK_INCENTIVES_SCHEME_TEST_CASES_SEEDED_DATA_FILE=absolute_path_to_csv` if you want to check the calculations
     for Incentives Scheme test cases seeded by a previous run, using the `incentives_scheme.csv` that it output. This
     writes its results to `e2e-tests/test_results/incentives_scheme_check.csv`.
3. Run the tests

You can find a set of yaml files to use here in the [seed_data](seed_data) folder.
It is important that you add the variable in the template file NOT the actual `.e2e.env`, as this is regenerated on every test run.

### Deleting offenders from Delius

`e2e-tests/tests/seed-data/delete_offenders.spec.ts` deletes offenders (and their events) from Delius. It never runs as part of the e2e suite - only via its own Playwright project:

```bash
DELETE_OFFENDER_CRNS="X123456,X654321" npm run e2e:delete-offenders
# or, from a file with one CRN per line, or a CSV with a CRN column (e.g. offenders.csv from the project allocations seeder)
DELETE_OFFENDER_CRNS_FILE=e2e-tests/test_results/offenders.csv npm run e2e:delete-offenders
```

Each CRN runs as its own test, in parallel across 4 workers by default (override with `DELETE_OFFENDER_WORKERS=8`), so one failure doesn't stop the rest (subject to the global `maxFailures` setting; pass `--max-failures=0` to disable it).

## Outage banner

A banner can be shown under the header on every page to warn users about planned maintenance. It is controlled with environment variables:

| Variable | Value |
|---|---|
| `OUTAGE_BANNER_START` | Start of the outage as a local ISO datetime, e.g. `2027-01-09T18:00` |
| `OUTAGE_BANNER_END` | End of the outage as a local ISO datetime, e.g. `2027-01-09T21:00` |

Both must be set for the banner to show. It stays up until the variables are cleared.

Set these in `helm_deploy/values-<env>.yaml` and deploy, or in an emergency:

```bash
kubectl -n <namespace> set env deployment/hmpps-community-payback-ui OUTAGE_BANNER_START=2027-01-09T18:00 OUTAGE_BANNER_END=2027-01-09T21:00
```

This restarts the pods. Set `OUTAGE_BANNER_START= OUTAGE_BANNER_END=` to remove the banner.


## Managing dependencies

Pre and post install scripts are disabled by default with npm 12 and above to help mitigate supply-chain attacks using this vector.

Scripts are specifically allowed or forbidden within the `allowScripts` property in the project's [package.json](package.json). Running `npm i` or `npm ci` will alert you to a missing setting for a new package or a package update.

If a change to the `allowScripts` configuration is required you must determine whether it is really needed for the dependency to function as expected before allowing or disallowing.

If you're unsure about whether a script is required, refer to commonly used packages in the [HMPPS Typescript template](https://github.com/ministryofjustice/hmpps-template-typescript/) or ask in the #typescript channel on Slack.

## Change log

A changelog for the service is available [here](./CHANGELOG.md)
