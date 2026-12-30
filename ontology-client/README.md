# @major-tech/ontology-client

Read a Major ontology from a deployed Major app or sandbox preview, run its stored queries, and run its actions from a preview.

```ts
import { plantOntologyClient } from "./clients";

const { definition, rowCounts } = await plantOntologyClient.describe();
const { rows } = await plantOntologyClient.sqlQuery({
  statement: "SELECT job_id, due_date FROM job WHERE part_id = $1 ORDER BY due_date LIMIT 50",
  params: [partId],
});
```

- `describe()` returns the published `ontology.jsonc` (objects, properties, links and their descriptions) and each
  object's row count. Each object is a table and each property a column, plus `_synced_at` and `_updated_at`. An
  object's optional `label` is its display name ("BOM Components"); SQL uses the object's own name (`bom_components`).
- `sqlQuery({ statement, params? })` runs one read-only SQL statement on the ontology's database. Put a LIMIT in
  the SQL: a result too large is refused, and so is a statement that writes.
- `runQuery({ queryName, params })` runs one of the ontology's published stored queries (the definition's
  `queries`: named, read-only SQL) with its params by name, and answers like `sqlQuery`. It needs a client bound
  to its ontology, such as a generated one.
- `runAction({ actionName, params })` runs one of the ontology's published actions (the definition's `actions`) as
  the person using the app (from a preview, in the environment they have chosen) and returns the action route's
  `status` and `body`. It needs a client bound to its ontology, such as a generated one. A deployed app runs
  actions when its deployer can act on the ontology.
- Generate a client per ontology: `npx @major-tech/ontology-client add <ontology_id> <name> --framework nextjs`.
  Deploy grants the app permission to read the ontologies its generated clients name. The app reads as its
  deployer: the deployer must be able to view the ontology.
- For a Vite app with a Hono backend, run the generator in the backend package with `--framework hono`. The backend must install Hono’s `contextStorage()` middleware to forward the viewer JWT.
