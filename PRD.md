# PRD: SharePoint Ingestion and Storage File Monitoring Backend
**Version:** 1.0  
**Status:** Draft for MVP Demo  
**Audience:** Internal stakeholders, engineering, operations, and review teams  
**Context:** Fortune 500 internal workflow modernization  
**Prepared for:** Existing dashboard frontend already in place

---

## 1. Executive Summary

This project delivers the **backend layer** for a storage file monitoring solution. The goal is to automate the ingestion and classification of Excel-based operational data stored in SharePoint, replace manual sorting and filtering, and feed a pre-built dashboard with structured, reliable results.

The first release is an **MVP intended for a demo within a short timeline**. It must be believable, functional, and easy to extend. The MVP should prove that the pipeline works end-to-end, even if the ML portion is intentionally lightweight or partially stubbed at first. The dashboard frontend already exists, so this effort focuses entirely on the data pipeline behind it.

The system will:
- continuously ingest files from SharePoint or a compatible source,
- parse and normalize Excel files,
- apply deterministic regex / rules-based filtering,
- optionally route ambiguous records to a lightweight ML classifier or fallback review bucket,
- persist structured outputs,
- expose clean data to the dashboard.

The core product value is to reduce manual review effort, increase consistency, and establish a path to a more advanced intelligent classification system later.

---

## 2. Problem Statement

Today, the operational workflow relies heavily on **manual file inspection, sorting, and filtering**. Users spend time opening spreadsheets, checking filenames, looking for patterns, determining relevance, and deciding what should be reviewed or ignored. This process is:

- slow,
- inconsistent across reviewers,
- difficult to scale,
- error-prone when data volumes increase,
- and hard to audit.

The business needs a more automated workflow that can:
- ingest documents from SharePoint,
- extract useful information from messy or inconsistent Excel sheets,
- classify records with deterministic logic first,
- and present the output in a dashboard that is easy to monitor.

For a Fortune 500 environment, the solution must also respect:
- data handling discipline,
- process traceability,
- controlled access,
- and a clear division between raw data, transformed data, and derived labels.

---

## 3. Product Vision

Build a backend processing layer that turns SharePoint-stored spreadsheet files into a structured, searchable, continuously updated monitoring dataset for an existing dashboard.

In simple terms:

**Input files in SharePoint → automated ingestion → cleaning and normalization → rules-based classification → lightweight ML assist or fallback → stored output → dashboard display**

This should appear and behave like a real enterprise system, even in MVP form.

---

## 4. Goals

### Primary Goals
1. **Demonstrate automated ingestion** from SharePoint or an equivalent source.
2. **Parse Excel sheets** reliably enough for a live demo.
3. **Apply regex / rules-based filtering** to classify obvious records.
4. **Provide a lightweight ML-ready or ML-assisted stage** without blocking the demo on heavy training.
5. **Store structured results** in a format the dashboard can consume immediately.
6. **Show a live backend loop** that can continue running and process new files over time.

### Secondary Goals
1. Create a foundation for later model training using cleaned, labeled enterprise data.
2. Reduce dependence on manual sorting in the current workflow.
3. Give stakeholders a believable, extensible path from rules-first automation to ML-based classification.
4. Support operational review with clear labels, flags, and audit-friendly output.

---

## 5. Non-Goals

This release will **not** attempt to:

- build a production-grade enterprise platform,
- deliver perfect ML accuracy,
- support every possible file format,
- introduce complex microservice architecture,
- deliver full enterprise IAM/SSO integration in the first demo,
- solve all edge cases in SharePoint and Excel parsing,
- create a sophisticated analytics layer beyond what the dashboard already needs,
- replace all manual operations immediately.

The purpose of this release is to prove the pipeline and establish a credible roadmap.

---

## 6. Product Scope

### In Scope
- SharePoint ingestion or a realistic equivalent ingestion source
- Excel file parsing
- sheet and row extraction
- header normalization
- regex-based filtering
- lightweight rule evaluation
- review bucketing
- optional ML placeholder or small classifier stage
- structured output storage
- dashboard data contract
- processing status tracking
- error and warning reporting
- continuous or scheduled backend execution

