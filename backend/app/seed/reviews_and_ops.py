from datetime import datetime, timedelta
from typing import Dict, List, Tuple

from sqlmodel import Session, select

from ..models.deal import Inspection
from ..models.ops import OpsReviewCase, OpsSettings
from ..models.property import Property
from ..models.review import Review, ReviewDispute, ReviewPromptState

_GENERAL_REVIEWERS = [
    "u-customer-2",
    "u-customer-4",
    "u-customer-5",
    "u-customer-6",
    "u-customer-7",
    "u-customer-8",
    "u-customer-9",
    "u-customer-10",
]

_POSITIVE_5_COMMENTS = [
    "Punctual arrival and every room matched the listing photos exactly. Title documents were ready for inspection.",
    "Transparent breakdown of agency, legal, and service charges with zero hidden fees. Smooth walkthrough from start to finish.",
    "The estate security protocol and water pressure check went smoothly. Very knowledgeable advisor on neighborhood infrastructure.",
    "Clean compound, working inverter backup tested on site, and clear answers on prepaid metering.",
    "Well-organized inspection. The agent walked us through road drainage, parking allocation, and tenancy terms clearly.",
    "Impressive natural light and ventilation in all bedrooms. Photos and floor measurements were spot on.",
    "Loved how straightforward the viewing was-no time wasted and accurate details on annual service charge coverage.",
    "Verified survey plan and deed copies were shared immediately after the tour. Highly professional experience.",
    "Quiet street with interlocked access right up to the gate. Everything advertised in the summary was present.",
    "Great responsiveness before and after the inspection. Made comparing nearby options very easy.",
]

_POSITIVE_4_COMMENTS = [
    "Good overall property condition and accurate gallery photos. Minor touch-up painting promised before move-in.",
    "Solid value for the district. Road access is paved and security at the estate gate was thorough.",
    "Helpful tour with clear answers on borehole filtration and generator hours. Slight 10-minute wait at the gate.",
    "Spacious living area and fitted kitchen cabinets. Service charge breakdown was explained well.",
    "Clean bedrooms and decent parking space. Negotiable payment schedule discussed openly.",
    "Accurate floor layout and quiet neighborhood. Would have liked brighter hallway lighting, otherwise great.",
    "Good water supply and prepaid meter already installed. Agent followed up promptly with fee summary.",
    "Well-maintained block with tidy common areas. Good option for long-term residential stay.",
]

_NEUTRAL_3_COMMENTS = [
    "Property matches the photos, though the access road gets busy during evening rush hour.",
    "Decent interior finishing, but the caution fee and annual service charge felt slightly steep for the area.",
    "Viewing happened as scheduled, though the caretaker took a while to open the meter room for inspection.",
    "Rooms are clean and airy, yet parking is tight if a household has more than two cars.",
    "Fair price point for the district, though minor plumbing maintenance is needed in the guest bathroom.",
]

_LOW_2_COMMENTS = [
    "Agent arrived 40 minutes late and did not have the updated service charge schedule ready during the viewing.",
    "Interior photos looked brighter than the actual apartment; living room needs repainting before handover.",
    "Power backup hours were shorter than stated on the call, and total initial fees were higher than expected.",
    "Building exterior is fine, but the kitchen fittings and AC points need noticeable repairs.",
]

_LOW_1_COMMENTS = [
    "Viewing started over an hour late and key details about the estate levy were omitted until after arrival.",
    "Listing listed two parking bays, yet only one cramped slot was actually available for the unit.",
]

_HELD_SAMPLES: List[Tuple[int, str, str]] = [
    (2, "Call me directly on +234 803 555 0199 to bypass agency fees.", "Please remove personal phone numbers or email addresses from your review."),
    (1, "Check out cheaper deals at https://cheap-lagos-deals.example.com instead.", "External links or promotional URLs are not permitted in reviews."),
    (1, "Total scammer wasted my entire afternoon at the gate!", "Contains abusive or defamatory language that violates community guidelines."),
    (3, "aaaaaaaaaaaaaaaaaaaa", "Review text appears to be repetitive spam."),
    (2, "Email my broker at deals@example.ng for faster inspection.", "Please remove personal phone numbers or email addresses from your review."),
    (1, "Visit www.unverified-rentals.ng for better flats in this estate.", "External links or promotional URLs are not permitted in reviews."),
]

