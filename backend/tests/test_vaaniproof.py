def _login(client, email: str, password: str = "VaaniDemo#2026") -> dict:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_extraction_multilingual_and_honesty(client):
    headers = _login(client, "customer@vaaniproof.demo")

    # English water pump example
    r1 = client.post(
        "/api/extract",
        json={"transcript": "Repair my water pump for 1500 rupees and complete it by Friday.", "language": "en"},
        headers=headers,
    )
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["service_title"] == "Water pump repair"
    assert d1["amount_inr"] == 1500.0
    assert d1["deadline_text"] == "Friday"
    assert d1["extraction_mode"] == "deterministic_fallback"
    assert d1["customer_name"] is None
    assert d1["provider_name"] is None
    assert "customer_name" in d1["uncertain_fields"]
    assert "provider_name" in d1["uncertain_fields"]

    # Hindi extraction example
    r_hi = client.post(
        "/api/extract",
        json={"transcript": "बिजली की मरम्मत 1200 रुपये में शुक्रवार तक पूरी करनी है।", "language": "hi"},
        headers=headers,
    )
    assert r_hi.status_code == 200
    d_hi = r_hi.json()
    assert d_hi["service_title"] == "Electrical repair"
    assert d_hi["amount_inr"] == 1200.0
    assert "Friday" in d_hi["deadline_text"]

    # Tamil extraction example
    r_ta = client.post(
        "/api/extract",
        json={"transcript": "மின்சார பழுது 1200 ரூபாய் வெள்ளிக்கிழமைக்குள் முடிக்க வேண்டும்.", "language": "ta"},
        headers=headers,
    )
    assert r_ta.status_code == 200
    d_ta = r_ta.json()
    assert d_ta["service_title"] == "Electrical repair"
    assert d_ta["amount_inr"] == 1200.0
    assert "Friday" in d_ta["deadline_text"]

    # Missing amount must be flagged, never invented
    r2 = client.post(
        "/api/extract",
        json={"transcript": "Check my electrical switchboard tomorrow", "language": "en"},
        headers=headers,
    )
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["amount_inr"] is None
    assert "amount_inr" in d2["uncertain_fields"]


