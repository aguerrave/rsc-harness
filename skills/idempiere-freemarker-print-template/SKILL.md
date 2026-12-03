---
name: idempiere-freemarker-print-template
description: Use when a version-verified iDempiere 13 or 14 plugin must ship a FreeMarker (.ftlh) print template as an AD_PrintTemplate — document or list mode, HTML/PDF/CSV/XLSX output through the report-content renderer API (IDEMPIERE-7070). Refuses iDempiere 12 targets, where that API does not exist. NOT Jasper reports (idempiere-jasper-report-bundle), NOT writing the rendering engine itself.
tags: [idempiere, freemarker, ftlh, print, report, template, printformat]
recommends: [idempiere-jasper-report-bundle, idempiere-plugins, idempiere-plugin-compiler]
origin: aguerrave
---

# FreeMarker print template for iDempiere

FreeMarker templates are a lighter alternative to Jasper: an `.ftlh` file stored
as an `AD_PrintTemplate`, rendered by a renderer bundle such as
`org.idempiere.print.freemarker` (github.com/muriloht/idempiere-print-template).

## Hard requirement: iDempiere 13 or newer

The renderer depends on `org.idempiere.print.IReportContentRenderer` and
`IReportContentRendererFactory`, added by IDEMPIERE-7070 (fix versions 13 and 14).
**They are not in iDempiere 12.**

- Check the target core itself, not a README:
  `find <core>/org.adempiere.base -name 'IReportContentRenderer*.java'`, or the
  `org.adempiere.base` version in the target's `MANIFEST.MF` / p2 repository.
- On iDempiere 12, stop: say this skill does not apply and offer
  `idempiere-jasper-report-bundle` instead. Loosening a version bound does not
  make the classes exist; it moves the failure to run time.
- When declaring `Require-Bundle` on the renderer bundle, use the lowest version
  verified against the real target core.

## Version matrix: project target 13; community 14 in development

- Our project target is iDempiere 13. iDempiere 14 is community development, not an assumed deployed project environment. Track its changes as forward-looking references only.
- The report-content interfaces exist on the source-reviewed 13/14 core branches; that is not proof that a renderer built for 14 runs on 13.
- The reviewed renderer source at `b078989284cfafe6cc00a6ad5bd268d49f75061a` declares iDempiere 14 / Java 17 and beta status. For an explicitly commissioned community-14 investigation, pin that revision and use an isolated source/test target; do not treat it as a project deployment.
- For a 13 project, keep its independently verified renderer revision or review an explicit backport. Compile and render on 13 before declaring compatibility; never install a 14 artifact merely by loosening OSGi bounds.
- Evidence must identify the target version and environment. A community-14 test does not certify the 13 project environment.

## Reviewed renderer updates (2026-11-26)

- Respect tenant/role restrictions, template sandbox, render timeout, output-size and concurrency limits. Read the installed implementation and SysConfig scope before changing a limit.
- `sysconfig("Key", "default")` resolves organization, client, then system values in the printing context.
- Use `msg(...)`, document-language `ctx.language`, and dictionary/translation views for multilingual output; login language is available separately as `ctx.login_language`.
- For list/view formats, derive table and column names from the dictionary and honor one `rows` collection per list rendering. Do not invent Java members or template fields.
- These are source-reviewed capabilities, not proof the plugin is installed or ACTIVE in either 13 or development 14.

## Data model available to a template

- Record columns at the top level; foreign keys are maps with `id` and `display`.
- `ctx`: client, organization, user, language and `now`.
- `assets`: template attachments, base64 encoded (logos, images).
- List mode (`IsForm='N'`) also exposes `rows` (one map per record) and `count`.

Document mode (`IsForm='Y'`) renders once per record and merges a multi-record
selection (PDF pages, HTML page breaks). Do not mix the two modes in one template.

## Steps

1. Confirm the core version (above).
2. Decide the mode: one document per record (invoice-like) or one listing over a
   filtered set (report-like).
3. Write the `.ftlh`. For list mode, start from
   `assets/example-list-template.ftlh`. Use real column names from
   `AD_Table`/`AD_Column`; do not guess them. Escape nothing by hand: `.ftlh`
   auto-escapes HTML.
4. Register the `AD_PrintTemplate` (table or print format, `IsForm`) through a
   2Pack exported from a development instance. Never invent `*_ID` or `*_UU`.
5. Add the renderer bundle to `Require-Bundle` if the plugin does not depend on
   it yet.
6. Compile against the real target core and render the template once with real
   data before calling it done.

## Report

The `.ftlh` written, the mode, the `AD_PrintTemplate` registration, any manifest
change, the core version verified and how, and whether a real render was done.

## Provenance

Local guidance maintained by aguerrave. Project target13; community14 is development, not a certified deployment.
- Source reference: https://github.com/idempiere/idempiere/tree/0d06b456ac6da99db171626822f901772686038d (GPL-2.0).
- Source reference: https://github.com/muriloht/idempiere-print-template/tree/b078989284cfafe6cc00a6ad5bd268d49f75061a (GPL-2.0-or-later).
- Asset lineage: `references/provenance.md`.

## Enabled state for project13

The reviewed renderer revision declares14 and is incompatible with13 bundle requirements. This engine-backed capability is NOT ENABLED for project13 and is NOT CERTIFIED. A standalone FreeMarker template/library test does not enable the ERP renderer. Only an explicitly reviewed compatible13 revision/backport plus native13 acceptance can change this state; never relax14 bounds to pretend compatibility.
