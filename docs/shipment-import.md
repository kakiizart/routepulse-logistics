# Shipment CSV import

Dispatchers upload a CSV delivery manifest on **/shipments/import** (web) or via
`POST /api/v1/shipments/import` (API). The backend validates every row, reports a
structured summary, and can optionally persist clean rows to Postgres.

## CSV format

Header row + one row per delivery stop. Canonical headers:

```csv
Customer Name,Address,City,State,ZIP,Delivery Time Window,Package Weight,Priority,Special Instructions
Bayfront Medical Supply,235 W Bayfront Pkwy,Erie,PA,16507,08:30 - 10:30,86,high,Use rear loading dock
```

Header matching is flexible — case, spacing, and punctuation are ignored, and
common aliases are accepted:

| Canonical column       | Accepted aliases                                          | Required |
| ---------------------- | --------------------------------------------------------- | -------- |
| `customer_name`        | Customer Name, Customer, Name                              | yes      |
| `address`              | Address, Address Line 1, Street Address, Street            | yes      |
| `city`                 | City                                                       | yes      |
| `state`                | State                                                      | yes      |
| `zip`                  | ZIP, Zip Code, Postal Code                                 | yes      |
| `delivery_window`      | Delivery Time Window, Delivery Window, Time Window, Window | yes      |
| `package_weight`       | Package Weight, Weight, Weight (lb), Weight Lb             | yes      |
| `priority`             | Priority                                                   | yes      |
| `special_instructions` | Special Instructions, Instructions, Notes, Delivery Notes  | no       |

A file missing any required column is rejected as a whole (HTTP 400). UTF-8 with
or without BOM; blank lines are skipped; max upload 5 MB.

## Validation rules

Row-level problems never abort the import — each row gets `errors` (must fix)
and `warnings` (verify before routing):

**Errors** (row cannot be imported):
- Customer Name, Address, City, State, ZIP, Delivery Time Window, Package Weight, Priority are required
- ZIP must be a valid US ZIP (`16507` or `16507-1234`)
- Delivery Time Window must parse (`08:30 - 10:30`, `9:00 AM - 11:00 AM`, `9 to 11`) and end after it starts
- Package Weight must be a positive number (an optional `lb` suffix is stripped)
- Priority must be one of `low`, `normal`, `high`, `urgent` (case-insensitive)

**Warnings** (row needs review):
- ZIP outside the Erie area (not `16xxx`) or state other than PA — outside the service area
- Package Weight over **1,500 lb** — exceeds the smallest vehicle in the fleet (Truck 27)
- Suspicious address: no street number, or suspiciously short

## Row status and summary

| Status      | Meaning                                                      |
| ----------- | ------------------------------------------------------------ |
| `valid`     | No errors, no warnings — importable                          |
| `review`    | Has errors or warnings — fix and re-upload                   |
| `duplicate` | Same customer + address (case-insensitive) appeared earlier in the file |

Summary math: `totalRows = validRows + reviewRows`, and `duplicateRows` and
`highPriorityRows` (priority `high`/`urgent`) are informational counts —
duplicates are included in `reviewRows`.

## Duplicate detection

Within a single upload, rows are keyed on `(customer name, address)` lowercased.
The first occurrence wins; later occurrences are marked `duplicate` with a
pointer to the original row number. Cross-upload duplicates are handled at
persistence time instead (see below).

## Persistence (`?persist=true`)

By default the endpoint only validates. With `persist=true`, rows with status
`valid` are saved:

- **Customers** are matched on `(lower(name), lower(address_line1))` and created
  if missing. Imported customers get a placeholder contact phone and a
  deterministic demo geocode near the Erie distribution center (a real geocoding
  pass is a later phase).
- **Shipments** are created `pending` with a generated `RPL-<year>-NNNN`
  tracking number continuing the existing sequence. Time windows land on the
  import date in `America/New_York`. CSV priorities map to the domain enum:
  `low`/`normal` → `standard`, `high` → `priority`, `urgent` → `critical`.
- **Idempotency**: a shipment is skipped when the customer already has one with
  the same window start and weight that day, so re-uploading the same manifest
  reports `skippedExisting` instead of creating duplicates.

If the database is down, the response carries
`persistence.message = "Database unavailable — validation only…"`.

## Testing with the sample files

Sample manifests live in `docs/sample-data/`:

| File | Purpose |
| --- | --- |
| `routepulse-valid-shipments.csv` | 10 clean rows using the seeded Erie customers — all `valid` |
| `routepulse-invalid-shipments.csv` | One example of every error/warning + a duplicate pair |
| `routepulse-124-stop-demo.csv` | The locked demo day: 124 rows → 119 valid, 5 review (2 duplicates), 3 high priority |

```bash
# Validate only
curl -F "file=@docs/sample-data/routepulse-124-stop-demo.csv" \
  http://localhost:8000/api/v1/shipments/import

# Validate + save clean rows
curl -F "file=@docs/sample-data/routepulse-valid-shipments.csv" \
  "http://localhost:8000/api/v1/shipments/import?persist=true"
```

Or in the browser: run the API and web app (see `apps/web/README.md`), open
<http://localhost:3000/shipments/import>, and drag any sample file onto the
dropzone. The validation summary, stops preview, and exceptions panel update
from the API response; the page falls back to bundled demo data when the API is
offline.
