# Office deliverables and cross-file reconciliation

First settle what the reader will do with the result. Use a workbook when they need to filter, update and recalculate; a document when they need approval or a lasting argument; a presentation when a decision is explained live. When editing existing material, keep its template, terminology and the editing scope the user set.

On DSH 0.3 RC, look for the unified `office` skill (/office). Check the actual `document_*` tool declarations for conversion, rendering and PDF support before calling them. Use only the formats and backends the session offers. Without a provider, use installed format libraries and state which checks you could run.

Taking "turn the sales sheet into a monthly report" as the example:
- Confirm the period, the currency, whether amounts include tax, and the refund and deduplication rules. Keep the raw data and reconcile the totals independently, for example the category sums must equal the grand total.
- In the workbook, keep inputs, calculations and the reader's view apart, and link changing numbers with formulas. When editing an existing file, keep unrelated sheets, formulas and formatting. After recalculating, check representative cells, the totals and formula errors.
- The document or slides read their numbers from the same reconciled summary. Every key table or chart states its unit and period and says which records an anomaly comes from. Render the delivered version and check page breaks, clipping, fonts, tables and legends.
- Deliver editable files; when the user asks for a shareable version, also export a PDF and check the page count and key numbers. State the input version used, the reconciliation result and the definitions still to be confirmed.

### Two editable deliverables from transaction rows

The attached [monthly report generator](examples/office_report.py) uses Python, xlsxwriter and python-docx. The input is a UTF-8 CSV with the columns `id,team,amount`; amounts are in one currency with two decimals, and refunds are negative. Run `python office_report.py sales.csv out`; the output directory should be a new path. The example sums with decimals, reports duplicate transaction IDs with their line numbers, and treats wildcard characters in team names as ordinary characters.

The output report.xlsx has the raw sheet with a frozen header and filters, formulas that reference the raw rows per team, and their initial computed values; report.docx has the total and the team table on the same basis. Read both files back and compare the teams, the row count and the total. Changing an existing amount recalculates directly in Excel; for new transactions or teams, run the generator again. When slides are needed, use this reconciled data directly as the chart input, then use the slide and rendering instructions from /office.

Reuses the operation skills of the DSH Office provider; for workbook delivery see also [Anthropic's xlsx skill](https://github.com/anthropics/skills/tree/main/skills/xlsx).
