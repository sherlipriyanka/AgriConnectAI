"""Unit tests for AgriConnect AI platform health and discovery routes."""


def test_index_route(client):
    """Test that the root route returns platform metadata and 200 OK."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.get_json()
    assert data is not None
    assert data["platform"] == "AgriConnect AI"
    assert data["status"] == "online"
    assert "documentation" in data


def test_health_check_endpoint(client):
    """Test that /api/health returns ok status and valid timestamp."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.get_json()
    assert data is not None
    assert data["status"] == "ok"
    assert "AgriConnect AI" in data["service"]
    assert "timestamp" in data


def test_version_endpoint(client):
    """Test that /api/version returns correct version information."""
    response = client.get("/api/version")
    assert response.status_code == 200
    data = response.get_json()
    assert data is not None
    assert data["platform"] == "AgriConnect AI"
    assert data["version"] == "1.0.0"


def test_not_found_returns_json_error(client):
    """Test that requesting an undefined route returns 404 JSON with an error message."""
    response = client.get("/api/non-existent-endpoint")
    assert response.status_code == 404
    data = response.get_json()
    assert data is not None
    assert "error" in data
    assert data["error"] == "Not Found"
    assert "message" in data
