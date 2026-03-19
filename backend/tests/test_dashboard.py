from __future__ import annotations


async def test_dashboard_overview(client):
    response = await client.get("/api/v1/dashboard/overview?range=24h")

    assert response.status_code == 200
    payload = response.json()
    assert payload["metrics"]
    assert payload["spotlight_devices"]
    assert payload["live_map"]


async def test_report_export(client):
    response = await client.get("/api/v1/dashboard/reports/export?range=7d")

    assert response.status_code == 200
    assert "device_id,name,fleet" in response.text
