from pathlib import Path
import tempfile
import unittest

from fastapi.testclient import TestClient
from sqlmodel import SQLModel, Session, create_engine

from app.database import get_session
from app.main import app
from app.seed import DEMO_PASSWORD, seed_data


class RealEstatePlatformTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp_dir = tempfile.TemporaryDirectory()
        db_path = Path(self.tmp_dir.name) / "test.db"
        self.engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False},
        )
        SQLModel.metadata.create_all(self.engine)
        with Session(self.engine) as session:
            seed_data(session)

        def override_session():
            with Session(self.engine) as session:
                yield session

        app.dependency_overrides[get_session] = override_session
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()
        self.engine.dispose()
        self.tmp_dir.cleanup()

    def _login(self, email: str) -> dict:
        res = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": DEMO_PASSWORD},
        )
        self.assertEqual(res.status_code, 200, res.text)
        return res.json()

    def test_rbac_config_and_registration_guards(self) -> None:
        rbac = self.client.get("/api/auth/rbac")
        self.assertEqual(rbac.status_code, 200)
        roles = {r["key"] for r in rbac.json()["roles"]}
        self.assertEqual(roles, {"admin", "landlord", "agent", "customer"})

        # Admin self-registration must be rejected
        bad_reg = self.client.post(
            "/api/auth/register",
            json={
                "name": "Fake Admin",
                "email": "fakeadmin@urbanova.ng",
                "password": "password123",
                "role": "admin",
            },
        )
        self.assertEqual(bad_reg.status_code, 422)

        # Agent self-registration succeeds
        good_reg = self.client.post(
            "/api/auth/register",
            json={
                "name": "Kemi Adeyemi",
                "email": "kemi@lagosrealty.ng",
                "phone": "+2348012345678",
                "password": "password123",
                "role": "agent",
                "agency_name": "Lagos Realty",
            },
        )
        self.assertEqual(good_reg.status_code, 201)
        self.assertEqual(good_reg.json()["user"]["role"], "agent")
        self.assertIn("properties.create_draft", good_reg.json()["user"]["permissions"])

    def test_review_pipeline_and_reapproval_on_edit(self) -> None:
        agent_auth = self._login("agent@urbanova.ng")
        admin_auth = self._login("admin@urbanova.ng")
        customer_auth = self._login("customer@urbanova.ng")

        agent_headers = {"Authorization": f"Bearer {agent_auth['token']}"}
        admin_headers = {"Authorization": f"Bearer {admin_auth['token']}"}
        cust_headers = {"Authorization": f"Bearer {customer_auth['token']}"}

        # Customer cannot create drafts
        forbid = self.client.post(
            "/api/properties",
            headers=cust_headers,
            json={
                "title": "Illegal Customer Draft",
                "price_ngn": 50000000,
                "state": "Lagos",
                "city": "Lagos Island & Eti-Osa",
            },
        )
        self.assertEqual(forbid.status_code, 403)

        # Agent creates draft -> hidden from public marketplace
        create_res = self.client.post(
            "/api/properties",
            headers=agent_headers,
            json={
                "title": "Oniru Monolith Penthouse",
                "summary": "Sea-facing penthouse",
                "description": "Private terrace",
                "listing_type": "buy",
                "property_type": "penthouse",
                "price_ngn": 420000000,
                "rent_period": "one_time",
                "state": "Lagos",
                "city": "Lagos Island & Eti-Osa",
                "area": "Oniru",
                "bedrooms": 4,
                "bathrooms": 4,
                "title_document_type": "c_of_o",
                "landlord_id": "u-landlord-1",
                "submit_for_review": False,
            },
        )
        self.assertEqual(create_res.status_code, 201)
        prop_id = create_res.json()["id"]
        self.assertEqual(create_res.json()["status"], "draft")

        public_ids = {p["id"] for p in self.client.get("/api/properties").json()}
        self.assertNotIn(prop_id, public_ids)

        # Submit for review -> still hidden from public marketplace
        sub_res = self.client.post(f"/api/properties/{prop_id}/submit", headers=agent_headers)
        self.assertEqual(sub_res.status_code, 200)
        self.assertEqual(sub_res.json()["status"], "pending_review")

        public_ids = {p["id"] for p in self.client.get("/api/properties").json()}
        self.assertNotIn(prop_id, public_ids)

        # Agent cannot approve own listing
        agent_approve = self.client.post(
            f"/api/properties/{prop_id}/review",
            headers=agent_headers,
            json={"decision": "approve", "notes": "Self approve"},
        )
        self.assertEqual(agent_approve.status_code, 403)

        # Admin approves -> now visible publicly with verified title
        admin_approve = self.client.post(
            f"/api/properties/{prop_id}/review",
            headers=admin_headers,
            json={"decision": "approve", "notes": "C of O verified", "title_verified": True},
        )
        self.assertEqual(admin_approve.status_code, 200)
        self.assertEqual(admin_approve.json()["status"], "published")
        self.assertTrue(admin_approve.json()["title_verified"])

        public_ids = {p["id"] for p in self.client.get("/api/properties").json()}
        self.assertIn(prop_id, public_ids)

        # Agent edits published listing -> automatically moves back to pending_review!
        edit_res = self.client.patch(
            f"/api/properties/{prop_id}",
            headers=agent_headers,
            json={"price_ngn": 435000000},
        )
        self.assertEqual(edit_res.status_code, 200)
        self.assertEqual(edit_res.json()["status"], "pending_review")

        public_ids = {p["id"] for p in self.client.get("/api/properties").json()}
        self.assertNotIn(prop_id, public_ids)

    def test_offer_to_admin_buyer_ledger_flow(self) -> None:
        cust_headers = {"Authorization": f"Bearer {self._login('customer@urbanova.ng')['token']}"}
        agent_headers = {"Authorization": f"Bearer {self._login('agent@urbanova.ng')['token']}"}
        admin_headers = {"Authorization": f"Bearer {self._login('admin@urbanova.ng')['token']}"}

        # Customer places offer on published Ikoyi villa
        offer_res = self.client.post(
            "/api/offers",
            headers=cust_headers,
            json={
                "property_id": "prop-ikoyi-1",
                "deal_type": "purchase",
                "offered_amount_ngn": 670000000,
                "message": "Ready for closing.",
            },
        )
        self.assertEqual(offer_res.status_code, 201)
        offer_id = offer_res.json()["id"]

        # Agent marks offline payment pending admin verification
        paid_res = self.client.patch(
            f"/api/offers/{offer_id}/status",
            headers=agent_headers,
            json={
                "status": "payment_pending_verification",
                "payment_reference_note": "ZENITH-991822",
            },
        )
        self.assertEqual(paid_res.status_code, 200)
        self.assertEqual(paid_res.json()["status"], "payment_pending_verification")

        # Agent cannot finalize into Buyer Ledger
        agent_finalize = self.client.post(
            f"/api/transactions/confirm-offer/{offer_id}",
            headers=agent_headers,
            json={"payment_method": "bank_transfer", "payment_reference": "ZENITH-991822"},
        )
        self.assertEqual(agent_finalize.status_code, 403)

        # Admin confirms -> written to Buyer Ledger & property marked sold
        confirm_res = self.client.post(
            f"/api/transactions/confirm-offer/{offer_id}",
            headers=admin_headers,
            json={"payment_method": "bank_transfer", "payment_reference": "ZENITH-991822"},
        )
        self.assertEqual(confirm_res.status_code, 201)
        txn = confirm_res.json()
        self.assertEqual(txn["buyer"]["email"], "customer@urbanova.ng")
        self.assertEqual(txn["property"]["id"], "prop-ikoyi-1")

        # Verify in Admin Buyer Ledger
        ledger = self.client.get("/api/transactions", headers=admin_headers).json()
        self.assertTrue(any(t["id"] == txn["id"] for t in ledger))

        # Property status is now sold
        prop_detail = self.client.get("/api/properties/prop-ikoyi-1").json()
        self.assertEqual(prop_detail["status"], "sold")

    def test_file_upload_endpoint(self) -> None:
        agent_headers = {"Authorization": f"Bearer {self._login('agent@urbanova.ng')['token']}"}
        res = self.client.post(
            "/api/uploads",
            headers=agent_headers,
            files={"file": ("sample.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["url"].startswith("/uploads/"))


if __name__ == "__main__":
    unittest.main()
