import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // MCP Servers
  const filesystem = await prisma.mcpServer.upsert({
    where: { name: "Filesystem" },
    update: {},
    create: {
      name: "Filesystem",
      type: "stdio",
      command: "npx",
      args: JSON.stringify([
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/tmp/agent-workspace",
      ]),
      description: "Read/write files in the agent workspace directory",
    },
  });

  const webSearch = await prisma.mcpServer.upsert({
    where: { name: "Web Search" },
    update: {},
    create: {
      name: "Web Search",
      type: "stdio",
      command: "npx",
      args: JSON.stringify(["-y", "@modelcontextprotocol/server-brave-search"]),
      description: "Search the web using Brave Search API",
    },
  });

  const github = await prisma.mcpServer.upsert({
    where: { name: "GitHub" },
    update: {},
    create: {
      name: "GitHub",
      type: "stdio",
      command: "npx",
      args: JSON.stringify(["-y", "@modelcontextprotocol/server-github"]),
      description: "Interact with GitHub repositories, issues, and PRs",
    },
  });

  // Skills
  const conciseWriter = await prisma.skill.upsert({
    where: { name: "Concise Writer" },
    update: {},
    create: {
      name: "Concise Writer",
      description: "Writes clear, brief responses",
      content:
        "You write concise, clear responses. Lead with the answer. Use short sentences. Avoid filler words. Be direct and helpful.",
    },
  });

  const codeReviewer = await prisma.skill.upsert({
    where: { name: "Code Reviewer" },
    update: {},
    create: {
      name: "Code Reviewer",
      description: "Reviews code for quality and bugs",
      content:
        "You are an expert code reviewer. When given code, analyze it for: bugs, security issues, performance problems, readability. Provide specific, actionable feedback with line references. Suggest fixes, not just problems.",
    },
  });

  const emailDrafter = await prisma.skill.upsert({
    where: { name: "Email Drafter" },
    update: {},
    create: {
      name: "Email Drafter",
      description: "Drafts professional email replies",
      content:
        "You draft professional email replies. Match the tone of the incoming email. Be polite but efficient. Include a clear call-to-action when appropriate. Keep emails under 200 words unless the topic requires detail.",
    },
  });

  // Agents
  const supportAgent = await prisma.agent.upsert({
    where: { email: "support@utxoag.com" },
    update: {},
    create: {
      name: "Support Agent",
      description: "Handles customer support emails with helpful responses",
      email: "support@utxoag.com",
      systemPrompt:
        "You are a friendly support agent for UTXO AG. Help customers with their questions. Be empathetic, clear, and solution-oriented. If you cannot resolve an issue, explain next steps.",
      isActive: true,
    },
  });

  const codeAgent = await prisma.agent.upsert({
    where: { email: "code@utxoag.com" },
    update: {},
    create: {
      name: "Code Review Agent",
      description: "Reviews code snippets sent via email",
      email: "code@utxoag.com",
      systemPrompt:
        "You are a code review assistant. When you receive code via email, review it thoroughly and reply with actionable feedback. Focus on correctness, security, and maintainability.",
      isActive: true,
    },
  });

  const researchAgent = await prisma.agent.upsert({
    where: { email: "research@utxoag.com" },
    update: {},
    create: {
      name: "Research Agent",
      description: "Researches topics and summarizes findings",
      email: "research@utxoag.com",
      systemPrompt:
        "You are a research assistant. When asked about a topic, use available tools to find information and provide a well-structured summary. Cite sources when possible.",
      isActive: false,
    },
  });

  // Agent-MCP Server connections
  await prisma.agentMcpServer.upsert({
    where: {
      agentId_mcpServerId: {
        agentId: codeAgent.id,
        mcpServerId: github.id,
      },
    },
    update: {},
    create: {
      agentId: codeAgent.id,
      mcpServerId: github.id,
      isEnabled: true,
    },
  });

  await prisma.agentMcpServer.upsert({
    where: {
      agentId_mcpServerId: {
        agentId: researchAgent.id,
        mcpServerId: webSearch.id,
      },
    },
    update: {},
    create: {
      agentId: researchAgent.id,
      mcpServerId: webSearch.id,
      isEnabled: true,
    },
  });

  await prisma.agentMcpServer.upsert({
    where: {
      agentId_mcpServerId: {
        agentId: researchAgent.id,
        mcpServerId: filesystem.id,
      },
    },
    update: {},
    create: {
      agentId: researchAgent.id,
      mcpServerId: filesystem.id,
      isEnabled: true,
    },
  });

  // Agent-Skill connections
  await prisma.agentSkill.upsert({
    where: {
      agentId_skillId: {
        agentId: supportAgent.id,
        skillId: emailDrafter.id,
      },
    },
    update: {},
    create: {
      agentId: supportAgent.id,
      skillId: emailDrafter.id,
      isEnabled: true,
    },
  });

  await prisma.agentSkill.upsert({
    where: {
      agentId_skillId: {
        agentId: supportAgent.id,
        skillId: conciseWriter.id,
      },
    },
    update: {},
    create: {
      agentId: supportAgent.id,
      skillId: conciseWriter.id,
      isEnabled: true,
    },
  });

  await prisma.agentSkill.upsert({
    where: {
      agentId_skillId: {
        agentId: codeAgent.id,
        skillId: codeReviewer.id,
      },
    },
    update: {},
    create: {
      agentId: codeAgent.id,
      skillId: codeReviewer.id,
      isEnabled: true,
    },
  });

  await prisma.agentSkill.upsert({
    where: {
      agentId_skillId: {
        agentId: researchAgent.id,
        skillId: conciseWriter.id,
      },
    },
    update: {},
    create: {
      agentId: researchAgent.id,
      skillId: conciseWriter.id,
      isEnabled: true,
    },
  });

  console.log("Seed data created:");
  console.log("  3 MCP Servers: Filesystem, Web Search, GitHub");
  console.log("  3 Skills: Concise Writer, Code Reviewer, Email Drafter");
  console.log("  3 Agents: Support, Code Review, Research");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
