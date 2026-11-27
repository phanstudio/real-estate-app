from datetime import date, datetime, timedelta

from sqlmodel import Session, select

from .models.models import ChatChannel, ChatMessage, Employee, Post, Project, Region, Task
from .security import hash_password

DEMO_PASSWORD = "roster2026"

REGIONS = [
    {"id": "lagos", "name": "Lagos", "code": "LOS", "country": "Nigeria", "timezone": "Africa/Lagos", "lead_id": "e01"},
    {"id": "nairobi", "name": "Nairobi", "code": "NBO", "country": "Kenya", "timezone": "Africa/Nairobi", "lead_id": "e05"},
    {"id": "cairo", "name": "Cairo", "code": "CAI", "country": "Egypt", "timezone": "Africa/Cairo", "lead_id": "e08"},
    {"id": "london", "name": "London", "code": "LON", "country": "United Kingdom", "timezone": "Europe/London", "lead_id": "e10"},
    {"id": "berlin", "name": "Berlin", "code": "BER", "country": "Germany", "timezone": "Europe/Berlin", "lead_id": "e12"},
    {"id": "singapore", "name": "Singapore", "code": "SIN", "country": "Singapore", "timezone": "Asia/Singapore", "lead_id": "e14"},
]

# access_role: super_admin | admin | manager | employee - separate from the
# free-text job title in `role`.
EMPLOYEES = [
    {"id": "e01", "name": "Adaeze Nwosu", "email": "adaeze.nwosu@roster.io", "role": "Engineering Manager", "access_role": "super_admin", "assignment": "Project Atlas - Payments Migration", "region_id": "lagos", "status": "active", "stack": ["TypeScript", "Node.js", "AWS"], "joined_date": date(2021, 3, 14)},
    {"id": "e02", "name": "Tunde Bakare", "email": "tunde.bakare@roster.io", "role": "Backend Engineer", "access_role": "employee", "assignment": "Project Atlas - Payments Migration", "region_id": "lagos", "status": "deployed", "stack": ["Python", "FastAPI", "PostgreSQL"], "joined_date": date(2022, 6, 2)},
    {"id": "e03", "name": "Chioma Eze", "email": "chioma.eze@roster.io", "role": "Product Designer", "access_role": "employee", "assignment": "Client: Meridian Bank", "region_id": "lagos", "status": "active", "stack": ["Figma", "Design Systems"], "joined_date": date(2023, 1, 9)},
    {"id": "e04", "name": "Femi Okoro", "email": "femi.okoro@roster.io", "role": "DevOps Engineer", "access_role": "employee", "assignment": "Internal Platform Revamp", "region_id": "lagos", "status": "on_leave", "stack": ["Kubernetes", "Terraform", "AWS"], "joined_date": date(2020, 11, 23)},
    {"id": "e05", "name": "Wanjiru Kamau", "email": "wanjiru.kamau@roster.io", "role": "Engineering Manager", "access_role": "manager", "assignment": "Client: Meridian Bank", "region_id": "nairobi", "status": "active", "stack": ["Go", "gRPC", "Redis"], "joined_date": date(2021, 8, 30)},
    {"id": "e06", "name": "Otieno Odhiambo", "email": "otieno.odhiambo@roster.io", "role": "Site Reliability Engineer", "access_role": "employee", "assignment": "Internal Platform Revamp", "region_id": "nairobi", "status": "active", "stack": ["Go", "Kubernetes", "Prometheus"], "joined_date": date(2022, 2, 17)},
    {"id": "e07", "name": "Amina Yusuf", "email": "amina.yusuf@roster.io", "role": "Data Analyst", "access_role": "employee", "assignment": "Client: Northwind Retail", "region_id": "nairobi", "status": "deployed", "stack": ["Python", "SQL", "dbt"], "joined_date": date(2023, 5, 11)},
    {"id": "e08", "name": "Youssef Hassan", "email": "youssef.hassan@roster.io", "role": "Solutions Architect", "access_role": "admin", "assignment": "Client: Northwind Retail", "region_id": "cairo", "status": "active", "stack": ["AWS", "Terraform", "Java"], "joined_date": date(2019, 9, 4)},
    {"id": "e09", "name": "Mariam Farouk", "email": "mariam.farouk@roster.io", "role": "QA Engineer", "access_role": "employee", "assignment": "Project Atlas - Payments Migration", "region_id": "cairo", "status": "active", "stack": ["Playwright", "TypeScript"], "joined_date": date(2023, 10, 16)},
    {"id": "e10", "name": "Oliver Bennett", "email": "oliver.bennett@roster.io", "role": "Frontend Engineer", "access_role": "employee", "assignment": "Client: Meridian Bank", "region_id": "london", "status": "active", "stack": ["React", "TypeScript", "GraphQL"], "joined_date": date(2020, 4, 27)},
    {"id": "e11", "name": "Freya Sørensen", "email": "freya.sorensen@roster.io", "role": "Security Engineer", "access_role": "employee", "assignment": "Internal Platform Revamp", "region_id": "london", "status": "offline", "stack": ["Go", "AWS", "OWASP"], "joined_date": date(2022, 1, 10)},
    {"id": "e12", "name": "Lukas Weber", "email": "lukas.weber@roster.io", "role": "Backend Engineer", "access_role": "employee", "assignment": "Client: Northwind Retail", "region_id": "berlin", "status": "deployed", "stack": ["Python", "FastAPI", "Docker"], "joined_date": date(2021, 12, 5)},
    {"id": "e13", "name": "Greta Hoffmann", "email": "greta.hoffmann@roster.io", "role": "Mobile Engineer", "access_role": "employee", "assignment": "Client: Meridian Bank", "region_id": "berlin", "status": "active", "stack": ["Swift", "Kotlin"], "joined_date": date(2023, 3, 20)},
    {"id": "e14", "name": "Wei Chen", "email": "wei.chen@roster.io", "role": "Engineering Manager", "access_role": "manager", "assignment": "Client: Northwind Retail", "region_id": "singapore", "status": "active", "stack": ["Node.js", "AWS", "GraphQL"], "joined_date": date(2020, 7, 13)},
    {"id": "e15", "name": "Priya Ramachandran", "email": "priya.ramachandran@roster.io", "role": "Support Engineer", "access_role": "employee", "assignment": "Internal Platform Revamp", "region_id": "singapore", "status": "active", "stack": ["Python", "SQL"], "joined_date": date(2024, 2, 19)},
]

