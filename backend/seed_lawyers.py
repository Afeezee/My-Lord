"""Seed the directory with REAL, official Nigerian legal-aid organisations.

These are public-facing institutions whose contact details are officially
published so that members of the public can reach them for help. Contact
details were sourced from the organisations' official websites/listings
(June 2026). Always verify current details before relying on them.

Running this script DELETES any existing directory entries (including the old
fictional sample lawyers) and replaces them with these verified organisations.

Run from the backend/ folder:
    python seed_lawyers.py
"""
from database import SessionLocal, init_db
from models import Lawyer

# entity_type="organisation" entries are real bodies. nationwide=True means the
# body has offices/branches across the states and should match any state query.
LEGAL_AID_BODIES = [
    {
        "full_name": "Legal Aid Council of Nigeria (LACON)",
        "entity_type": "organisation",
        "nationwide": True,
        "state": "Abuja (FCT)",
        "city": "Garki, Abuja",
        "address": "22 Port Harcourt Crescent, Off Gimbiya Street, Area 11, Garki, Abuja",
        "email": "info@legalaidcouncil.gov.ng",
        "phone": "+234 903 043 6616",
        "website": "https://legalaidcouncil.gov.ng",
        "specialisations": [
            "criminal law",
            "property law",
            "family law",
            "employment law",
            "tenancy",
            "child rights",
            "constitutional",
        ],
        "bio": "Federal government body providing FREE legal aid, advice and representation to indigent Nigerians in criminal, civil and rights matters. Has offices in all 36 states and the FCT.",
        "is_verified": True,
    },
    {
        "full_name": "Nigerian Bar Association (NBA)",
        "entity_type": "organisation",
        "nationwide": True,
        "state": "Abuja (FCT)",
        "city": "Central Business District, Abuja",
        "address": "NBA House, Plot 1101 Muhammadu Buhari Way, Central Business District, Abuja",
        "email": "info@nigerianbar.org.ng",
        "phone": "+234 806 590 1348",
        "website": "https://nigerianbar.org.ng",
        "specialisations": [
            "property law",
            "tenancy",
            "family law",
            "criminal law",
            "employment law",
            "corporate law",
            "consumer rights",
            "cybercrime",
            "child rights",
            "constitutional",
        ],
        "bio": "The umbrella body for legal practitioners in Nigeria, with branches in every state. Can refer members of the public to practising lawyers and runs pro bono / legal aid initiatives.",
        "is_verified": True,
    },
    {
        "full_name": "International Federation of Women Lawyers (FIDA Nigeria)",
        "entity_type": "organisation",
        "nationwide": True,
        "state": "Abuja (FCT)",
        "city": "Garki, Abuja",
        "address": "Block 1, Flat 1, Ankpa Close, Ogun Street, Area 2, Garki, Abuja",
        "email": "",
        "phone": "+234 708 849 6115",
        "website": "https://fida.org.ng",
        "specialisations": ["family law", "child rights", "tenancy", "property law"],
        "bio": "Non-governmental body of women lawyers providing FREE legal representation and counselling for women and children, including family, custody and domestic-violence matters. Has branches in all 36 states.",
        "is_verified": True,
    },
    {
        "full_name": "National Human Rights Commission (NHRC)",
        "entity_type": "organisation",
        "nationwide": True,
        "state": "Abuja (FCT)",
        "city": "Maitama, Abuja",
        "address": "No. 19 Aguiyi Ironsi Street, Maitama, P.M.B. 444 Garki, Abuja",
        "email": "info@nhrc.gov.ng",
        "phone": "+234 800 647 2428 (toll-free)",
        "website": "https://nhrc.gov.ng",
        "specialisations": ["constitutional", "criminal law", "child rights"],
        "bio": "Statutory commission that receives and investigates human-rights complaints free of charge — including unlawful arrest/detention, torture and breaches of fundamental rights. Has offices across the states.",
        "is_verified": True,
    },
    {
        "full_name": "Public Complaints Commission (Nigeria's Ombudsman)",
        "entity_type": "organisation",
        "nationwide": True,
        "state": "Abuja (FCT)",
        "city": "Maitama, Abuja",
        "address": "25 Aguiyi Ironsi Street, Maitama, Abuja",
        "email": "info@pcc.gov.ng",
        "phone": "+234 700 342 5722",
        "website": "https://pcc.gov.ng",
        "specialisations": ["consumer rights", "constitutional", "employment law"],
        "bio": "Nigeria's Ombudsman. Investigates complaints of administrative injustice and maladministration by government bodies and companies, free of charge. Has offices in all states and many LGAs.",
        "is_verified": True,
    },
    {
        "full_name": "Lagos State Office of the Public Defender (OPD)",
        "entity_type": "organisation",
        "nationwide": False,
        "state": "Lagos",
        "city": "Surulere, Lagos",
        "address": "2-8 Iyun Road, Off Funsho Williams Avenue, Surulere, Lagos",
        "email": "info@opdlagosstate.org",
        "phone": "+234 800 006 7352 (toll-free)",
        "website": "https://opd.lagosstate.gov.ng",
        "specialisations": [
            "criminal law",
            "property law",
            "tenancy",
            "family law",
            "employment law",
            "consumer rights",
        ],
        "bio": "Lagos State agency providing FREE legal advice and representation to indigent residents across criminal and civil matters. Offices in Surulere, Ikorodu, Ogba and Epe.",
        "is_verified": True,
    },
    {
        "full_name": "Citizens' Mediation Centre (CMC), Lagos State",
        "entity_type": "organisation",
        "nationwide": False,
        "state": "Lagos",
        "city": "Lagos",
        "address": "Lagos State Ministry of Justice — Citizens' Mediation Centre (multiple Lagos offices)",
        "email": "",
        "phone": "",
        "website": "https://lagosstatemoj.org/cmc/",
        "specialisations": [
            "tenancy",
            "family law",
            "employment law",
            "consumer rights",
            "property law",
        ],
        "bio": "Lagos State Ministry of Justice agency offering FREE, fast mediation of civil disputes (tenancy, family, debt, employment) as an alternative to going to court. Open Mon–Fri, 8am–4pm.",
        "is_verified": True,
    },
]


def seed_if_empty() -> int:
    """Seed the legal-aid bodies only if the table is empty. Used on startup so a
    fresh deployment is functional without wiping any registered lawyers."""
    init_db()
    db = SessionLocal()
    try:
        if db.query(Lawyer).count() > 0:
            return 0
        for data in LEGAL_AID_BODIES:
            db.add(Lawyer(**data))
        db.commit()
        return len(LEGAL_AID_BODIES)
    finally:
        db.close()


def seed():
    init_db()
    db = SessionLocal()
    try:
        # Remove the old fictional sample lawyers (and any prior seed).
        removed = db.query(Lawyer).delete()
        for data in LEGAL_AID_BODIES:
            db.add(Lawyer(**data))
        db.commit()
    finally:
        db.close()
    print(
        f"Directory seeded: removed {removed} old entr(y/ies); "
        f"added {len(LEGAL_AID_BODIES)} verified legal-aid organisations."
    )


if __name__ == "__main__":
    seed()
