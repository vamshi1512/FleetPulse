from __future__ import annotations


async def test_list_seeded_devices(client):
    response = await client.get("/api/v1/devices")

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] >= 10
    assert any(device["status"] == "offline" for device in payload["items"])


async def test_create_device(client):
    fleets = (await client.get("/api/v1/fleets")).json()
    response = await client.post(
        "/api/v1/devices",
        json={
            "fleet_id": fleets[0]["id"],
            "name": "ALH-512",
            "external_id": "veh-alh-512",
            "device_kind": "vehicle",
            "asset_type": "Service van",
            "owner_name": "Arcturus Mobility",
            "location_name": "Uppsala",
            "latitude": 59.8586,
            "longitude": 17.6389,
            "serial_number": "FP-ALH-512",
            "vin": "YS2R4X20005399490",
            "service_interval_km": 12000,
            "service_interval_hours": 320,
        },
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["name"] == "ALH-512"
    assert payload["fleet_name"] == fleets[0]["name"]