### Out of Scope for MVP
- full ML training lifecycle
- deep anomaly detection
- multi-tenant support
- full enterprise authorization workflows
- advanced dashboards or custom charting
- broad document type support beyond Excel and related metadata
- production hardening for global scale

---

## 7. Users and Personas

### 7.1 Operations Analyst
Needs to see which files are relevant, which require review, and whether ingestion is working.

### 7.2 Team Lead / Manager
Needs a quick overview of throughput, flagged records, and process status.

### 7.3 Engineering / Technical Stakeholder
Needs to understand the architecture, data flow, and path from rules-first logic to ML-assisted classification.

### 7.4 Future Model Training Owner
Will later use cleaned, labeled data to improve the classifier and reduce reliance on manual logic.

---

## 8. Current State vs. Future State

### Current State
- Files sit in SharePoint.
- Users manually inspect Excel sheets.
- Filtering and sorting are done manually.
- Results are inconsistent and time-consuming.

### Future State
- Files are ingested automatically.
- Data is normalized into a standard structure.
- Rules and regex handle obvious patterns.
- ML handles ambiguous cases when ready.
- Dashboard shows a live operational picture.
- Manual review is reduced to exceptions.

---

## 9. Product Principles

1. **Rules first, ML second**
   - Deterministic logic should handle obvious cases.
   - ML should be used only where it adds value.

2. **Show working behavior, not theoretical completeness**
   - The MVP must look real and function end-to-end.

3. **Keep the architecture simple enough to ship fast**
   - Avoid overengineering before the meeting.

4. **Preserve auditability**
   - Every label should be explainable through rules or model output.

5. **Design for future scale**
   - The MVP should not block later improvements.

---

## 10. Functional Requirements

### FR1 — File Ingestion
The backend must:
- detect files from SharePoint or a demo-compatible source,
- poll or check on a schedule,
- identify new and updated files,
- record source metadata,
- avoid reprocessing identical files unless needed.

### FR2 — Excel Parsing
The backend must:
- read Excel files,
- extract sheet names,
- extract rows and columns,
- ignore non-data noise where possible,
- handle inconsistent formatting gracefully.

### FR3 — Data Normalization
The backend must:
- standardize header names,
- align fields into a common schema,
- normalize timestamps and values,
- handle missing or blank fields,
- preserve original values when relevant.

### FR4 — Regex / Rules Engine
The backend must:
- match filename and sheet patterns,
- evaluate keyword-based rules,
- identify known patterns or categories,
- flag incomplete or suspicious rows,
- assign a clear label or reason for each decision.

### FR5 — ML Placeholder / Lightweight Classifier
The backend should:
- provide a minimal ML-compatible stage,
- classify only ambiguous cases or a subset of records,
- support replacement with a better model later,
- fall back to review labels when confidence is low or model output is unavailable.

### FR6 — Storage and Output
The backend must:
- persist processed records,
- store run status and errors,
- expose data in a dashboard-friendly format,
- support refreshes and repeated ingestion cycles.

### FR7 — Observability
The backend should:
- log processing steps,
- record success and failure counts,
- capture file-level and row-level exceptions,
- make it obvious what the pipeline did.

---

## 11. Detailed Functional Behavior

### 11.1 Ingestion Behavior
The ingestion worker should support:
- a continuous polling loop,
- scheduled runs,
- or an equivalent always-on process.

For the MVP, one worker instance is acceptable if it can reliably:
- fetch files,
- detect changes,
- process them,
- and write output for the dashboard.

If live SharePoint integration slows the demo, the pipeline may use:
- a mock SharePoint source,
- a local folder that imitates the same structure,
- or a staged input area populated with representative Excel files.

### 11.2 Parsing Behavior
The parser should:
- treat each workbook as one input unit,
- split by sheet,
- process tabular rows,
- preserve useful metadata,
- isolate malformed or incomplete sections.

### 11.3 Rules Engine Behavior
The rules engine should:
- immediately label obvious records,
- support configurable regex patterns,
- allow business rules to be updated without code-heavy refactoring,
- explain its decision in a simple string or field.

Examples of rules:
- file name contains approved keyword → relevant
- sheet name matches expected operational pattern → relevant
- row missing required fields → review
- text contains known bad/noise pattern → irrelevant
- known storage/vendor name appears → categorize accordingly

