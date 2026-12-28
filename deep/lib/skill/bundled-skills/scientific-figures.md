# Scientific figures and Deep PTC result cards

Produce the figure, the card and the conclusion from one set of computed results. First record the variables, units, sample sizes, how missing values were handled and how the data is grouped. Label every error bar as a standard deviation, a standard error or a confidence interval, and give how the interval was computed. A few group means alone cannot recover the sample distribution.

| Data or purpose | Conversation card | Exported figure |
| --- | --- | --- |
| Compare a few non-negative measures | `bars`, at most 8 items, one shared unit; add `rows` or `table` when a denominator is needed | A dot plot or bar chart, showing the spread when there are repeated samples |
| Change of one series at even intervals | `line`, 2–48 finite values, one label per point | Use the actual x values; uneven intervals, gaps or several series get their own figure |
| Relation of two variables, error bars, log axes, heat maps | `stats` or a small table with sample sizes, key observations and units | A scatter plot, error-bar plot or heat map, keeping axes, legend, color scale and notes |
| Exact values, negatives or missing data | `table` with the values, or a "missing" mark | Plot from the raw data; keep the gap for missing values |

Below is **demonstration data** for checking the card format; replace it with real computed values in a real task. It is a `ui_card` argument object:

```json
{"action":"show","id":"latency-summary","title":"延迟对比（演示数据）","blocks":[{"type":"bars","title":"中位延迟","unit":"ms","items":[{"label":"版本 A","value":48},{"label":"版本 B","value":36}]},{"type":"rows","items":[{"label":"每组样本","value":"20 次"},{"label":"测量条件","value":"相同输入，预热后计时"}]}]}
```

Report with a display card and keep working. When cards are off, give the same results as text or a table. When a paper, a report or a reusable figure is requested, export a standalone SVG, PDF or high-enough-resolution PNG together with the plotting code or the data behind it, and give the file paths next to the card. After exporting, open the figure and check CJK fonts, minus signs, axis labels, error bars and the legend, and spot-check that the card's values match the file. Load `deep-ptc-cards` for card layout details when needed.

### Producing the figure, table and card

The attached [figure and card generator](examples/figure_from_csv.py) uses Python and Matplotlib. The Python bundled with DSH has no Matplotlib (it has numpy, pandas, openpyxl, XlsxWriter, python-docx/pptx and Pillow): check with `python -c "import matplotlib"` first, and when it is missing ask the user before installing it, or use an environment that already has it. The input is a UTF-8 CSV with the columns `group,value`. Run `python figure_from_csv.py measurements.csv out "Latency (ms)"`; the output directory should be a new path. For Chinese group names, choose a Matplotlib font that has those glyphs and check the exported figure.

It writes a complete summary.csv, a figure.svg showing every observation and "mean ± sample standard deviation", and a card.json usable directly as ui_card arguments. Empty values do not count toward n; with n=1 no error bar is drawn, and the result table and the card keep the missing mark; with more than eight groups the card states which share it shows, and the full files keep every group. Parse card.json with your own reading tool, call ui_card when cards are on, and give the user the SVG and CSV paths too.

Self-check: group A gets 48 and 52, group B gets 36 and one empty value. A's mean should be 50 and its sample standard deviation about 2.8284; B's n should be 1 and its standard deviation empty. Check the same group's label, unit and mean in the standalone figure and in the card.

Plotting API reference: [Matplotlib errorbar documentation](https://matplotlib.org/stable/api/_as_gen/matplotlib.pyplot.errorbar.html).
