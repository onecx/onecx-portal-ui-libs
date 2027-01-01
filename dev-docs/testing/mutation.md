# Mutation testing

Stryker changes a production source file in small ways (mutants) and runs the Vitest specs of its lib. A mutant that no
test notices shows a missing or weak test.

## Command

Use Node.js 24, the version CI uses. Run from the repository root. Pass one or more source files, with their paths
from the repository root:

```sh
npm run mutation:files -- libs/<lib>/src/lib/<file>.ts
```

| Exit code | Meaning                                                                              |
| --------- | ------------------------------------------------------------------------------------ |
| `0`       | No open mutant in the checked files.                                                 |
| `1`       | At least one mutant is open. The command prints each one at the end.                 |
| `2`       | The check is incomplete: no argument, an unknown path, or an error. Read the output. |

The command prints `checked files: <checked> of <passed>` at the end.

A `skipped` line proves nothing about that file: it was not checked. The command skips a deleted file (deleted compared
with `origin/main` or the index) and a file outside the mutation scope (`tools/mutation-sources.js`).

If no spec imports any of the files, Stryker fails first. The command then runs it again with all specs of the lib, and
each mutant without a test is open. A file without mutants passes.

The HTML and JSON reports of the last run of a lib are in `reports/mutation/<lib>/`. To print a Markdown summary of one
run:

```sh
node tools/mutation-summary.js reports/mutation/<lib>/mutation.json
```

A run on a file that many specs import can take much longer than the specs of the lib alone, because Stryker reruns all
specs for every mutant in code that runs when the file is loaded (static mutants).

## Log calls

Tests do not assert log messages, at any log level. So the command, the pull request check and the summary leave out
each mutant that can only change what a logger logs. They do not judge it and only count it:
`mutants in log calls left out: <count>`. Such a mutant needs no test and no entry in `tools/mutation-accepted.json`.

`tools/mutation-logs.js` decides this from the syntax tree of the source file. A comment, a string and the status that
Stryker reports decide nothing. A mutant is left out if one of these is true:

1. The whole mutant is inside one argument of a log call, and that argument has no effect.
2. The mutant is inside the condition of a log-only `if`.
3. The mutant replaces a whole log-only block (`{ ... }`).
4. The mutant replaces a whole arrow function whose body is a silent log call or a log-only block. The arrow function is
   not `async`, and its parameters are plain names without a default value.

The words of these rules mean:

- A log call is `<logger>.debug(...)`, `.info(...)`, `.warn(...)` or `.error(...)`, also with `?.`. A silent log call is
  a log call whose arguments all have no effect.
- A log-only statement is a silent log call, a log-only `if` or a log-only block. A log-only block has at least one
  statement, and each of them is a log-only statement. A log-only `if` has a condition without effect, and each of its
  branches is a log-only statement.
- `<logger>` is one of these:
  - `createLogger(...)`, with arguments without effect.
  - A name `x` or `this.x` that is a logger in the whole file: each declaration of `x` as a variable, parameter or
    property and each assignment to it has the value `createLogger(...)`, the type `ReturnType<typeof createLogger>` or
    `ComponentLogger` without a value, or the value of another such name. A name that the file also uses for a method,
    accessor, function, class, enum, namespace or import, or in a destructuring pattern, is no logger.
  - `x.y`, if each declaration of `x` has a type that the file declares with a property `y` of the type
    `ReturnType<typeof createLogger>` or `ComponentLogger`.
  - `x.current`, if the file declares `x` once, as `useRef(<logger name>)`, and never assigns `x.current`.
- The file must import `createLogger` or `ComponentLogger`, and must not declare `createLogger` itself.
- Code has an effect if it contains a function call, `new`, a tagged template, an assignment, `++`, `--`, `delete`,
  `await`, `yield`, or a function or class expression. Reading a property (a getter) and turning a value into a string
  (`toString`, in a template string or with `+`) are assumed to have no effect.

A mutant that may make the code throw is judged, even if rule 1 or 2 matches it:

