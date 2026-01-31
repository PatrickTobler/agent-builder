#!/usr/bin/env python3
"""Agent Runner — Executes an AI agent with configured MCP servers and skills.

Receives agent configuration via stdin as JSON, assembles the system prompt,
configures MCP servers, calls the Anthropic API, and outputs JSON lines to stdout.

Input (JSON on stdin):
{
  "systemPrompt": "base system prompt",
  "skills": ["skill content 1", "skill content 2"],
  "mcpServers": [{"name": "server1", "type": "stdio", "command": "cmd", "args": "arg1 arg2"}],
  "input": "user message or email body",
  "agentId": "agent-id",
  "executionId": "execution-id"
}

Output (JSON lines on stdout):
{"type": "start", "executionId": "..."}
{"type": "text", "content": "partial response..."}
{"type": "done", "content": "full response", "tokensUsed": 123}
{"type": "error", "message": "error description"}
"""

import sys
import json
import os

def assemble_system_prompt(base_prompt: str, skills: list[str]) -> str:
    """Assemble the full system prompt from base prompt and skills."""
    parts = [base_prompt]
    if skills:
        parts.append("\n\n## Skills\n")
        for skill in skills:
            parts.append(f"\n{skill}\n")
    return "".join(parts)


def build_mcp_config(servers: list[dict]) -> dict:
    """Build MCP server configuration dict from server list."""
    config = {}
    for server in servers:
        name = server["name"]
        if server["type"] == "stdio":
            entry = {"command": server["command"]}
            if server.get("args"):
                entry["args"] = server["args"].split()
            if server.get("envVars"):
                try:
                    entry["env"] = json.loads(server["envVars"])
                except (json.JSONDecodeError, TypeError):
                    pass
        elif server["type"] == "http":
            entry = {"url": server["url"]}
            if server.get("headers"):
                try:
                    entry["headers"] = json.loads(server["headers"])
                except (json.JSONDecodeError, TypeError):
                    pass
        else:
            continue
        config[name] = entry
    return config


def emit(data: dict) -> None:
    """Write a JSON line to stdout and flush."""
    print(json.dumps(data), flush=True)


def run(config: dict) -> None:
    """Execute the agent with the given configuration."""
    execution_id = config.get("executionId", "unknown")
    emit({"type": "start", "executionId": execution_id})

    try:
        import anthropic

        system_prompt = assemble_system_prompt(
            config.get("systemPrompt", ""),
            config.get("skills", []),
        )

        mcp_servers = build_mcp_config(config.get("mcpServers", []))

        client = anthropic.Anthropic()

        # Build messages
        messages = [{"role": "user", "content": config.get("input", "")}]

        # Stream the response
        full_content = ""
        tokens_used = 0

        with client.messages.stream(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            system=system_prompt,
            messages=messages,
        ) as stream:
            for text in stream.text_stream:
                full_content += text
                emit({"type": "text", "content": text})

        response = stream.get_final_message()
        tokens_used = (response.usage.input_tokens or 0) + (response.usage.output_tokens or 0)

        emit({
            "type": "done",
            "content": full_content,
            "tokensUsed": tokens_used,
        })

    except Exception as e:
        emit({"type": "error", "message": str(e)})
        sys.exit(1)


def main() -> None:
    """Entry point: read config from stdin and run the agent."""
    try:
        raw = sys.stdin.read()
        config = json.loads(raw)
    except json.JSONDecodeError as e:
        emit({"type": "error", "message": f"Invalid JSON input: {e}"})
        sys.exit(1)

    run(config)


if __name__ == "__main__":
    main()
