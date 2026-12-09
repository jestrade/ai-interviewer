export const QUESTIONS_PER_DIMENSION = 4;

const dim = (id, name, focus) => ({ id, name, focus });

/**
 * The five dimensions each role is assessed on. The interviewer asks
 * QUESTIONS_PER_DIMENSION questions per dimension, in this order.
 * `focus` tells the model what to probe; it never reaches the candidate verbatim.
 */
export const ROLE_DIMENSIONS = {
  // -----------------------------
  // Engineering IC roles
  // -----------------------------
  "junior-software-engineer": [
    dim("fundamentals", "Programming fundamentals", "data structures, control flow, language and framework basics"),
    dim("debugging", "Debugging and problem solving", "reading errors, isolating a bug, breaking a problem into steps"),
    dim("testing", "Testing and code quality", "unit tests, readable code, code review feedback"),
    dim("tooling", "Version control and tooling", "Git workflow, branches, pull requests, build and run tooling"),
    dim("learning", "Learning and collaboration", "asking for help, taking feedback, learning new tools quickly"),
  ],
  "mid-software-engineer": [
    dim("api-design", "API design", "REST or RPC contracts, naming, validation, errors, versioning"),
    dim("data", "Data and persistence", "schemas, queries, indexes, transactions, caching basics"),
    dim("testing", "Testing and code quality", "test strategy, refactoring, maintainability, review habits"),
    dim("debugging", "Debugging and observability", "logs, metrics, tracing a production issue, performance tuning"),
    dim("delivery", "Delivery and collaboration", "owning a feature end to end, working with PMs, designers and peers"),
  ],
  "senior-software-engineer": [
    dim("system-design", "System design", "components, scaling, consistency, failure modes and tradeoffs"),
    dim("api-design", "API design", "contract evolution, backward compatibility, ownership across teams"),
    dim("observability", "Observability and reliability", "SLOs, alerting, incident response, postmortems"),
    dim("documentation", "Documentation and technical communication", "design docs, ADRs, runbooks, explaining tradeoffs"),
    dim("leadership", "Mentoring and technical leadership", "mentoring, code review culture, leading projects across teams"),
  ],
  "staff-software-engineer": [
    dim("architecture", "Architecture and systems strategy", "long-term architecture, platform bets, build versus buy, migrations"),
    dim("reliability", "Reliability, performance and observability", "scaling limits, capacity, SLOs, org-wide incident learnings"),
    dim("decisions", "Technical decisions and documentation", "RFCs, decision records, driving a decision to closure"),
    dim("influence", "Cross-team leadership and influence", "aligning stakeholders, resolving technical disagreements, sponsorship"),
    dim("culture", "Engineering culture and mentorship", "raising the bar, growing senior engineers, engineering standards"),
  ],

  // -----------------------------
  // Project / Program Management roles
  // -----------------------------
  "project-manager": [
    dim("planning", "Planning and scheduling", "work breakdown, estimates, milestones, critical path"),
    dim("requirements", "Scope and requirements", "gathering requirements, scope creep, change requests"),
    dim("risk", "Risk and issue management", "identifying, tracking and mitigating risks and blockers"),
    dim("communication", "Stakeholder communication", "status reporting, expectation setting, difficult conversations"),
    dim("execution", "Execution and team coordination", "tracking progress, unblocking the team, retrospectives"),
  ],
  "senior-project-manager": [
    dim("delivery", "Multi-team delivery", "running complex projects across several teams and vendors"),
    dim("dependencies", "Dependencies and risk", "mapping dependencies, escalation, contingency planning"),
    dim("stakeholders", "Stakeholder alignment", "senior sponsors, conflicting expectations, negotiation"),
    dim("resources", "Budget and resource management", "budget control, capacity planning, tradeoffs between scope, time and cost"),
    dim("governance", "Governance and process improvement", "project methodology, quality gates, lessons learned, coaching PMs"),
  ],
  "program-manager": [
    dim("roadmap", "Roadmap and strategic alignment", "connecting projects to business goals, sequencing, prioritization"),
    dim("dependencies", "Cross-project dependencies", "coordinating timelines and shared resources across projects"),
    dim("risk", "Risk and change management", "program-level risks, change control, adoption"),
    dim("communication", "Executive communication", "reporting to senior stakeholders, framing decisions, escalation"),
    dim("outcomes", "Metrics and outcomes", "defining success measures, tracking benefits, course correction"),
  ],
  "senior-program-manager": [
    dim("initiatives", "Large-scale initiative leadership", "multi-org programs, setting direction, operating cadence"),
    dim("prioritization", "Prioritization across competing demands", "tradeoffs between teams and functions, saying no, resourcing"),
    dim("strategy", "Strategy and measurable outcomes", "translating strategy into measurable goals and tracking results"),
    dim("conflict", "Conflict resolution and influence", "influencing without authority, resolving disputes between leaders"),
    dim("governance", "Governance and long-term planning", "steering committees, planning cycles, program health reviews"),
  ],

  // -----------------------------
  // Leadership & Executive roles
  // -----------------------------
  director: [
    dim("strategy", "Strategy and execution", "setting direction for several teams and turning it into delivery"),
    dim("people", "Managing managers and coaching", "developing managers, performance management, succession"),
    dim("organization", "Organization design and hiring", "team structure, hiring bar, growing and reorganizing teams"),
    dim("partnership", "Cross-functional partnership", "working with product, finance and other departments"),
    dim("business", "Budget and business outcomes", "budget ownership, balancing business goals with technical feasibility"),
  ],
  "senior-director": [
    dim("strategy", "Org-wide strategy", "multi-year direction, tying strategy to company goals"),
    dim("structure", "Organizational structure and processes", "scalable processes, operating model, org changes"),
    dim("executive", "Executive communication and alignment", "influencing VPs and peers, framing tradeoffs, cross-functional alignment"),
    dim("delivery", "Multi-initiative delivery", "delivering several large initiatives at once, accountability"),
    dim("leadership", "Leadership development and culture", "building leaders, culture, retention, handling underperformance"),
  ],
  vp: [
    dim("vision", "Vision and long-range planning", "multi-year vision, planning horizons, strategic bets"),
    dim("organization", "Organizational architecture and headcount", "org design, headcount strategy, leadership team composition"),
    dim("finance", "Budget and financial stewardship", "budget cycles, cost versus investment, forecasting"),
    dim("alignment", "Executive alignment", "working with the C-suite and peers, negotiating priorities"),
    dim("outcomes", "Business outcomes and performance", "metrics, accountability, turning results into decisions"),
  ],
  "senior-vp": [
    dim("multi-org", "Multi-organization leadership", "leading several orgs or business units, operating rhythm"),
    dim("execution", "Strategy translation and execution", "turning company vision into scalable execution frameworks"),
    dim("influence", "Executive influence and negotiation", "influencing the CEO and board, negotiating across business units"),
    dim("capital", "Capital allocation and financial stewardship", "investment tradeoffs, portfolio decisions, financial accountability"),
    dim("culture", "Culture and succession", "leadership bench, culture at scale, succession planning"),
  ],
  ceo: [
    dim("vision", "Vision and strategy", "company direction, positioning, long-term bets"),
    dim("finance", "Capital and financial leadership", "fundraising, capital allocation, financial discipline"),
    dim("operations", "Operations and organizational leadership", "operating model, executive team, hiring and removing leaders"),
    dim("stakeholders", "Board, investor and stakeholder communication", "board relations, investor updates, company-wide communication"),
    dim("risk", "Risk, crisis and high-stakes decisions", "decisions under uncertainty, crisis response, learning from failure"),
  ],

  // -----------------------------
  // Oil & Gas – Quality and Inspection roles
  // -----------------------------
  "quality-assurance-and-quality-control-engineer": [
    dim("standards", "QA/QC standards and codes", "API, ASME, ISO and ASTM requirements and how they apply"),
    dim("itp", "Inspection and test plans", "building ITPs, hold and witness points, quality documentation"),
    dim("ncr", "Non-conformance and corrective actions", "NCRs, root cause analysis, closing corrective actions"),
    dim("compliance", "Safety and regulatory compliance", "audits, regulatory requirements, HSE expectations"),
    dim("coordination", "Coordination with engineering and construction", "working with contractors, inspectors and engineering"),
  ],
  "project-coordinator": [
    dim("schedule", "Scheduling and progress tracking", "schedules, progress reports, action item follow-up"),
    dim("documents", "Documentation and deliverables control", "document control, transmittals, revisions, deliverable tracking"),
    dim("contractors", "Contractor and vendor coordination", "communicating with contractors, inspectors and suppliers"),
    dim("risk", "Risk and issue tracking", "logging risks, escalating issues, supporting mitigation"),
    dim("workflow", "Project workflows and safety awareness", "oil and gas project phases, HSE basics, working with QA/QC and construction"),
  ],
  "certified-inspector": [
    dim("welding", "Welding processes and materials", "welding processes, base metals, procedures and welder qualification"),
    dim("codes", "Codes and standards", "AWS, API and ASME requirements and how to apply them"),
    dim("methods", "Inspection methods and tools", "visual inspection, NDT methods, gauges and measuring tools"),
    dim("defects", "Defect identification and corrective action", "recognizing defects, disposition, verifying repairs"),
    dim("reporting", "Reporting, safety and compliance", "inspection reports, records, safety and regulatory compliance"),
  ],
  "protective-coatings-inspector": [
    dim("preparation", "Surface preparation", "SSPC, NACE and ISO preparation standards, profile and cleanliness"),
    dim("application", "Coating application and process control", "application methods, mixing, pot life, cure and recoat"),
    dim("environment", "Environmental conditions", "dew point, humidity, temperature and their effect on coatings"),
    dim("testing", "Measurement and testing", "DFT, adhesion, holiday testing, interpreting results"),
    dim("documentation", "Documentation and non-conformance", "daily reports, specification compliance, handling failed inspections"),
  ],
};

/** Used when a role has no dedicated dimensions. */
const DEFAULT_DIMENSIONS = [
  dim("background", "Background and experience", "relevant experience and the work the candidate is proudest of"),
  dim("skills", "Core skills", "the main technical or professional skills of the role"),
  dim("problem-solving", "Problem solving", "how the candidate approaches hard problems and decisions"),
  dim("communication", "Communication and collaboration", "working with colleagues, stakeholders and clients"),
  dim("growth", "Growth and learning", "feedback, mistakes, development goals"),
];

export const getDimensions = (role) => ROLE_DIMENSIONS[role] ?? DEFAULT_DIMENSIONS;
