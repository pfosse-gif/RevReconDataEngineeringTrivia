// Public-knowledge bank for The Daily Recon.
// No member, patient, or company-internal data.

const BANK = [
  // --- Pick a side. No correct answer. ---
  { id: "side-coffee", category: "thisorthat", prompt: "Coffee or tea?", choices: ["Coffee", "Tea"] },
  { id: "side-clock", category: "thisorthat", prompt: "Which one sounds like you?", choices: ["Morning person", "Night owl"] },
  { id: "side-camera", category: "thisorthat", prompt: "On a Teams call, you are usually…", choices: ["Cameras on", "Cameras optional"] },
  { id: "side-mode", category: "thisorthat", prompt: "Your screen is happier in…", choices: ["Dark mode", "Light mode"] },
  { id: "side-trip", category: "thisorthat", prompt: "A real day off looks like…", choices: ["The beach", "The mountains"] },
  { id: "side-snack", category: "thisorthat", prompt: "The snack you actually want is…", choices: ["Sweet", "Salty"] },
  { id: "side-ping", category: "thisorthat", prompt: "When you need a teammate, you usually…", choices: ["Send a message", "Jump on a call"] },
  { id: "side-query", category: "thisorthat", prompt: "Faced with a tricky question, you…", choices: ["Plan the query", "Run it and see"] },
  { id: "side-focus", category: "thisorthat", prompt: "You focus best with…", choices: ["Headphones on", "A little room noise"] },
  { id: "side-seat", category: "thisorthat", prompt: "On a plane you want the…", choices: ["Window seat", "Aisle seat"] },
  { id: "side-mascot", category: "thisorthat", prompt: "If the team mascot had to be one, you pick…", choices: ["A dog", "A cat"] },
  { id: "side-fix", category: "thisorthat", prompt: "Given one free hour, you would rather…", choices: ["Fix the pipeline", "Write the docs"] },
  { id: "side-input", category: "thisorthat", prompt: "Your hands prefer…", choices: ["Keyboard shortcuts", "The mouse"] },
  { id: "side-meal", category: "thisorthat", prompt: "The meal you would actually cook for people is…", choices: ["Breakfast", "Dinner"] },
  { id: "side-view", category: "thisorthat", prompt: "You would rather be handed…", choices: ["A clean spreadsheet", "A live dashboard"] },
  { id: "side-trust", category: "thisorthat", prompt: "When a number looks odd, you first…", choices: ["Read the SQL", "Trust the comment"] },
  { id: "side-indent", category: "thisorthat", prompt: "In a SQL file you want to see…", choices: ["Spaces", "Tabs"] },

  // --- Snowflake ---
  {
    id: "sf-time",
    category: "snowflake",
    prompt: "Snowflake Time Travel lets you…",
    choices: [
      "Query or restore data from inside the retention window",
      "Move a warehouse to a different cloud region",
      "Skip the optimizer on a large join",
      "Query Fail-safe directly from a worksheet",
    ],
    correctIndex: 0,
    explanation:
      "Time Travel keeps prior data for the retention period — 1 day by default, and up to 90 days for permanent objects on Enterprise. You can SELECT with AT or BEFORE, clone as of a point in time, or UNDROP. After that window, data moves to Fail-safe, which you cannot query yourself.",
  },
  {
    id: "sf-clone",
    category: "snowflake",
    prompt: "A zero-copy clone in Snowflake is…",
    choices: [
      "A metadata copy that shares storage until something changes",
      "A full byte-for-byte duplicate written immediately",
      "Available for views only",
      "A clone that replaces the original table",
    ],
    correctIndex: 0,
    explanation:
      "Cloning is fast because unchanged micro-partitions stay shared. You store what diverges after the clone. Databases, schemas, and tables can all be cloned.",
  },
  {
    id: "sf-wh",
    category: "snowflake",
    prompt: "A virtual warehouse is…",
    choices: [
      "Compute that runs queries, separate from where data is stored",
      "The database that holds the table bytes",
      "A folder on an internal stage",
      "A role with billing admin",
    ],
    correctIndex: 0,
    explanation:
      "Storage and compute are separate. Suspend a warehouse and its compute credits stop. The tables stay right where they are.",
  },
  {
    id: "sf-micro",
    category: "snowflake",
    prompt: "Micro-partitions in Snowflake are…",
    choices: [
      "Automatic columnar chunks, about 50–500 MB uncompressed",
      "Partition keys you define and maintain yourself",
      "The CPU cores inside an X-Small warehouse",
      "One CSV you name at load time",
    ],
    correctIndex: 0,
    explanation:
      "Snowflake partitions tables on its own and stores each column independently. Metadata on each micro-partition is what lets a query skip data it does not need.",
  },
  {
    id: "sf-resume",
    category: "snowflake",
    prompt: "Which command wakes a suspended warehouse named BUILD?",
    choices: [
      "ALTER WAREHOUSE BUILD RESUME",
      "START WAREHOUSE BUILD",
      "USE WAREHOUSE BUILD RESUME",
      "CALL SYSTEM$WAKE('BUILD')",
    ],
    correctIndex: 0,
    explanation:
      "RESUME starts a warehouse. SUSPEND stops it. AUTO_SUSPEND can stop an idle warehouse after a number of seconds you choose.",
  },
  {
    id: "sf-scale",
    category: "snowflake",
    prompt: "Because storage and compute are separate, you can…",
    choices: [
      "Change warehouse size without moving the tables",
      "Grow storage only by growing the warehouse",
      "Query a table only from the warehouse that loaded it",
      "Store each database inside one warehouse",
    ],
    correctIndex: 0,
    explanation:
      "Any warehouse your role can use can query the same tables. Size is a compute decision. The data does not move with it.",
  },
  {
    id: "sf-stream",
    category: "snowflake",
    prompt: "A stream on a table is there to…",
    choices: [
      "Track inserts, updates, and deletes for an incremental pipeline",
      "Broadcast a meeting into a table",
      "Replace a virtual warehouse",
      "Grant a row access policy",
    ],
    correctIndex: 0,
    explanation:
      "Streams are Snowflake's change tracking. A task often drains a stream so the pipeline processes what changed, and leaves the rest alone.",
  },
  {
    id: "sf-task",
    category: "snowflake",
    prompt: "A task in Snowflake is…",
    choices: [
      "SQL that runs on a schedule, or when a stream has data",
      "A ticket from the project board",
      "A required comment on every view",
      "The login audit log",
    ],
    correctIndex: 0,
    explanation:
      "Tasks are how ELT gets scheduled inside Snowflake. They can run on a warehouse you name, or serverless.",
  },
  {
    id: "sf-stage",
    category: "snowflake",
    prompt: "A stage is…",
    choices: [
      "A place files sit before a load or after an unload",
      "A warehouse size between Small and Medium",
      "Another word for the production database",
      "The primary key on a fact table",
    ],
    correctIndex: 0,
    explanation:
      "Internal stages live in Snowflake. External stages point at a cloud bucket you manage. COPY INTO reads and writes those files.",
  },
  {
    id: "sf-copy",
    category: "snowflake",
    prompt: "COPY INTO is the command you reach for to…",
    choices: [
      "Load files from a stage into a table, or unload rows out to files",
      "Clone a database",
      "Copy a service account password",
      "Merge two warehouses into one",
    ],
    correctIndex: 0,
    explanation:
      "COPY INTO is the bulk load and unload path. Snowpipe automates the load when new files land in a stage.",
  },
  {
    id: "sf-qualify",
    category: "snowflake",
    prompt: "QUALIFY in a SELECT statement…",
    choices: [
      "Filters rows after window functions, the way HAVING filters aggregates",
      "Marks a user as approved to query a share",
      "Checks that a JSON document is valid",
      "Compresses a micro-partition",
    ],
    correctIndex: 0,
    explanation:
      "A common pattern is ROW_NUMBER() per member, then QUALIFY row_num = 1, to keep the latest row. QUALIFY runs after window functions.",
  },
  {
    id: "sf-flatten",
    category: "snowflake",
    prompt: "FLATTEN is used to…",
    choices: [
      "Turn an array or object inside a VARIANT into one row per element",
      "Shrink a warehouse down to X-Small",
      "Drop duplicate databases",
      "Convert a secure view into a base table",
    ],
    correctIndex: 0,
    explanation:
      "LATERAL FLATTEN is the usual tool when a VARIANT column holds a list — for example, several claim lines inside one payload.",
  },
  {
    id: "sf-parse",
    category: "snowflake",
    prompt: "Which function turns a JSON string into a VARIANT?",
    choices: ["PARSE_JSON", "FROM_JSON", "OPENJSON", "JSON()"],
    correctIndex: 0,
    explanation:
      "PARSE_JSON returns a VARIANT. TRY_PARSE_JSON returns NULL when the input is not valid JSON, which is kinder in a load.",
  },
  {
    id: "sf-failsafe",
    category: "snowflake",
    prompt: "Fail-safe is best described as…",
    choices: [
      "Seven days of recovery only Snowflake can perform, after Time Travel ends",
      "Another name for Time Travel",
      "A password policy for service accounts",
      "The statement timeout on a warehouse",
    ],
    correctIndex: 0,
    explanation:
      "You cannot query Fail-safe. Historical selects, clones, and UNDROP belong to Time Travel. Fail-safe is a last-resort recovery performed by Snowflake.",
  },
  {
    id: "sf-mcw",
    category: "snowflake",
    prompt: "Multi-cluster warehouses are mainly about…",
    choices: [
      "Concurrency, by adding clusters when many queries want to run",
      "Extra storage as a table grows",
      "Failing over to another region",
      "Scheduling tasks overnight",
    ],
    correctIndex: 0,
    explanation:
      "A larger warehouse size helps one heavy query. More clusters help more queries run at the same time. Multi-cluster is an Enterprise feature.",
  },
  {
    id: "sf-pk",
    category: "snowflake",
    prompt: "On a standard Snowflake table, a PRIMARY KEY is…",
    choices: [
      "Informational. Snowflake does not enforce it.",
      "Enforced the way a classic transactional database enforces it",
      "Required before any rows can load",
      "The same thing as a clustering key",
    ],
    correctIndex: 0,
    explanation:
      "NOT NULL and CHECK are enforced on standard tables. Primary keys, foreign keys, and UNIQUE are recorded so people can see the intent. Hybrid tables are the exception: they do enforce them.",
  },
  {
    id: "sf-variant",
    category: "snowflake",
    prompt: "A VARIANT column is the right home for…",
    choices: [
      "Semi-structured values such as JSON",
      "Only integers that overflow NUMBER",
      "Geography and nothing else",
      "Image files",
    ],
    correctIndex: 0,
    explanation:
      "You can query inside a VARIANT with colon notation, such as src:member_id. OBJECT and ARRAY are the more specific types.",
  },
  {
    id: "sf-undrop",
    category: "snowflake",
    prompt: "UNDROP TABLE succeeds when…",
    choices: [
      "The table was dropped and its Time Travel retention has not expired",
      "You want to purge a table for good",
      "The drop was last year and you would rather skip a support ticket",
      "You only have USAGE on the schema",
    ],
    correctIndex: 0,
    explanation:
      "UNDROP can bring back a dropped table, schema, or database during Time Travel. After retention, recovery is a Fail-safe conversation with Snowflake, not a SQL command.",
  },
  {
    id: "sf-size",
    category: "snowflake",
    prompt: "The warehouse size that comes right after Medium is…",
    choices: ["Large", "X-Large", "Medium-Plus", "Small"],
    correctIndex: 0,
    explanation:
      "The ladder runs X-Small, Small, Medium, Large, X-Large, then 2X-Large and up. Each step up roughly doubles the compute.",
  },
  {
    id: "sf-cluster",
    category: "snowflake",
    prompt: "A clustering key…",
    choices: [
      "Is optional, and helps Snowflake skip micro-partitions on a matching filter",
      "Is required on every table or the load fails",
      "Is an enforced primary key",
      "Suspends the warehouse overnight",
    ],
    correctIndex: 0,
    explanation:
      "Many tables are fine in the order they were loaded. A clustering key earns its keep on a very large table that is usually filtered the same way.",
  },
  {
    id: "sf-bill",
    category: "snowflake",
    prompt: "A warehouse is suspended. Which bill keeps running?",
    choices: [
      "Storage. Compute credits for that warehouse are idle.",
      "Compute credits, at the full warehouse rate",
      "Both storage and compute, at the full rate",
      "Neither. Suspended data is free.",
    ],
    correctIndex: 0,
    explanation:
      "A suspended warehouse does not consume compute credits. Table storage is billed on its own, whether or not anyone is querying.",
  },
  {
    id: "sf-at",
    category: "snowflake",
    prompt: "To read a table as of yesterday, you write a query with…",
    choices: [
      "AT or BEFORE, pointing at a time, an offset, or a statement",
      "TIMEWARP = TRUE in the WHERE clause",
      "FOR SYSTEM_TIME, the Snowflake spelling of Time Travel",
      "A Fail-safe table function",
    ],
    correctIndex: 0,
    explanation:
      "One shape is SELECT … FROM claims AT(OFFSET => -86400). The retention window still has to cover that moment. FOR SYSTEM_TIME is a different product's syntax.",
  },
  {
    id: "sf-check",
    category: "snowflake",
    prompt: "Which constraint does Snowflake enforce on a standard table?",
    choices: ["NOT NULL", "PRIMARY KEY", "FOREIGN KEY", "UNIQUE"],
    correctIndex: 0,
    explanation:
      "NOT NULL and CHECK are enforced. PRIMARY KEY, FOREIGN KEY, and UNIQUE are kept as metadata on a standard table. Hybrid tables enforce uniqueness too.",
  },

  // --- Data engineering ---
  {
    id: "de-etl",
    category: "data",
    prompt: "ETL stands for…",
    choices: ["Extract, transform, load", "Evaluate, test, launch", "Export, truncate, log", "Enter, tally, list"],
    correctIndex: 0,
    explanation: "Extract the data, transform it, then load the result. ELT flips the last two steps.",
  },
  {
    id: "de-elt",
    category: "data",
    prompt: "ELT, the pattern a cloud warehouse invites, means…",
    choices: [
      "Load raw data, then transform it with SQL in the warehouse",
      "Transform every file on a laptop before it can land",
      "Leave the data unmodeled on purpose",
      "Extract, then lock the table",
    ],
    correctIndex: 0,
    explanation:
      "Storage and compute are cheap enough, and separate enough, that teams land raw data and model it with SQL where the warehouse can see it.",
  },
  {
    id: "de-idem",
    category: "data",
    prompt: "An idempotent load is one you can…",
    choices: [
      "Run again without double-counting the same rows",
      "Run only once, after which it refuses",
      "Append forever, by design",
      "Use only on Sundays",
    ],
    correctIndex: 0,
    explanation:
      "Pipelines get rerun. Yesterday's payments should land once, even if the job starts twice. That property is what makes a rerun safe.",
  },
  {
    id: "de-scd",
    category: "data",
    prompt: "A Type 2 slowly changing dimension…",
    choices: [
      "Writes a new row when an attribute changes, so history stays",
      "Overwrites the old value and forgets it",
      "Drops the table every night",
      "Stores only the current primary key",
    ],
    correctIndex: 0,
    explanation:
      "Type 1 overwrites. Type 2 keeps the old row, usually with effective dates, so a claim can join to the member as they were that month.",
  },
  {
    id: "de-star",
    category: "data",
    prompt: "A star schema is…",
    choices: [
      "A fact table of measures, surrounded by dimension tables",
      "One wide table and a rule against joins",
      "Views only, with no tables underneath",
      "A fact table that is forbidden from pointing at dimensions",
    ],
    correctIndex: 0,
    explanation:
      "Facts hold the numbers, such as a paid amount. Dimensions hold the who, what, and when. The picture looks like a star.",
  },
  {
    id: "de-cdc",
    category: "data",
    prompt: "CDC stands for…",
    choices: ["Change data capture", "Claims data contract", "Central database cluster", "Column default check"],
    correctIndex: 0,
    explanation: "Capture what changed, and downstream jobs can avoid reloading the whole table every run.",
  },
  {
    id: "de-left",
    category: "data",
    prompt: "A LEFT JOIN from claims to providers keeps…",
    choices: [
      "Every claim, even when no provider row matches",
      "Only claims that found a provider",
      "Only providers that have no claims",
      "One row per provider, always",
    ],
    correctIndex: 0,
    explanation:
      "Unmatched claims stay, with nulls on the provider side. An inner join would drop them, and dropped claims make a bad reconciliation.",
  },
  {
    id: "de-null",
    category: "data",
    prompt: "In SQL, NULL = NULL is…",
    choices: [
      "Unknown. A WHERE clause will not treat it as true.",
      "True",
      "False, in a way that keeps the row",
      "A syntax error",
    ],
    correctIndex: 0,
    explanation: "Use IS NULL, or IS NOT DISTINCT FROM, when you mean both values are missing.",
  },
  {
    id: "de-having",
    category: "data",
    prompt: "HAVING is the clause that…",
    choices: [
      "Filters groups after an aggregate such as SUM or COUNT",
      "Runs before FROM",
      "Can only mention a primary key",
      "Is required on every query",
    ],
    correctIndex: 0,
    explanation: "WHERE drops rows before the grouping. HAVING drops groups after it. That is why HAVING can use SUM.",
  },
  {
    id: "de-surr",
    category: "data",
    prompt: "A surrogate key is…",
    choices: [
      "An identifier the warehouse creates, rather than one borrowed from a source",
      "A Social Security number kept for convenience",
      "The password for the pipeline role",
      "Always the same thing as a clustering key",
    ],
    correctIndex: 0,
    explanation:
      "Source ids collide and change. A key you own gives joins a stable handle. Real-world identifiers such as SSNs do not belong in a trivia fact or a casual file.",
  },
  {
    id: "de-grain",
    category: "data",
    prompt: "The grain of a fact table is…",
    choices: [
      "What one row represents",
      "The file format of the extract",
      "How many warehouses the team owns",
      "The compression setting",
    ],
    correctIndex: 0,
    explanation:
      "Finish the sentence: one row is one claim line, or one member-month. If that sentence is fuzzy, the totals will be too.",
  },
  {
    id: "de-recon",
    category: "data",
    prompt: "Reconciliation means…",
    choices: [
      "Comparing two sources that should agree, and explaining the gap",
      "Deleting rows until a total looks right",
      "Suspending every warehouse at 5 p.m.",
      "Approving each claim by hand",
    ],
    correctIndex: 0,
    explanation:
      "Billed versus paid, detail versus summary, source file versus warehouse. The gap that remains is the variance, and it needs a name.",
  },
  {
    id: "de-tie",
    category: "data",
    prompt: "Getting a subledger to tie to the general ledger means…",
    choices: [
      "The detailed activity and the summary books agree, or the difference is explained",
      "The two systems share a password",
      "Every member has exactly one claim",
      "The warehouse is the same size as the ledger file",
    ],
    correctIndex: 0,
    explanation:
      "The detail often lives in the warehouse. The summary often lives in finance. The close is the moment those two stories have to match.",
  },

  // --- Medicaid and healthcare finance. Public facts only. ---
  {
    id: "med-fund",
    category: "medicaid",
    prompt: "Medicaid is funded by…",
    choices: [
      "The federal government and the states, together",
      "The federal government alone",
      "County health departments alone",
      "Member premiums only",
    ],
    correctIndex: 0,
    explanation:
      "States run Medicaid within federal rules. The federal share of medical cost is the FMAP, and it varies by state.",
  },
  {
    id: "med-cms",
    category: "medicaid",
    prompt: "CMS, the federal agency, stands for…",
    choices: [
      "Centers for Medicare & Medicaid Services",
      "Claims Matching Standard",
      "Central Member Store",
      "Clinical Metric Society",
    ],
    correctIndex: 0,
    explanation:
      "CMS sits inside the Department of Health and Human Services. It oversees Medicare, Medicaid, and CHIP at the federal level.",
  },
  {
    id: "med-fmap",
    category: "medicaid",
    prompt: "FMAP stands for…",
    choices: [
      "Federal Medical Assistance Percentage",
      "File Match and Payment",
      "Fiscal Monthly Audit Plan",
      "Federated Member Account Portal",
    ],
    correctIndex: 0,
    explanation:
      "FMAP is the federal share of Medicaid service cost. A higher FMAP means the state pays a smaller share of that cost.",
  },
  {
    id: "med-cap",
    category: "medicaid",
    prompt: "A capitation payment is…",
    choices: [
      "A set amount per member for a period, whether they use a little care or a lot",
      "A fee paid only when a claim is approved",
      "A penalty for a late file",
      "A one-time grant for a new warehouse",
    ],
    correctIndex: 0,
    explanation:
      "Managed care organizations are often paid capitation, a per-member-per-month amount. The plan then pays its providers.",
  },
  {
    id: "med-mco",
    category: "medicaid",
    prompt: "MCO stands for…",
    choices: [
      "Managed care organization",
      "Medicaid claims office",
      "Maximum coverage option",
      "Monthly close checklist",
    ],
    correctIndex: 0,
    explanation:
      "Most Medicaid members are in managed care. The state pays the MCO. The MCO pays providers and reports encounters back to the state.",
  },
  {
    id: "med-chip",
    category: "medicaid",
    prompt: "CHIP is the…",
    choices: [
      "Children's Health Insurance Program",
      "Claims handling and intake process",
      "A Snowflake table type",
      "Central hospital incentive plan",
    ],
    correctIndex: 0,
    explanation:
      "CHIP covers kids in families that earn too much for Medicaid and still need help with coverage. CMS oversees it alongside Medicaid.",
  },
  {
    id: "med-835",
    category: "medicaid",
    prompt: "An 835 remittance advice is…",
    choices: [
      "The electronic explanation of how a claim was paid, adjusted, or denied",
      "A member enrollment file",
      "A prior authorization request",
      "A provider directory update",
    ],
    correctIndex: 0,
    explanation: "The 835 is how payment detail travels. Pair it with the 837 claim that was submitted.",
  },
  {
    id: "med-837",
    category: "medicaid",
    prompt: "An X12 837 transaction is…",
    choices: [
      "A healthcare claim — professional, institutional, or dental",
      "An eligibility question. That one is a 270.",
      "A claim status request. That one is a 276.",
      "A premium payment",
    ],
    correctIndex: 0,
    explanation:
      "837P is professional, 837I is institutional, and 837D is dental. The claim goes out on an 837. The 835 says what happened to it.",
  },
  {
    id: "med-834",
    category: "medicaid",
    prompt: "An 834 file is typically…",
    choices: [
      "Benefit enrollment: who is covered, and as of when",
      "A pharmacy rebate invoice",
      "A lab result",
      "A general-ledger journal entry",
    ],
    correctIndex: 0,
    explanation:
      "Enrollment files tell a plan who should be capitated. A messy 834 turns into a reconciliation problem very quickly.",
  },
  {
    id: "med-tmsis",
    category: "medicaid",
    prompt: "T-MSIS is…",
    choices: [
      "CMS's Transformed Medicaid Statistical Information System, data states report",
      "A Snowflake account edition",
      "A tooth-numbering system",
      "A bank wire format",
    ],
    correctIndex: 0,
    explanation:
      "States submit T-MSIS files covering eligibility, claims, providers, and more. It is the national analytic picture of Medicaid.",
  },
  {
    id: "med-dual",
    category: "medicaid",
    prompt: "A dual-eligible member is someone enrolled in…",
    choices: [
      "Both Medicare and Medicaid",
      "Two state Medicaid programs as a standard benefit",
      "Medicaid and a gym stipend",
      "An MCO and a data warehouse",
    ],
    correctIndex: 0,
    explanation:
      "Medicare is often primary for acute care. Medicaid may cover premiums, cost sharing, or long-term services. The two payers have to be reconciled.",
  },
  {
    id: "med-pmpm",
    category: "medicaid",
    prompt: "PMPM means…",
    choices: [
      "Per member per month",
      "Payment matching process model",
      "Primary Medicaid provider metric",
      "Posted monthly premium movement",
    ],
    correctIndex: 0,
    explanation:
      "Capitation, revenue, and cost are often compared per member per month, so months with different enrollment still line up.",
  },
  {
    id: "med-carc",
    category: "medicaid",
    prompt: "A CARC on a remittance is…",
    choices: [
      "A claim adjustment reason code: why payment differs from the billed amount",
      "A diagnosis code",
      "A provider's NPI",
      "A warehouse credit memo",
    ],
    correctIndex: 0,
    explanation:
      "CARCs are standard codes: patient responsibility, duplicate, not covered, and so on. Remark codes (RARCs) add detail.",
  },
  {
    id: "med-ffs",
    category: "medicaid",
    prompt: "FFS in Medicaid means…",
    choices: [
      "Fee-for-service: a provider is paid for the covered service rendered",
      "File format standard",
      "Federal fiscal summary",
      "Fast file stage",
    ],
    correctIndex: 0,
    explanation:
      "Fee-for-service is the picture next to capitation. Many states still pay some services this way even when most members are in managed care.",
  },
  {
    id: "med-ibnr",
    category: "medicaid",
    prompt: "IBNR is an estimate of…",
    choices: [
      "Claims that have already happened and are not on the books yet",
      "Members who lost eligibility this month",
      "Interest owed on a late capitation payment only",
      "Invoices the state has refused in writing",
    ],
    correctIndex: 0,
    explanation:
      "Incurred but not reported. Finance accrues IBNR so the month includes care that is real and still traveling through a file.",
  },
  {
    id: "med-mlr",
    category: "medicaid",
    prompt: "Medical loss ratio is…",
    choices: [
      "The share of premium revenue spent on medical care and quality",
      "The percentage of claims that fail a file edit",
      "How long a warehouse stayed suspended",
      "The federal match rate for a state",
    ],
    correctIndex: 0,
    explanation:
      "A higher medical loss ratio means more of the premium went to care and quality, and less to administration and margin. Medicaid managed care has its own MLR rules.",
  },
  {
    id: "med-enc",
    category: "medicaid",
    prompt: "An encounter record in managed Medicaid is…",
    choices: [
      "A report of a service a member received, often sent by the plan that paid the provider",
      "The data team's standup",
      "A Snowflake login session",
      "A bank deposit from CMS",
    ],
    correctIndex: 0,
    explanation:
      "Under capitation, the state does not see each provider bill directly. Encounters are how that care becomes data the state can use.",
  },
  {
    id: "med-hipaa",
    category: "medicaid",
    prompt: "HIPAA is a federal law that, among other things,…",
    choices: [
      "Sets national standards for electronic health transactions and for protecting health information",
      "Defines the Snowflake role model",
      "Funds CHIP only from a payroll tax",
      "Replaces state Medicaid programs",
    ],
    correctIndex: 0,
    explanation:
      "The administrative rules are why 837s and 835s have a national shape. The privacy and security rules are why this game has no real member data.",
  },
  {
    id: "med-var",
    category: "medicaid",
    prompt: "In healthcare finance, a variance is…",
    choices: [
      "The difference between two amounts that were supposed to match",
      "A type of provider contract",
      "A rejected enrollment file only",
      "The federal poverty level",
    ],
    correctIndex: 0,
    explanation:
      "A variance can be timing, a missing file, a rate difference, or a true error. Naming it is the work. Zero variance is the bow on the close.",
  },

  // --- SQL, aimed at Snowflake worksheets ---
  {
    id: "sql-select",
    category: "sql",
    prompt: "In a SQL query, SELECT is the clause that…",
    choices: [
      "Chooses which columns or expressions come back",
      "Deletes rows from a table",
      "Creates a warehouse",
      "Grants a role to a user",
    ],
    correctIndex: 0,
    explanation: "SELECT is the read. INSERT, UPDATE, DELETE, and MERGE are how rows change. A warehouse is compute, not a clause.",
  },
  {
    id: "sql-where",
    category: "sql",
    prompt: "WHERE filters rows…",
    choices: [
      "Before grouping and aggregation",
      "Only after the result is already on screen",
      "Inside a GRANT statement",
      "After QUALIFY, as its last step",
    ],
    correctIndex: 0,
    explanation:
      "A query filters with WHERE first, groups, then HAVING. Window functions come later, and Snowflake's QUALIFY filters those. Putting a post-aggregate test in WHERE is a common reason a query will not compile.",
  },
  {
    id: "sql-group",
    category: "sql",
    prompt: "GROUP BY is how you…",
    choices: [
      "Collapse rows that share a key, so an aggregate can run once per group",
      "Sort the final output for the reader",
      "Join two tables on a key",
      "Rename a column in the result",
    ],
    correctIndex: 0,
    explanation:
      "Each column in the SELECT is either in the GROUP BY or wrapped in an aggregate such as SUM or COUNT. ORDER BY is the sort, and it comes later.",
  },
  {
    id: "sql-count",
    category: "sql",
    prompt: "COUNT(member_id) differs from COUNT(*) because COUNT(member_id)…",
    choices: [
      "Skips rows where member_id is NULL",
      "Always returns 1",
      "Counts columns instead of rows",
      "Counts only the distinct warehouses",
    ],
    correctIndex: 0,
    explanation: "COUNT(*) counts rows. COUNT of a column ignores nulls in that column. COUNT(DISTINCT member_id) goes one step further and ignores repeat values too.",
  },
  {
    id: "sql-coalesce",
    category: "sql",
    prompt: "COALESCE(a, b, c) returns…",
    choices: [
      "The first of those values that is not NULL",
      "The sum of a, b, and c",
      "NULL whenever any one of them is NULL",
      "The longest of the three strings",
    ],
    correctIndex: 0,
    explanation: "It is the usual way to fill a missing value with a fallback, for example COALESCE(paid_amount, 0).",
  },
  {
    id: "sql-inner",
    category: "sql",
    prompt: "An INNER JOIN returns…",
    choices: [
      "Only rows that found a match on the join condition",
      "Every row from the left table, matched or not",
      "A renamed copy of one table",
      "Only the rows that failed to match",
    ],
    correctIndex: 0,
    explanation: "Unmatched rows drop out. A LEFT JOIN keeps the unmatched rows from the left table, with nulls on the right. Dropped claim rows make a bad reconciliation.",
  },
  {
    id: "sql-union",
    category: "sql",
    prompt: "UNION ALL differs from UNION because UNION ALL…",
    choices: [
      "Keeps duplicate rows in the combined result",
      "Sorts the output",
      "Removes every duplicate",
      "Can combine only columns of different types",
    ],
    correctIndex: 0,
    explanation: "Plain UNION removes duplicate result rows. UNION ALL keeps them, which is usually what a pipeline wants, and it is cheaper.",
  },
  {
    id: "sql-limit",
    category: "sql",
    prompt: "Which of these caps a Snowflake query at 10 rows?",
    choices: ["LIMIT 10", "HEAD 10", "CAP(10)", "FIRST 10 ROWS ONLY"],
    correctIndex: 0,
    explanation: "A common shape is ORDER BY paid_amount DESC LIMIT 10. The other three are not Snowflake syntax.",
  },
  {
    id: "sql-case",
    category: "sql",
    prompt: "A CASE expression is how you…",
    choices: [
      "Pick a value based on conditions, inside a SELECT or another expression",
      "End the query before it runs",
      "Create a new table",
      "Suspend a warehouse",
    ],
    correctIndex: 0,
    explanation: "CASE WHEN status = 'paid' THEN amount ELSE 0 END is a regular sight in a reconciliation query.",
  },
  {
    id: "sql-cte",
    category: "sql",
    prompt: "A CTE, written with WITH, is…",
    choices: [
      "A named result you can reference later in the same query",
      "A permanent table in the database",
      "A warehouse auto-suspend setting",
      "A role that can see every table",
    ],
    correctIndex: 0,
    explanation: "WITH paid AS (SELECT …) SELECT … FROM paid keeps a long reconciliation readable. The name lasts for that query.",
  },

  // --- Light general knowledge ---
  {
    id: "gen-byte",
    category: "general",
    prompt: "How many bits are in a byte?",
    choices: ["8", "4", "16", "32"],
    correctIndex: 0,
    explanation: "A byte is 8 bits. A kilobyte is about a thousand of those, and a kibibyte is exactly 1,024.",
  },
  {
    id: "gen-www",
    category: "general",
    prompt: "What does WWW stand for?",
    choices: ["World Wide Web", "Western Warehouse Workflow", "Weekly Work Window", "Wired Width Widget"],
    correctIndex: 0,
    explanation: "The World Wide Web is the layer of linked pages on top of the internet. The internet itself is the network underneath.",
  },
  {
    id: "gen-ocean",
    category: "general",
    prompt: "Which ocean is the largest by area?",
    choices: ["Pacific", "Atlantic", "Indian", "Arctic"],
    correctIndex: 0,
    explanation: "The Pacific covers more of the planet than all the land put together. The Arctic is the smallest of the four.",
  },
  {
    id: "gen-hex",
    category: "general",
    prompt: "How many sides does a hexagon have?",
    choices: ["6", "5", "7", "8"],
    correctIndex: 0,
    explanation: "Six sides. An octagon has eight, which is the stop-sign shape. A pentagon has five.",
  },
  {
    id: "gen-dozen",
    category: "general",
    prompt: "A dozen is…",
    choices: ["12", "10", "6", "20"],
    correctIndex: 0,
    explanation: "A dozen is 12. A baker's dozen is 13, the extra one traditionally there so nobody came up short.",
  },
  {
    id: "gen-leap",
    category: "general",
    prompt: "A leap year has how many days?",
    choices: ["366", "365", "364", "367"],
    correctIndex: 0,
    explanation: "February 29 is the extra day. A common year has 365. The usual rule adds a leap day every 4 years, with a few century exceptions.",
  },
  {
    id: "gen-rgb",
    category: "general",
    prompt: "On a screen, the primary colors of light are…",
    choices: ["Red, green, and blue", "Red, yellow, and blue", "Cyan, magenta, and yellow", "Black, white, and gray"],
    correctIndex: 0,
    explanation: "Screens mix red, green, and blue light. Cyan, magenta, and yellow are the primaries for ink on paper.",
  },
  {
    id: "gen-fortnight",
    category: "general",
    prompt: "A fortnight is…",
    choices: ["14 days", "7 days", "10 days", "30 days"],
    correctIndex: 0,
    explanation: "Fourteen nights, which is two weeks. A sprint is often that long too, though the calendar does not require it.",
  },

  // --- Winter holidays, public and light ---
  {
    id: "hol-newyear",
    category: "holiday",
    prompt: "New Year's Day on the modern civil calendar is…",
    choices: ["January 1", "December 25", "The first Monday of January", "February 1"],
    correctIndex: 0,
    explanation: "January 1 starts the civil year. December 31 is New Year's Eve, the night before.",
  },
  {
    id: "hol-ball",
    category: "holiday",
    prompt: "The Times Square ball drop marks…",
    choices: ["The arrival of the new year", "The start of summer", "The opening of the stock exchange", "The first day of school"],
    correctIndex: 0,
    explanation: "The ball begins its descent in the last minute of December 31 and reaches the bottom at midnight.",
  },
  {
    id: "hol-auld",
    category: "holiday",
    prompt: "\"Auld Lang Syne\" is traditionally sung at…",
    choices: ["The new year", "A birthday only", "The first day of spring", "A product launch"],
    correctIndex: 0,
    explanation: "The song uses a poem by Robert Burns. The title is Scots for something like \"old long since\" — for the sake of old times.",
  },
  {
    id: "hol-reindeer",
    category: "holiday",
    prompt: "In the poem \"A Visit from St. Nicholas,\" how many reindeer pull the sleigh?",
    choices: ["8", "9, counting Rudolph", "6", "12"],
    correctIndex: 0,
    explanation:
      "The 1823 poem names eight: Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner, and Blitzen. Rudolph arrived much later, in a 1939 story.",
  },
  {
    id: "hol-solstice",
    category: "holiday",
    prompt: "In the Northern Hemisphere, the December solstice — the start of astronomical winter — falls on or about…",
    choices: ["December 21", "October 31", "March 21", "June 21"],
    correctIndex: 0,
    explanation: "It lands on December 21 or 22. That is the shortest day of the year north of the equator. June 21 is the summer solstice.",
  },
  {
    id: "hol-hanukkah",
    category: "holiday",
    prompt: "Hanukkah, the Jewish festival of lights, lasts…",
    choices: ["8 nights", "1 night", "12 nights", "The whole month of December"],
    correctIndex: 0,
    explanation: "Eight nights, with a candle added each night. The dates move with the Hebrew calendar, so it is not pinned to one civil date.",
  },
  {
    id: "hol-kwanzaa",
    category: "holiday",
    prompt: "Kwanzaa begins on…",
    choices: ["December 26", "January 6", "November 1", "The winter solstice"],
    correctIndex: 0,
    explanation: "Kwanzaa runs from December 26 through January 1. It honors African heritage and seven principles, one for each day.",
  },
  {
    id: "hol-boxing",
    category: "holiday",
    prompt: "Boxing Day, observed in places including the UK and Canada, is…",
    choices: ["December 26", "December 24", "January 2", "The first Friday of December"],
    correctIndex: 0,
    explanation: "It is the day after Christmas. The name is tied to older traditions of boxes of gifts and tips, not to the sport.",
  },
];

export function defaultQuestions() {
  return BANK.map((q) => ({
    id: q.id,
    category: q.category,
    prompt: q.prompt,
    choices: q.choices.slice(),
    correctIndex: q.category === "thisorthat" ? null : q.correctIndex,
    explanation: q.explanation || "",
    enabled: true,
  }));
}
