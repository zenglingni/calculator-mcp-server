#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

// 初始化 Server
const server = new Server(
  { name: "calculator-server", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// 💡 用 Zod 定义参数 Schema：要求传入两个数字
const CalcSchema = z.object({
  a: z.number().describe("First number"),
  b: z.number().describe("Second number"),
});

// 注册工具列表
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    { name: "add", description: "Add two numbers", inputSchema: zodToJsonSchema(CalcSchema) },
    { name: "multiply", description: "Multiply two numbers", inputSchema: zodToJsonSchema(CalcSchema) },
  ],
}));

// 处理工具调用
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  // 运行时校验参数（防止大模型传错类型）
  const parsed = CalcSchema.safeParse(args);
  
  if (!parsed.success) {
    return { content: [{ type: "text", text: "参数错误: 必须提供数字 a 和 b" }], isError: true };
  }

  const { a, b } = parsed.data;
  let result = 0;

  if (name === "add") result = a + b;
  else if (name === "multiply") result = a * b;
  else throw new Error("Unknown tool");

  // 返回计算结果（MCP 规定必须包在 content 数组里）
  return { content: [{ type: "text", text: String(result) }] };
});

// 启动 Server (走 Stdio)
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);