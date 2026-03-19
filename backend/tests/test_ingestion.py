from __future__ import annotations

from datetime import UTC, datetime


async def test_ingestion_creates_alerts(client):
    devices = (await client.get("/api/v1/devices")).json()["items"]
    target = next(device for device in devices if device["name"] == "PCC-41")
    now = datetime.now(UTC).isoformat()

    response = await client.post(
        "/api/v1/telemetry",
        json={
            "records": [
                {
                    "device_id": target["id"],
                    "recorded_at": now,
                    "speed_kph": 14.0,
                    "battery_pct": 9.0,
                    "fuel_pct": None,
                    "engine_temp_c": 101.0,
                    "ambient_temp_c": 17.0,
                    "motor_temp_c": 97.0,
                    "engine_rpm": 1400.0,
                    "vibration_mm_s": 8.8,
                    "tire_pressure_psi": 29.5,
                    "voltage_v": 390.0,
                    "current_a": 45.0,
                    "charge_rate_kw": 0.0,
                    "latitude": target["latitude"],
                    "longitude": target["longitude"],
                    "odometer_km": target["odometer_km"] + 2,
                    "runtime_hours": target["runtime_hours"] + 0.1,
                    "signal_strength_dbm": -122.0,
                    "source": "test",
                }
            ]
        },
    )

    assert response.status_code == 202
    result = response.json()
    assert result["alerts_triggered"] >= 1

    alerts = await client.get(f"/api/v1/dashboard/alerts?device_id={target['id']}&status=active")
    payload = alerts.json()
    assert any(alert["rule_type"] == "overheat" for alert in payload)
    assert any(alert["rule_type"] == "low_energy" for alert in payload)