PROJECTS = [
    {
        "id": "proj-atlas",
        "name": "Project Atlas - Payments Migration",
        "description": "Migrating the core ledger and payments processing stack onto the new schema ahead of the Q4 volume ramp.",
        "client": None,
        "status": "active",
        "member_ids": ["e01", "e02", "e09"],
    },
    {
        "id": "proj-meridian",
        "name": "Meridian Bank Engagement",
        "description": "Client-facing dashboard rebuild and mobile app polish for Meridian Bank's retail banking product.",
        "client": "Meridian Bank",
        "status": "active",
        "member_ids": ["e03", "e05", "e10", "e13"],
    },
    {
        "id": "proj-platform",
        "name": "Internal Platform Revamp",
        "description": "Modernizing internal infrastructure: Terraform-managed staging, Kubernetes upgrade, and a security remediation pass.",
        "client": None,
        "status": "active",
        "member_ids": ["e04", "e06", "e11", "e15"],
    },
    {
        "id": "proj-northwind",
        "name": "Northwind Retail Engagement",
        "description": "Data warehouse and API gateway work supporting Northwind Retail's e-commerce platform.",
        "client": "Northwind Retail",
        "status": "active",
        "member_ids": ["e07", "e08", "e12", "e14"],
    },
]


def _seed_tasks(today: date) -> list[dict]:
    d = lambda offset: today + timedelta(days=offset)
    return [
        {"id": "t01", "project_id": "proj-atlas", "title": "Migrate ledger service to new schema", "description": "Cut over the ledger service reads/writes to the v2 schema behind a feature flag.", "status": "in_progress", "priority": "high", "assignee_id": "e02", "due_date": d(4)},
        {"id": "t02", "project_id": "proj-atlas", "title": "Load test payment gateway at 3x volume", "description": "Confirm the gateway holds up under projected Q4 peak load.", "status": "completed", "priority": "high", "assignee_id": "e02", "due_date": d(-6)},
        {"id": "t03", "project_id": "proj-atlas", "title": "QA regression pass for payments flow", "description": "Full regression across checkout, refunds, and disputes before code freeze.", "status": "in_progress", "priority": "urgent", "assignee_id": "e09", "due_date": d(2)},
        {"id": "t04", "project_id": "proj-atlas", "title": "Write migration runbook", "description": "Document the cutover steps and rollback plan for on-call.", "status": "todo", "priority": "medium", "assignee_id": "e01", "due_date": d(7)},
        {"id": "t05", "project_id": "proj-atlas", "title": "Sign off code freeze checklist", "description": "Final go/no-go review with the Atlas team.", "status": "todo", "priority": "low", "assignee_id": "e01", "due_date": d(9)},
        {"id": "t06", "project_id": "proj-meridian", "title": "Design new dashboard IA", "description": "Information architecture for the redesigned account overview.", "status": "completed", "priority": "medium", "assignee_id": "e03", "due_date": d(-10)},
        {"id": "t07", "project_id": "proj-meridian", "title": "Build dashboard component hooks", "description": "Wire the new Lantern components into the live account data.", "status": "in_progress", "priority": "high", "assignee_id": "e10", "due_date": d(5)},
        {"id": "t08", "project_id": "proj-meridian", "title": "Mobile app sign-in polish", "description": "Smooth out biometric sign-in edge cases on iOS and Android.", "status": "todo", "priority": "medium", "assignee_id": "e13", "due_date": d(8)},
        {"id": "t09", "project_id": "proj-meridian", "title": "Stakeholder demo prep", "description": "Prepare the walkthrough for Meridian's product steering committee.", "status": "in_progress", "priority": "high", "assignee_id": "e05", "due_date": d(3)},
        {"id": "t10", "project_id": "proj-meridian", "title": "Client UAT feedback triage", "description": "Sort incoming UAT feedback into this sprint vs backlog.", "status": "todo", "priority": "urgent", "assignee_id": "e05", "due_date": d(1)},
        {"id": "t11", "project_id": "proj-platform", "title": "Terraform module for staging cluster", "description": "Reusable module so new environments spin up in under an hour.", "status": "completed", "priority": "medium", "assignee_id": "e04", "due_date": d(-14)},
        {"id": "t12", "project_id": "proj-platform", "title": "SRE on-call runbook rewrite", "description": "Bring the runbook in line with the new alerting setup.", "status": "in_progress", "priority": "medium", "assignee_id": "e06", "due_date": d(6)},
        {"id": "t13", "project_id": "proj-platform", "title": "Security audit remediation", "description": "Close out the findings from last month's external audit.", "status": "todo", "priority": "urgent", "assignee_id": "e11", "due_date": d(2)},
        {"id": "t14", "project_id": "proj-platform", "title": "Support ticket macros refresh", "description": "Update canned responses to match the new platform UI.", "status": "todo", "priority": "low", "assignee_id": "e15", "due_date": d(12)},
        {"id": "t15", "project_id": "proj-platform", "title": "Kubernetes upgrade to 1.31", "description": "Roll the staging cluster forward, then production the following week.", "status": "in_progress", "priority": "high", "assignee_id": "e06", "due_date": d(5)},
        {"id": "t16", "project_id": "proj-northwind", "title": "Data warehouse schema review", "description": "Validate the new star schema against reporting requirements.", "status": "completed", "priority": "medium", "assignee_id": "e07", "due_date": d(-8)},
        {"id": "t17", "project_id": "proj-northwind", "title": "Solutions architecture sign-off", "description": "Final architecture review before the build phase starts.", "status": "completed", "priority": "high", "assignee_id": "e08", "due_date": d(-3)},
        {"id": "t18", "project_id": "proj-northwind", "title": "Docker image hardening", "description": "Trim base images and remove unnecessary packages ahead of the security review.", "status": "in_progress", "priority": "medium", "assignee_id": "e12", "due_date": d(7)},
        {"id": "t19", "project_id": "proj-northwind", "title": "GraphQL gateway rate limiting", "description": "Add per-client rate limits ahead of the Northwind holiday traffic spike.", "status": "todo", "priority": "high", "assignee_id": "e14", "due_date": d(4)},
        {"id": "t20", "project_id": "proj-northwind", "title": "Client onboarding checklist", "description": "Turn the Northwind kickoff steps into a repeatable checklist.", "status": "todo", "priority": "low", "assignee_id": "e08", "due_date": d(15)},
    ]