### 11.4 ML Stage Behavior
The ML layer should:
- only run where needed,
- not block the pipeline if absent,
- return a label and confidence if available,
- defer low-confidence or unsupported cases to review.

The model does **not** need to be the centerpiece of the MVP. The main objective is to show that the architecture is ML-ready.

### 11.5 Storage Behavior
The storage layer should:
- persist raw ingestion metadata,
- persist normalized rows,
- persist labels and confidence,
- persist pipeline state and timestamps,
- support easy read access by the dashboard.

---

## 12. Proposed System Architecture

### 12.1 High-Level Flow
1. Poll SharePoint or the ingestion source.
2. Detect new or changed Excel files.
3. Parse workbook and sheet contents.
4. Normalize fields into a common schema.
5. Apply regex / rules classification.
6. Optionally apply ML for edge cases.
7. Persist output to datastore.
8. Feed the dashboard.

### 12.2 Recommended Backend Shape
A simple and fast backend design is preferred:
- one ingestion worker,
- one parsing module,
- one rules module,
- one lightweight model interface or placeholder,
- one storage layer,
- one API or data output layer.

### 12.3 Recommended Runtime Approach
For the MVP:
- a Node-based service or always-on process is sufficient if that fits the existing stack,
- the service should remain alive during the demo,
- it should be able to poll and update output without manual intervention.

---

## 13. Data Model

### 13.1 File-Level Record
Each ingested file should have:
- file_id
- source_system
- source_path
- file_name
- file_type
- ingestion_timestamp
- last_modified_timestamp
- processing_status
- processing_notes
- error_message (if any)

### 13.2 Sheet-Level Record
Each sheet should have:
- file_id
- sheet_name
- sheet_index
- row_count
- column_count
- parsing_status
- normalization_status

### 13.3 Row-Level Record
Each row should have:
- row_id
- file_id
- sheet_name
- original_row_data
- normalized_row_data
- matched_rules
- assigned_label
- model_label
- confidence_score
- review_required
- decision_reason
- processing_status

### 13.4 Review Queue Record
Each review item should have:
- reference to source row
- reason for review
- rule hits
- timestamp
- current status
- reviewer note field (optional)

---

## 14. Dashboard Data Contract

The backend must expose data in a simple form that the dashboard can consume immediately.

### Required dashboard outputs
- total files ingested
- total files processed
- total rows processed
- total rows flagged for review
- latest processed files
- latest labels
- review queue
- processing errors
- run status
- timestamp of last successful update

### Recommended transport options
- JSON endpoint
- lightweight API
- local file consumed by frontend
- SQLite-backed API read path

The contract should be stable and easy to read so the existing dashboard can remain unchanged.

---

## 15. Security and Enterprise Considerations

Because this is for a Fortune 500 environment, the solution should be designed with enterprise realities in mind.

### Required considerations
- least-privilege access to SharePoint source data,
- traceable processing status,
- clear separation between raw and derived data,
- caution around sensitive content,
- no uncontrolled data leakage,
- process logs that help with auditability,
- ability to restrict access to processed outputs if needed.

### Recommended security posture for MVP
- keep the data source scoped to a demo folder or controlled source,
- avoid broad access to unrelated SharePoint content,
- store only what is necessary for the dashboard,
- avoid embedding secrets in code,
- document any assumptions about demo data.

---

## 16. Performance and Reliability Requirements

### MVP Performance Targets
- Ingestion should complete within a reasonable demo window.
- Parsing should not freeze the pipeline on moderately messy files.
- Rules-based labeling should be fast enough for near-immediate feedback.
- Dashboard refresh should reflect new results without manual reconstruction.

### Reliability Expectations
- If one file fails, the pipeline should continue with the next.
- Parsing issues should be recorded rather than silently dropped.
- The system should report incomplete or malformed input instead of pretending everything succeeded.

---

## 17. Phasewise Delivery Plan

---

# Phase 0 — Scope and Demo Alignment

## Objective
Define exactly what the demo must show tomorrow and freeze scope aggressively.

