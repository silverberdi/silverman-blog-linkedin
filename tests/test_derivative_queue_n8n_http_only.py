"""US-127 guardrail: Flow A remains HTTP-only orchestration."""

from __future__ import annotations

import json
from pathlib import Path


WORKFLOW = Path("n8n/workflows/silverman-blog-linkedin-flow-a-publish.json")


def test_flow_a_has_no_execute_command_and_keeps_worker_steps_http() -> None:
    workflow = json.loads(WORKFLOW.read_text(encoding="utf-8"))
    nodes = workflow.get("nodes", [])
    node_types = {node.get("type") for node in nodes}
    assert "n8n-nodes-base.executeCommand" not in node_types
    http_nodes = [node for node in nodes if node.get("type") == "n8n-nodes-base.httpRequest"]
    assert http_nodes
    urls = json.dumps(http_nodes, sort_keys=True)
    for endpoint in (
        "/health",
        "/process-ready",
        "/publish-blog-post",
        "/generate-linkedin-package",
        "/schedule-linkedin-distribution",
        "/complete-flow-a-ready-path",
    ):
        assert endpoint in urls