- The mutant contains an optional chain `?.`.
- The mutant changes a test that protects a read: the condition of an `if` or a ternary, or the left side of `&&`, `||`
  or `??`, where the code behind it reads a property or an element with a name that the test reads too, as in
  `if (user) logger.info(user.name)` or `a && a.b`. Reads of members of `this` itself do not count.
- The mutant changes a ternary, `&&`, `||` or `??` whose value is read from, as in `(error || {}).message`.

A mutant that removes a whole block or arrow function (rules 3 and 4) is left out also with these: code that only logs
cannot throw when it is gone.

The rules assume that a plain property read does not throw. They do not follow a value into another name, for example
`const name = user`.

Every other mutant is judged like any other. Examples:

- Any mutant in a `console` call. Log through a logger, not through `console`.
- In `catchError((e) => { logger.error(e); return of(x) })`, only the log call is left out. The `return` is judged.
- A mutant in the condition of an `if` that also returns, throws, assigns or calls something else.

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

Equal mutants, for example on a copied line, need one entry each. With fewer entries all of them stay open.

Agents may add entries during the test work of onecx/internal-tasks#1445.

Angular: the options object of `input`, `model`, `output` and the view and content queries (for example
`{ transform: numberAttribute }`) cannot be mutated, because the Angular compiler has to read it. Stryker reports such
a mutant as `Ignored` (`ignorers: ['angular']` in `stryker.config.mjs`), and the command prints it as open. Add an entry
for it. Copy the matching text into `reason`:

- `input`, `model`, `output`: `Angular signal based input, model and output functions configuration object cannot be mutated as that causes issues with the Angular compiler.`
- queries: `Angular signal query options object cannot be mutated as that causes issues with the Angular compiler.`

Do not add an entry if the options object contains an inline function, for example
`{ transform: (value: string) => value.trim() }`. The entry would hide that no test of the function is checked.

`// Stryker disable` comments are forbidden.

## Pull request check

The job `mutation-check` fails on a mutant that no test notices on a changed line, and on one that the tests noticed
before the change. Run it locally with Node.js 24:

```sh
node tools/mutation-gate.js origin/main
```

The check compares `HEAD` with its merge base with `origin/main`, so commit first. A local run can create a temporary
git worktree of the merge base in the temporary directory of the system, and runs `npm ci --ignore-scripts` there if
`package-lock.json` differs.

In CI the job uploads the reports as the artifact `mutation-report` if there was a file to mutate. The job stops after
120 minutes. Only `main` gets the workflow: a pull request into another base branch has no `mutation-check` as long as
that branch does not contain the workflow and the tools.

An `Ignored` mutant fails the check on any line of a mutated file, unless `tools/mutation-accepted.json` has an entry
for it. The exception is a static mutant that the run left out on an unchanged line: it is only counted.

The result can name changed files as "not checked" (a test file without a source of that name) or as "cannot judge" (a
file that is not mutated). The check says nothing about these files: a pass proves nothing about them.

## Nightly run

The workflow Mutation Testing (nightly) mutates all sources of all libs every night and only reports the result. It
leaves static mutants out: they are tested only where a pull request changes their line.

`tools/mutation-shards.js` splits the sources of each lib into shards of about 25 kB, balanced by file size. Each file
is in exactly one shard, and each shard is one job with its own summary and its own artifact
`mutation-report-<lib>-<shard>`. There is no report for a whole lib. A job without a report writes a "No report" line
into its summary. To print the files of one shard:

```sh
node tools/mutation-shards.js <lib> <shard>
```

The shard size comes from `angular-accelerator`, the slowest lib: 63 bytes per mutant and 9 to 14 seconds per mutant.
With 50 bytes and 14 seconds a shard takes about 2 hours, and Stryker is stopped after 330 minutes. If that happens,
lower `SHARD_BYTES` in the tool.

If Stryker fails for a shard, for example because no spec imports any of its files, the job runs it again with all
specs of the lib, as `npm run mutation:files` does.