def _seed_posts(now: datetime) -> list[dict]:
    return [
        {"id": "post00", "author_id": "e01", "content": "Lagos team offsite last Friday - good to get everyone in a room after a heads-down quarter.", "link_url": None, "image_url": "https://picsum.photos/seed/roster-offsite/640/420", "tags": ["team"], "liked_by": ["e02", "e03", "e04", "e09"], "created_at": now - timedelta(days=1, hours=10)},
        {"id": "post01", "author_id": "e04", "content": "Cut our staging environment spin-up time from 45 minutes to under 10 with the new Terraform module. Happy to walk anyone through it.", "link_url": None, "image_url": None, "tags": ["devops"], "liked_by": ["e01", "e06", "e11"], "created_at": now - timedelta(days=1, hours=2)},
        {"id": "post02", "author_id": "e03", "content": "Dropped the new Lantern component tokens today - dark mode contrast should feel a lot more consistent across every client dashboard now.", "link_url": "https://github.com/roster/lantern", "image_url": None, "tags": ["design"], "liked_by": ["e10", "e13"], "created_at": now - timedelta(hours=20)},
        {"id": "post03", "author_id": "e06", "content": "PSA: the SRE runbook has a new incident-severity table. Five minute read, worth it before your next on-call shift.", "link_url": None, "image_url": None, "tags": ["ops", "oncall"], "liked_by": ["e04", "e11", "e15"], "created_at": now - timedelta(hours=14)},
        {"id": "post04", "author_id": "e09", "content": "Reached 92% automated coverage on the payments regression suite this week. Manual QA pass is down from two days to half a day.", "link_url": None, "image_url": None, "tags": ["qa"], "liked_by": ["e01", "e02"], "created_at": now - timedelta(hours=9)},
        {"id": "post05", "author_id": "e14", "content": "Singapore team is hosting a short GraphQL federation session Thursday, open to anyone curious how the new gateway is put together.", "link_url": None, "image_url": None, "tags": ["learning"], "liked_by": ["e07", "e08", "e12"], "created_at": now - timedelta(hours=5)},
        {"id": "post06", "author_id": "e13", "content": "Small win: shaved 400ms off cold start on the Meridian mobile app by lazy-loading the analytics SDK.", "link_url": None, "image_url": None, "tags": ["mobile", "performance"], "liked_by": ["e03", "e10"], "created_at": now - timedelta(hours=2)},
    ]