_PENDING_MODERATION_COMMENTS = [
    "Clean apartment in a quiet close, though the caretaker only allowed a 15-minute walkthrough.",
    "Just finished viewing today-good water pressure and spacious kitchen, awaiting landlord confirmation on paint.",
    "Solid structure and dry compound; title scan was shown on tablet during inspection.",
    "Helpful walkthrough of the block, prepaid meter confirmed and security gate is manned 24/7.",
    "Fair rental price for the street. Parking bay fits one SUV comfortably.",
    "Accurate listing overall; inverter battery bank will need servicing before handover.",
    "Smooth video walkthrough with clear view of all rooms and estate entrance.",
    "Good natural ventilation and clean bathrooms; awaiting final service charge breakdown.",
    "Nice starter flat close to main transit corridor, minimal street noise.",
    "Well-kept compound and responsive host throughout the scheduling process.",
]

_POSITIVE_TAGS = [
    "Punctual",
    "Accurate listing",
    "Clear pricing",
    "Knowledgeable agent",
    "Smooth viewing",
    "Responsive",
]

_LOW_TAGS = [
    "Delayed viewing",
    "Fee mismatch",
    "Needs maintenance",
]


def _pick_tags(rating: int, idx: int) -> List[str]:
    if rating >= 4:
        t1 = _POSITIVE_TAGS[idx % len(_POSITIVE_TAGS)]
        t2 = _POSITIVE_TAGS[(idx + 2) % len(_POSITIVE_TAGS)]
        return [t1] if t1 == t2 else [t1, t2]
    if rating == 3:
        return [_POSITIVE_TAGS[idx % len(_POSITIVE_TAGS)], _LOW_TAGS[idx % len(_LOW_TAGS)]]
    return [_LOW_TAGS[idx % len(_LOW_TAGS)], _LOW_TAGS[(idx + 1) % len(_LOW_TAGS)]]


def _pick_comment(rating: int, idx: int) -> str:
    if rating == 5:
        return _POSITIVE_5_COMMENTS[idx % len(_POSITIVE_5_COMMENTS)]
    if rating == 4:
        return _POSITIVE_4_COMMENTS[idx % len(_POSITIVE_4_COMMENTS)]
    if rating == 3:
        return _NEUTRAL_3_COMMENTS[idx % len(_NEUTRAL_3_COMMENTS)]
    if rating == 2:
        return _LOW_2_COMMENTS[idx % len(_LOW_2_COMMENTS)]
    return _LOW_1_COMMENTS[idx % len(_LOW_1_COMMENTS)]