## Tasks
1. Confirm the target input source.
2. Confirm the folder or sample dataset to use.
3. Identify which file types will be supported in the demo.
4. Define the minimum dashboard outputs required.
5. Decide whether SharePoint integration is direct or mocked for the demo.
6. Select the initial labels that matter most.
7. Decide what the rules engine must catch first.
8. Define a fallback behavior when ML is not available.

## Deliverables
- frozen demo scope
- short list of supported files
- approved label set
- approved output contract

## Acceptance Criteria
- The team agrees on what will be shown.
- No one is expecting full ML training before the demo.
- The pipeline plan is realistic for the remaining timeline.

---

# Phase 1 — Ingestion and Source Access

## Objective
Get files into the backend reliably.

## Tasks
1. Set up SharePoint access or a controlled demo source.
2. Define the polling or watch mechanism.
3. Confirm file discovery works.
4. Detect new and updated files.
5. Store source metadata.
6. Record ingestion attempts and status.
7. Prevent duplicate processing where appropriate.

## Deliverables
- working file discovery
- ingestion log
- file metadata store

## Acceptance Criteria
- The backend can detect at least one file source.
- New input triggers a processing run or appears in logs.
- The system records what it saw and when.

---

# Phase 2 — Parsing and Normalization

## Objective
Convert raw Excel files into structured internal records.

## Tasks
1. Parse workbook structure.
2. Extract sheet names.
3. Extract column headers and row data.
4. Normalize header names.
5. Handle blank cells and noisy rows.
6. Keep original data available for traceability.
7. Mark rows or sheets that fail parsing.

## Deliverables
- normalized record structure
- parsing logs
- sheet and row metadata

## Acceptance Criteria
- A messy spreadsheet becomes a usable structured object.
- Important fields are retained.
- Parsing errors are visible instead of hidden.

---

# Phase 3 — Rules and Regex Filtering

## Objective
Make the backend produce useful labels without waiting on ML.

## Tasks
1. Create regex patterns for filenames, sheet names, and key values.
2. Define rule categories.
3. Add rule reasons.
4. Classify obvious records.
5. Flag incomplete or suspicious rows.
6. Route ambiguous rows to a review state.
7. Make the rule set configurable enough to adjust quickly.

## Deliverables
- rule engine
- label mapping
- review queue logic
- rule explanation output

## Acceptance Criteria
- At least some rows are classified deterministically.
- Obvious noise can be excluded.
- Ambiguous records are clearly surfaced for review.

---

# Phase 4 — Lightweight ML or Placeholder Stage

## Objective
Support model-ready behavior without blocking the demo.

## Tasks
1. Define the ML interface.
2. Decide whether the stage is a real small model or a stub.
3. Add confidence handling.
4. Add fallback behavior for missing or weak model output.
5. Allow ambiguous records to go to ML or review.
6. Preserve future training hooks and feature fields.

## Deliverables
- ML placeholder module or simple classifier
- model output contract
- fallback logic

## Acceptance Criteria
- The system has a place for ML even if the model is not fully mature.
- The demo does not depend on full training completion.
- The pipeline does not break if model output is unavailable.

---

# Phase 5 — Storage and Output Contract

## Objective
Persist data in a way that the dashboard can consume immediately.

## Tasks
1. Select storage format.
2. Write file-level and row-level records.
3. Persist labels and processing status.
4. Persist errors and run logs.
5. Expose data to the dashboard via a simple endpoint or file.

## Deliverables
- persistent structured store
- dashboard-readable output
- processing state persistence

## Acceptance Criteria
- Dashboard can read live processed output.
- Stored data survives refresh cycles.
- No manual copying is required for the demo.

---

# Phase 6 — Demo Stabilization

## Objective
Make the pipeline stable enough to show tomorrow.

## Tasks
1. Run end-to-end test with sample files.
2. Validate labels and review flags.
3. Confirm dashboard updates.
4. Fix obvious parsing or label failures.
5. Simplify any fragile behavior.
6. Prepare backup input files.
7. Prepare a clean demo path with minimal clicks.

## Deliverables
- working demo flow
- fallback files
- checklist for presentation

## Acceptance Criteria
- The pipeline can be shown live.
- Input results in visible output.
- The system does not require constant manual repair during the presentation.