def seed_data(session: Session) -> None:
    """Populate the database with sample data if it is empty."""
    existing = session.exec(select(Region)).first()
    if existing:
        return

    for r in REGIONS:
        session.add(Region(**r))
    for e in EMPLOYEES:
        session.add(Employee(**e, password_hash=hash_password(DEMO_PASSWORD)))
    for p in PROJECTS:
        session.add(Project(**p))
    for t in _seed_tasks(date.today()):
        session.add(Task(**t))
    for p in _seed_posts(datetime.utcnow()):
        session.add(Post(**p))

    channels = [{"id": "general", "name": "General", "kind": "team"}] + [
        {"id": f"region-{r['id']}", "name": r["name"], "kind": "region"} for r in REGIONS
    ]
    for c in channels:
        session.add(ChatChannel(**c))

    now = datetime.utcnow()
    messages = [
        {"id": "m1", "channel_id": "general", "sender_id": "e01", "content": "Morning - Atlas payments migration is in code freeze from Wednesday, get your PRs in before then.", "sent_at": now - timedelta(hours=3, minutes=10)},
        {"id": "m2", "channel_id": "general", "sender_id": "e08", "content": "Noted. Solutions review for Northwind Retail is booked for Tuesday 2pm CAT.", "sent_at": now - timedelta(hours=2, minutes=55)},
        {"id": "m3", "channel_id": "general", "sender_id": "e14", "content": "Singapore team shipped the GraphQL gateway update overnight, no incidents.", "sent_at": now - timedelta(hours=2, minutes=20)},
        {"id": "m4", "channel_id": "general", "sender_id": "e05", "content": "Nairobi standup notes are in Fieldnotes if anyone wants the SRE follow-ups.", "sent_at": now - timedelta(hours=1, minutes=45)},
        {"id": "m5", "channel_id": "region-lagos", "sender_id": "e02", "content": "Payments service passed load testing at 3x expected volume.", "sent_at": now - timedelta(hours=4)},
        {"id": "m6", "channel_id": "region-lagos", "sender_id": "e03", "content": "New component tokens are in Lantern, pulling them into the Meridian dashboard today.", "sent_at": now - timedelta(hours=3, minutes=40)},
    ]
    for m in messages:
        session.add(ChatMessage(**m))

    session.commit()
