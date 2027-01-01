# Mutation testing

Stryker changes a production source file in small ways (mutants) and runs the Vitest specs of its lib. A mutant that no
test notices shows a missing or weak test.

## Command

Run from the repository root. Pass one or more source files, with their paths from the repository root:

```sh
npm run mutation:files -- libs/<lib>/src/lib/<file>.ts
```

| Exit code | Meaning                                                              |
| --------- | -------------------------------------------------------------------- |
| `0`       | Every mutant of these files is detected or accepted.                 |
| `1`       | At least one mutant is open. The command prints each one at the end. |
| `2`       | Stryker failed. Read the error above it in the output.               |

A file that does not exist and a file outside the mutation scope (`tools/mutation-sources.js`) are skipped.

The HTML and JSON reports of the last run of a lib are in `reports/mutation/<lib>/`. To print a Markdown summary of one
run:

```sh
node tools/mutation-summary.js reports/mutation/<lib>/mutation.json
```

A run on a file that many specs import can take much longer than the specs of the lib alone, because Stryker reruns all
specs for every mutant in code that runs when the file is loaded (static mutants).

## Accepted mutants

`tools/mutation-accepted.json` lists the mutants that cannot be detected by a test. Each entry has these fields:

| Field      | Content                                                                |
| ---------- | ---------------------------------------------------------------------- |
| `file`     | Path of the source file from the repository root.                      |
| `mutator`  | Name of the Stryker mutator, as the command prints it.                 |
| `original` | The lines of the mutant before the change, as the command prints them. |
| `mutated`  | The same lines after the change, as the command prints them.           |
| `reason`   | Why no test can detect the mutant.                                     |

The command prints an open mutant as `<file>:<line> <mutator>: <original> -> <mutated>`.

Agents may add entries during the test work of onecx/internal-tasks#1445.

Angular: the options object of `input`, `model`, `output` and the view and content queries (for example
`{ transform: numberAttribute }`) cannot be mutated, because the Angular compiler has to read it. Stryker reports these
mutants as `Ignored` (`ignorers: ['angular']` in `stryker.config.mjs`). The command still prints them as open. Add an
entry for each of them, with this as the reason.

`// Stryker disable` comments are forbidden.
