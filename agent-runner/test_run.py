#!/usr/bin/env python3
"""Tests for agent-runner/run.py"""

import json
import subprocess
import sys
import os
import unittest

# Add the agent-runner directory to path
sys.path.insert(0, os.path.dirname(__file__))

from run import assemble_system_prompt, build_mcp_config


class TestAssembleSystemPrompt(unittest.TestCase):
    def test_base_prompt_only(self):
        result = assemble_system_prompt("You are helpful.", [])
        self.assertEqual(result, "You are helpful.")

    def test_with_skills(self):
        result = assemble_system_prompt("Base prompt.", ["Skill A content", "Skill B content"])
        self.assertIn("Base prompt.", result)
        self.assertIn("Skill A content", result)
        self.assertIn("Skill B content", result)
        self.assertIn("## Skills", result)

    def test_empty_prompt_with_skills(self):
        result = assemble_system_prompt("", ["Skill content"])
        self.assertIn("Skill content", result)

    def test_empty_everything(self):
        result = assemble_system_prompt("", [])
        self.assertEqual(result, "")


class TestBuildMcpConfig(unittest.TestCase):
    def test_stdio_server(self):
        servers = [{"name": "filesystem", "type": "stdio", "command": "npx", "args": "-y @modelcontextprotocol/server-filesystem /tmp"}]
        result = build_mcp_config(servers)
        self.assertEqual(result["filesystem"]["command"], "npx")
        self.assertEqual(result["filesystem"]["args"], ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"])

    def test_http_server(self):
        servers = [{"name": "api-server", "type": "http", "url": "https://example.com/mcp"}]
        result = build_mcp_config(servers)
        self.assertEqual(result["api-server"]["url"], "https://example.com/mcp")

    def test_http_server_with_headers(self):
        servers = [{"name": "auth-server", "type": "http", "url": "https://example.com/mcp", "headers": '{"Authorization": "Bearer token"}'}]
        result = build_mcp_config(servers)
        self.assertEqual(result["auth-server"]["headers"]["Authorization"], "Bearer token")

    def test_stdio_server_with_env_vars(self):
        servers = [{"name": "env-server", "type": "stdio", "command": "node", "envVars": '{"API_KEY": "secret"}'}]
        result = build_mcp_config(servers)
        self.assertEqual(result["env-server"]["env"]["API_KEY"], "secret")

    def test_multiple_servers(self):
        servers = [
            {"name": "s1", "type": "stdio", "command": "cmd1"},
            {"name": "s2", "type": "http", "url": "https://example.com"},
        ]
        result = build_mcp_config(servers)
        self.assertIn("s1", result)
        self.assertIn("s2", result)

    def test_empty_servers(self):
        result = build_mcp_config([])
        self.assertEqual(result, {})

    def test_unknown_type_skipped(self):
        servers = [{"name": "unknown", "type": "grpc", "url": "something"}]
        result = build_mcp_config(servers)
        self.assertEqual(result, {})

    def test_no_args(self):
        servers = [{"name": "simple", "type": "stdio", "command": "echo"}]
        result = build_mcp_config(servers)
        self.assertNotIn("args", result["simple"])

    def test_invalid_env_json(self):
        servers = [{"name": "bad-env", "type": "stdio", "command": "cmd", "envVars": "not-json"}]
        result = build_mcp_config(servers)
        self.assertNotIn("env", result["bad-env"])


class TestJsonLineOutput(unittest.TestCase):
    """Test the CLI interface by running run.py as a subprocess with invalid config."""

    def test_invalid_json_input(self):
        result = subprocess.run(
            [sys.executable, os.path.join(os.path.dirname(__file__), "run.py")],
            input="not json",
            capture_output=True,
            text=True,
            timeout=10,
        )
        self.assertNotEqual(result.returncode, 0)
        output = result.stdout.strip()
        line = json.loads(output)
        self.assertEqual(line["type"], "error")
        self.assertIn("Invalid JSON", line["message"])

    def test_json_line_format(self):
        """Verify that output is valid JSON lines."""
        # This will fail because there's no ANTHROPIC_API_KEY, but we can verify the start + error format
        config = json.dumps({
            "systemPrompt": "Test",
            "skills": [],
            "mcpServers": [],
            "input": "Hello",
            "executionId": "test-123",
        })
        result = subprocess.run(
            [sys.executable, os.path.join(os.path.dirname(__file__), "run.py")],
            input=config,
            capture_output=True,
            text=True,
            timeout=10,
            env={**os.environ, "ANTHROPIC_API_KEY": ""},
        )
        lines = result.stdout.strip().split("\n")
        self.assertTrue(len(lines) >= 1)
        # First line should be start
        start_line = json.loads(lines[0])
        self.assertEqual(start_line["type"], "start")
        self.assertEqual(start_line["executionId"], "test-123")


if __name__ == "__main__":
    unittest.main()
