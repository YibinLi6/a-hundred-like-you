# Varicose veins

A website with an agent of its own, made from a table by one command of the
[outcome desk kit](../../kit/README.md). It has real public answers of people operated on for varicose veins
in England between April 2010 and March 2011. It shows what the kit can do, and it is no advice.

There are no files to copy here. [`build.mjs`](../build.mjs) runs the command on the table in
[`kit/examples/veins`](../../kit/examples/veins) and adds what only our copy online has: our headers and our
free AI.

```sh
node kit/desk.mjs site --catalogue kit/examples/veins/catalogue.json \
  --answers kit/examples/veins/fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv --records-are-public \
  --name "Varicose veins" --source "Answers from operations between April 2010 and March 2011." \
  --address http://localhost:8104 --out my-site
```

The table contains information from NHS Digital, now part of NHS England, licensed under the current version of
the [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/).