---

# Phase 7 — Post-Demo ML and Data Quality Work

## Objective
Turn the MVP into a stronger long-term product.

## Tasks
1. Gather cleaned and labeled training data.
2. Create a data quality pipeline.
3. Improve label consistency.
4. Replace rule-only decisions where model performance is better.
5. Add model monitoring and versioning.
6. Expand support for more file shapes and edge cases.
7. Harden security, error handling, and performance.

## Deliverables
- improved training dataset
- refined classifier
- better review workflows
- enterprise hardening backlog

## Acceptance Criteria
- The system begins to move from rules-heavy to model-assisted where appropriate.
- There is a credible path to productionization.

---

## 18. Risks and Mitigations

### Risk: SharePoint integration takes too long
**Mitigation:** use a mock source or demo folder for the MVP.

### Risk: Excel files are too messy
**Mitigation:** normalize only the fields needed for the demo and flag anything else.

### Risk: ML training is not ready
**Mitigation:** make rules the main visible layer and use a placeholder or fallback for ML.

### Risk: Dashboard integration breaks
**Mitigation:** define a minimal output contract and keep it stable.

### Risk: Demo scope expands
**Mitigation:** freeze scope and keep the MVP intentionally narrow.

### Risk: Reviewers expect production perfection
**Mitigation:** clearly frame the demo as an MVP and show the next steps.

---

## 19. Dependencies

### Technical Dependencies
- access to a SharePoint source or equivalent
- sample Excel files
- backend runtime environment
- storage mechanism
- dashboard front end already built

### Organizational Dependencies
- agreement on demo scope
- alignment on labels and categories
- confirmation of what data can be used
- stakeholder understanding that the demo is rules-first

---

## 20. Success Metrics

The MVP is successful if it can demonstrate:

1. **Automated ingestion**
   - at least one source file enters the pipeline without manual copy-paste.

2. **Successful normalization**
   - messy spreadsheet data becomes structured output.

3. **Useful labeling**
   - obvious records are classified by rules.

4. **Review routing**
   - uncertain items are clearly separated.

5. **Dashboard visibility**
   - the existing dashboard displays meaningful processed data.

6. **ML readiness**
   - there is a clear stage for ML later, even if it is not fully trained now.

---

## 21. Open Questions

1. What exact SharePoint source or folder will be used for the demo?
2. Which Excel file shapes are guaranteed to exist?
3. What are the initial rule labels?
4. Will the ML stage be a real minimal model or a placeholder for the demo?
5. Which fields must be shown in the dashboard on day one?
6. What is the acceptable level of approximation for the demo dataset?
7. Who owns later label cleanup and model improvement?

---

## 22. Recommended MVP Positioning

Use the following framing:

> This is a rules-first backend pipeline that automates ingestion and preprocessing from SharePoint. It already replaces manual file sorting for a subset of cases and provides a clean path to ML-assisted classification once the training data is finalized.

That framing is credible, accurate, and appropriate for an enterprise demo.

---

## 23. Final MVP Definition

The MVP is complete when the system can:
- ingest files from SharePoint or a controlled source,
- parse and normalize Excel input,
- classify obvious records using regex and rules,
- route ambiguous records to review,
- expose structured output to the dashboard,
- and keep running as a believable live pipeline.

This is sufficient to prove value tomorrow and to justify further ML and data-quality work after the meeting.

---

## 24. Appendix: Recommended Deliverables by Team

### Engineering
- ingestion worker
- parser
- normalization module
- rules engine
- data store
- dashboard output endpoint

### Product / Operations
- label definitions
- sample datasets
- review criteria
- demo script
- success criteria

### Future ML Work
- cleaned training set
- labeled examples
- feature definitions
- model evaluation plan
- fallback strategy for weak confidence

---

## 25. Appendix: Phasewise Task Summary

### Immediate
- Freeze scope
- Wire ingestion
- Parse Excel
- Apply regex rules
- Expose output to dashboard

### Next
- Add a lightweight classifier
- Improve review routing
- Clean the dataset
- Create model training groundwork

### Later
- Improve scale
- Harden security
- Add monitoring
- Expand beyond the initial source types