def seed_reviews_and_ops(session: Session, now: datetime) -> Dict[str, int]:
    """Idempotently seed OpsSettings, ~240 verified reviews, completed inspections, disputes, and ops cases."""
    counts = {
        "ops_settings": 0,
        "inspections": 0,
        "reviews": 0,
        "prompts": 0,
        "disputes": 0,
        "ops_cases": 0,
    }

    if not session.get(OpsSettings, "default"):
        session.add(
            OpsSettings(
                id="default",
                cancellation_threshold_count=3,
                cancellation_window_days=30,
                low_rating_threshold=3.2,
                low_rating_min_reviews=3,
                updated_at=now - timedelta(days=30),
            )
        )
        counts["ops_settings"] += 1

    live_props = session.exec(
        select(Property)
        .where(Property.status.in_(["published", "reserved"]))
        .order_by(Property.id.asc())
    ).all()
    if not live_props:
        return counts

    # Build a deterministic target list of ~240 review assignments across ~120+ distinct properties
    # 1) All 8 published anchor properties get 3 reviews each (24 reviews)
    # 2) Separate u-agent-6 properties to guarantee enough published low-rated reviews for low_rating_trend
    # 3) Spread remaining reviews across ~115+ catalog properties covering all 7 states and all 6 price tiers
    anchor_props = [p for p in live_props if not p.id.startswith("prop-cat-")]
    cat_props = [p for p in live_props if p.id.startswith("prop-cat-")]
    agent6_props = [p for p in cat_props if p.agent_id == "u-agent-6"]
    other_cat_props = [p for p in cat_props if p.agent_id != "u-agent-6"]

    # Select ~114 distinct catalog properties spread evenly across all 7 states and all agents
    selected_cat: List[Property] = list(agent6_props)
    selected_ids = {p.id for p in selected_cat}

    by_state: Dict[str, List[Property]] = {}
    for p in other_cat_props:
        by_state.setdefault(p.state, []).append(p)

    # Round-robin across states so all 7 states (including Rivers, Oyo, Ogun, Enugu, Kano) get broad review coverage
    state_iters = {st: iter(plist) for st, plist in sorted(by_state.items())}
    while len(selected_cat) < 114 and state_iters:
        exhausted: List[str] = []
        for st, it in state_iters.items():
            if len(selected_cat) >= 114:
                break
            nxt = next(it, None)
            if nxt is None:
                exhausted.append(st)
            elif nxt.id not in selected_ids:
                selected_cat.append(nxt)
                selected_ids.add(nxt.id)
        for st in exhausted:
            state_iters.pop(st, None)

    assignments: List[Tuple[Property, int]] = []
    # 3 reviews per anchor property -> 24 reviews
    for p in anchor_props:
        for _ in range(3):
            assignments.append((p, 0))
    # 2 reviews for each of first 100 selected catalog props + 1 review for remaining -> ~216 reviews
    for idx, p in enumerate(selected_cat):
        reps = 2 if idx < 102 else 1
        for _ in range(reps):
            assignments.append((p, idx))

    assignments = assignments[:240]

    # Moderation plan for the 240 reviews:
    # - indices 0..219 (220): published
    # - indices 220..229 (10): pending_moderation
    # - indices 230..235 (6): held (auto-flagged)
    # - indices 236..239 (4): removed
    dispute_targets: Dict[str, str] = {}
    agent6_published_ratings: List[int] = []

    for idx, (prop, _) in enumerate(assignments, start=1):
        rev_id = f"rev-seed-{idx:03d}"
        insp_id = f"insp-seed-{idx:03d}"
        rp_id = f"rp-seed-{idx:03d}"

        agent_id = prop.agent_id or prop.landlord_id or prop.created_by_id
        # Reviewer invariant: u-customer-11 ONLY on Independence Layout; never u-customer-1, u-customer-3, u-customer-12..15
        if prop.area == "Independence Layout" and idx % 2 == 0:
            reviewer_id = "u-customer-11"
        else:
            reviewer_id = _GENERAL_REVIEWERS[(idx - 1) % len(_GENERAL_REVIEWERS)]

        days_ago = 2 + ((idx * 2) % 75)
        created_at = now - timedelta(days=days_ago)

        if idx <= 220:
            mod_status = "published"
            auto_flag = None
            mod_notes = "Verified viewing confirmed."
            mod_by = "u-admin-1"
            mod_at = created_at + timedelta(hours=6)
            if agent_id == "u-agent-6":
                rating = [1, 2, 2, 3, 2, 3, 1, 2, 3, 2][len(agent6_published_ratings) % 10]
                agent6_published_ratings.append(rating)
            elif agent_id == "u-agent-5" and idx % 17 == 0:
                rating = 3
            else:
                rating = [5, 5, 4, 5, 4, 5, 4, 5, 4, 3][idx % 10]
            comment = _pick_comment(rating, idx)
        elif idx <= 230:
            mod_status = "pending_moderation"
            auto_flag = None
            mod_notes = ""
            mod_by = None
            mod_at = None
            rating = [5, 4, 4, 3, 5][(idx - 221) % 5]
            comment = _PENDING_MODERATION_COMMENTS[(idx - 221) % len(_PENDING_MODERATION_COMMENTS)]
        elif idx <= 236:
            mod_status = "held"
            rating, comment, auto_flag = _HELD_SAMPLES[(idx - 231) % len(_HELD_SAMPLES)]
            mod_notes = ""
            mod_by = None
            mod_at = None
        else:
            mod_status = "removed"
            rating = 1
            comment = "Off-topic promotional comment removed by Ops."
            auto_flag = "External links or promotional URLs are not permitted in reviews."
            mod_notes = "Removed during moderation sweep."
            mod_by = "u-admin-1"
            mod_at = created_at + timedelta(hours=12)

        if not session.get(Inspection, insp_id):
            session.add(
                Inspection(
                    id=insp_id,
                    property_id=prop.id,
                    customer_id=reviewer_id,
                    host_id=agent_id,
                    scheduled_at=created_at - timedelta(days=1),
                    mode="in_person" if idx % 4 != 0 else "video_call",
                    status="completed",
                    notes="Verified viewing completed.",
                    created_at=created_at - timedelta(days=3),
                )
            )
            counts["inspections"] += 1

        if not session.get(Review, rev_id):
            session.add(
                Review(
                    id=rev_id,
                    property_id=prop.id,
                    agent_id=agent_id,
                    customer_id=reviewer_id,
                    inspection_id=insp_id,
                    transaction_id=None,
                    rating=rating,
                    tags=_pick_tags(rating, idx),
                    comment=comment,
                    moderation_status=mod_status,
                    auto_flag_reason=auto_flag,
                    moderation_notes=mod_notes,
                    moderated_by_id=mod_by,
                    moderated_at=mod_at,
                    created_at=created_at,
                    updated_at=mod_at or created_at,
                )
            )
            counts["reviews"] += 1

        if not session.get(ReviewPromptState, rp_id):
            session.add(
                ReviewPromptState(
                    id=rp_id,
                    user_id=reviewer_id,
                    property_id=prop.id,
                    agent_id=agent_id,
                    inspection_id=insp_id,
                    trigger_type="after_viewing",
                    dismiss_count=0,
                    completed_at=created_at,
                    created_at=created_at - timedelta(hours=12),
                )
            )
            counts["prompts"] += 1

        if mod_status == "published":
            if agent_id == "u-agent-5" and rating <= 3 and "agent5" not in dispute_targets:
                dispute_targets["agent5"] = rev_id
            elif agent_id == "u-agent-6" and rating <= 2 and "agent6" not in dispute_targets:
                dispute_targets["agent6"] = rev_id
            elif agent_id == "u-agent-4" and rating <= 4 and "agent4" not in dispute_targets:
                dispute_targets["agent4"] = rev_id

    # Fallback dispute target lookup if any agent key wasn't captured during first pass
    if "agent5" not in dispute_targets or "agent6" not in dispute_targets or "agent4" not in dispute_targets:
        session.flush()
        for aid, key in [("u-agent-5", "agent5"), ("u-agent-6", "agent6"), ("u-agent-4", "agent4")]:
            if key not in dispute_targets:
                row = session.exec(
                    select(Review).where(Review.agent_id == aid, Review.moderation_status == "published")
                ).first()
                if row:
                    dispute_targets[key] = row.id

    dispute_specs = [
        (
            "disp-seed-001",
            "ops-seed-disp-001",
            dispute_targets.get("agent5"),
            "u-agent-5",
            "Customer arrived during road repairs outside the estate; access delay was temporary.",
            "open",
            None,
            "",
            None,
        ),
        (
            "disp-seed-002",
            "ops-seed-disp-002",
            dispute_targets.get("agent6"),
            "u-agent-6",
            "Fee breakdown was shared on WhatsApp prior to the physical inspection.",
            "open",
            None,
            "",
            None,
        ),
        (
            "disp-seed-003",
            "ops-seed-disp-003",
            dispute_targets.get("agent4"),
            "u-agent-4",
            "Caretaker delay was resolved within 10 minutes of arrival.",
            "kept",
            "keep_review",
            "Verified customer feedback accurately reflects the viewing experience.",
            "u-admin-1",
        ),
    ]

    for disp_id, ops_id, target_rev_id, aid, reason, d_status, ops_outcome, res_notes, res_by in dispute_specs:
        if not target_rev_id:
            continue
        if not session.get(ReviewDispute, disp_id):
            session.add(
                ReviewDispute(
                    id=disp_id,
                    review_id=target_rev_id,
                    agent_id=aid,
                    reason=reason,
                    status=d_status,
                    resolution_notes=res_notes,
                    resolved_by_id=res_by,
                    created_at=now - timedelta(days=3),
                    resolved_at=(now - timedelta(days=1)) if d_status != "open" else None,
                )
            )
            counts["disputes"] += 1

        if not session.get(OpsReviewCase, ops_id):
            session.add(
                OpsReviewCase(
                    id=ops_id,
                    agent_id=aid,
                    trigger_type="review_dispute",
                    status="open" if d_status == "open" else "resolved",
                    related_entity_id=disp_id,
                    summary=f"Agent disputed verified review {target_rev_id}: {reason}",
                    outcome=ops_outcome,
                    resolution_notes=res_notes,
                    reviewed_by_id=res_by,
                    created_at=now - timedelta(days=3),
                    resolved_at=(now - timedelta(days=1)) if d_status != "open" else None,
                )
            )
            counts["ops_cases"] += 1

    # Low-rating trend OpsReviewCase for u-agent-6
    if not session.get(OpsReviewCase, "ops-seed-low-rating-1"):
        avg_val = (
            sum(agent6_published_ratings) / len(agent6_published_ratings)
            if agent6_published_ratings
            else 2.2
        )
        cnt_val = len(agent6_published_ratings) or 8
        session.add(
            OpsReviewCase(
                id="ops-seed-low-rating-1",
                agent_id="u-agent-6",
                trigger_type="low_rating_trend",
                status="open",
                summary=(
                    f"Agent average rating dropped to {avg_val:.2f}/5 across "
                    f"{cnt_val} verified reviews (threshold: 3.2)."
                ),
                created_at=now - timedelta(days=2),
            )
        )
        counts["ops_cases"] += 1

    # 2 open pending review prompts for u-customer-4 & u-customer-5 (never u-customer-1)
    yaba_prop = next((p for p in cat_props if p.area == "Yaba"), cat_props[0])
    gwarinpa_prop = next((p for p in cat_props if p.area == "Gwarinpa"), cat_props[0])
    open_prompts = [
        ("insp-open-1", "rp-open-1", "u-customer-4", yaba_prop),
        ("insp-open-2", "rp-open-2", "u-customer-5", gwarinpa_prop),
    ]
    for insp_id, rp_id, uid, target_prop in open_prompts:
        host_id = target_prop.agent_id or target_prop.landlord_id or target_prop.created_by_id
        if not session.get(Inspection, insp_id):
            session.add(
                Inspection(
                    id=insp_id,
                    property_id=target_prop.id,
                    customer_id=uid,
                    host_id=host_id,
                    scheduled_at=now - timedelta(days=1),
                    mode="in_person",
                    status="completed",
                    notes="Completed viewing awaiting customer rating.",
                    created_at=now - timedelta(days=3),
                )
            )
            counts["inspections"] += 1
        if not session.get(ReviewPromptState, rp_id):
            session.add(
                ReviewPromptState(
                    id=rp_id,
                    user_id=uid,
                    property_id=target_prop.id,
                    agent_id=host_id,
                    inspection_id=insp_id,
                    trigger_type="after_viewing",
                    dismiss_count=0,
                    created_at=now - timedelta(hours=18),
                )
            )
            counts["prompts"] += 1

    return counts
