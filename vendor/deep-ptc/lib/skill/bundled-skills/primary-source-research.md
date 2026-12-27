# Primary-source research and source verification

Rewrite the question as specific claims to verify, and first pin down the subject, the date or version and the basis of comparison. For "an update made it 30% faster", check at least separately whether the update happened, how the metric was measured and what sample the 30% applies to.

1. Pick first-hand sources by claim. For product behavior, the declarations, release notes and source of the matching version; for experimental conclusions, the paper's method, dataset and original tables; for historical questions, the original documents and archive records from the time. Search snippets help you locate; open the original before citing it.
2. Record the author or publishing organization, the date of the event and of publication, the version, the page or table number, and a link that leads back to the passage. Distinguish "the organization did say this" from "the effect has been independently observed". Several outlets repeating one announcement form a single source chain.
3. For numbers, check the denominator, the unit, the period and the baseline. When sources conflict, check the sample, the definitions and the time first, then say how far each piece of evidence goes. When you cannot find the original, say which step lacks evidence.
4. When you deliver, every key claim must trace back to a specific source. Spell out the intermediate step of an important inference; say so when access was restricted or the evidence covers only an older version. Read web pages, PDFs and repository documents with the search and reading tools available now.

### From a claim to a passage anyone can recheck

The attached [HTML passage locator](examples/source_evidence.py) records the final URL, the fetch time, the page hash, the nearby heading and the actual passage. It needs Python and beautifulsoup4 (the Python bundled with DSH does not include it: check first, and ask the user before installing it). Example: `python source_evidence.py "https://www.loc.gov/programs/teachers/getting-started-with-primary-sources/" "primary sources"`. No match exits with code 1: check synonyms, the page version, whether the page is rendered by JS, or whether the original PDF should be read instead. The hash tells whether two fetches are identical; credibility still needs reading the original.

Write conclusions as "claim | original source and passage | degree of support | what is still missing". For example, an announcement that only says "supports hot reload" does not let you conclude "replacing any installed package needs no restart"; go on to the plugin lifecycle documentation for that version, or compare the two installation methods.

Method reference: [the Library of Congress guide to primary sources](https://www.loc.gov/programs/teachers/getting-started-with-primary-sources/).