def test_full_two_party_agreement_lifecycle_and_receipt_pdf(client):
    customer_headers = _login(client, "customer@vaaniproof.demo")
    electrician_headers = _login(client, "electrician@vaaniproof.demo")
    plumber_headers = _login(client, "plumber@vaaniproof.demo")

    # 1. Create agreement as draft first
    create_resp = client.post(
        "/api/agreements",
        json={
            "service_title": "Electrical repair",
            "amount_inr": 1200,
            "deadline_text": "Friday",
            "description": "Inspect living room MCB tripped circuit and replace faulty socket.",
            "responsibilities": "Electrician supplies standard insulation tape; modular socket billed at actuals.",
            "raw_transcript": "Electrical repair for 1200 rupees, complete by Friday.",
            "uncertain_fields": [],
            "extraction_mode": "deterministic_fallback",
            "customer_name": "Ananya Sharma",
            "customer_email": "customer@vaaniproof.demo",
            "provider_name": "Karthik Nair",
            "provider_email": "electrician@vaaniproof.demo",
            "language": "en",
            "reviewed_acknowledged": False,
            "send_for_confirmation": False,
        },
        headers=customer_headers,
    )
    assert create_resp.status_code == 201, create_resp.text
    agreement = create_resp.json()
    ag_id = agreement["id"]
    assert agreement["status"] == "draft"
    assert agreement["current_version"] == 1

    # Guardrail: Third-party user (plumber) cannot access this agreement
    unauth_get = client.get(f"/api/agreements/{ag_id}", headers=plumber_headers)
    assert unauth_get.status_code == 403

    # 2. Guardrail: Cannot send for confirmation without reviewed_acknowledged = True
    bad_send = client.post(
        f"/api/agreements/{ag_id}/send",
        json={"reviewed_acknowledged": False},
        headers=customer_headers,
    )
    assert bad_send.status_code == 400

    # 3. Send for confirmation properly
    send_resp = client.post(
        f"/api/agreements/{ag_id}/send",
        json={"reviewed_acknowledged": True},
        headers=customer_headers,
    )
    assert send_resp.status_code == 200
    assert send_resp.json()["status"] == "awaiting_first_confirmation"

    # 4. Customer confirms independently
    cust_confirm = client.post(f"/api/agreements/{ag_id}/confirm", headers=customer_headers)
    assert cust_confirm.status_code == 200
    after_cust = cust_confirm.json()
    assert after_cust["status"] == "awaiting_second_confirmation"
    assert after_cust["customer_confirmed_current_version"] is True
    assert after_cust["provider_confirmed_current_version"] is False

    # 5. Guardrail: Customer CANNOT confirm twice or confirm on behalf of electrician
    double_confirm = client.post(f"/api/agreements/{ag_id}/confirm", headers=customer_headers)
    assert double_confirm.status_code == 409

    # Guardrail: Third-party user CANNOT confirm
    third_party_confirm = client.post(f"/api/agreements/{ag_id}/confirm", headers=plumber_headers)
    assert third_party_confirm.status_code == 403

    # 6. Receipt is NOT available until both confirm
    early_receipt = client.get(f"/api/agreements/{ag_id}/receipt", headers=customer_headers)
    assert early_receipt.status_code == 400

    # 7. Electrician signs in independently and confirms
    elec_confirm = client.post(f"/api/agreements/{ag_id}/confirm", headers=electrician_headers)
    assert elec_confirm.status_code == 200
    after_elec = elec_confirm.json()
    assert after_elec["status"] == "confirmed_by_both"
    assert after_elec["customer_confirmed_current_version"] is True
    assert after_elec["provider_confirmed_current_version"] is True

    # 8. Receipt JSON & PDF generation succeed
    receipt_resp = client.get(f"/api/agreements/{ag_id}/receipt", headers=customer_headers)
    assert receipt_resp.status_code == 200
    receipt = receipt_resp.json()
    assert receipt["amount_inr"] == 1200.0
    assert receipt["version_number"] == 1
    assert "not a legal certification" in receipt["legal_disclaimer"].lower()

    pdf_resp = client.get(f"/api/agreements/{ag_id}/receipt.pdf", headers=electrician_headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF")

    # 9. Public shareable receipt works
    public_resp = client.get(f"/api/public/receipts/{receipt['share_token']}")
    assert public_resp.status_code == 200
    assert public_resp.json()["agreement_code"] == receipt["agreement_code"]

    # 10. Editing a confirmed agreement MUST create Version 2 and require BOTH confirmations again
    edit_resp = client.put(
        f"/api/agreements/{ag_id}",
        json={
            "service_title": "Electrical repair + MCB upgrade",
            "amount_inr": 1450,
            "deadline_text": "Saturday",
            "description": "Updated scope to include 32A MCB replacement.",
            "responsibilities": "Electrician supplies 32A MCB.",
            "customer_name": "Ananya Sharma",
            "customer_email": "customer@vaaniproof.demo",
            "provider_name": "Karthik Nair",
            "provider_email": "electrician@vaaniproof.demo",
            "language": "en",
            "reviewed_acknowledged": True,
            "change_summary": "Added 32A MCB replacement",
        },
        headers=customer_headers,
    )
    assert edit_resp.status_code == 200
    edited = edit_resp.json()
    assert edited["current_version"] == 2
    assert edited["status"] == "draft"
    assert edited["customer_confirmed_current_version"] is False
    assert edited["provider_confirmed_current_version"] is False


def test_correction_request_flow(client):
    customer_headers = _login(client, "customer@vaaniproof.demo")
    electrician_headers = _login(client, "electrician@vaaniproof.demo")

    create_resp = client.post(
        "/api/agreements",
        json={
            "service_title": "Switchboard installation",
            "amount_inr": 900,
            "deadline_text": "Thursday",
            "description": "Install 4-switch modular board.",
            "responsibilities": "Customer supplies modular plate.",
            "customer_name": "Ananya Sharma",
            "customer_email": "customer@vaaniproof.demo",
            "provider_name": "Karthik Nair",
            "provider_email": "electrician@vaaniproof.demo",
            "language": "en",
            "reviewed_acknowledged": True,
            "send_for_confirmation": True,
        },
        headers=customer_headers,
    )
    ag_id = create_resp.json()["id"]

    corr_resp = client.post(
        f"/api/agreements/{ag_id}/request-correction",
        json={"note": "Please include ₹150 for concealed wiring box."},
        headers=electrician_headers,
    )
    assert corr_resp.status_code == 200
    data = corr_resp.json()
    assert data["status"] == "correction_requested"
    assert "₹150" in data["correction_note"]


def test_registration_auto_linking_and_settings(client):
    customer_headers = _login(client, "customer@vaaniproof.demo")

    # Create agreement addressed to an unregistered carpenter email
    create_resp = client.post(
        "/api/agreements",
        json={
            "service_title": "Main door hinge repair",
            "amount_inr": 800,
            "deadline_text": "Monday",
            "description": "Align teakwood door and tighten 3 brass hinges.",
            "responsibilities": "Carpenter brings screws.",
            "customer_name": "Ananya Sharma",
            "customer_email": "customer@vaaniproof.demo",
            "provider_name": "Suresh Carpenter",
            "provider_email": "suresh.carpenter@example.com",
            "language": "en",
            "reviewed_acknowledged": True,
            "send_for_confirmation": True,
        },
        headers=customer_headers,
    )
    assert create_resp.status_code == 201
    ag_id = create_resp.json()["id"]

    # Carpenter registers later with that email -> automatically linked & able to confirm
    reg_resp = client.post(
        "/api/auth/register",
        json={
            "email": "suresh.carpenter@example.com",
            "full_name": "Suresh Carpenter",
            "password": "CarpenterPass#2026",
            "role_title": "Carpenter",
            "preferred_language": "hi",
        },
    )
    assert reg_resp.status_code == 201
    carpenter_headers = {"Authorization": f"Bearer {reg_resp.json()['access_token']}"}

    listed = client.get("/api/agreements", headers=carpenter_headers)
    assert listed.status_code == 200
    assert any(item["id"] == ag_id for item in listed.json())

    # Update settings and verify persistence
    settings_resp = client.patch(
        "/api/auth/settings",
        json={"accessibility_text_size": "large", "preferred_language": "ta"},
        headers=carpenter_headers,
    )
    assert settings_resp.status_code == 200
    assert settings_resp.json()["accessibility_text_size"] == "large"
    assert settings_resp.json()["preferred_language"] == "ta"
