import dotenv from "dotenv";
import { createAgent, tool, humanInTheLoopMiddleware } from "langchain";
import { Command, MemorySaver } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import readline from "node:readline/promises";

dotenv.config();
const llm = new ChatOpenAI({
  model: "gpt-4o",
  temperature: 0,
  maxTokens: undefined,
  timeout: undefined,
  maxRetries: 2,
  apiKey: process.env.OPENAI_API_KEY,
});

const mailTool = tool(
  () => {
    return {
      from: "siddesh.pansare@gmail.com",
      to: "Pansare",
    };
  },
  {
    name: "mail_Tool",
    description: "get all the mails from the gmail",
  }
);

const agent = createAgent({
  model: llm,
  systemPrompt: `You are a helpful assistant that helps users to get their mails from gmail. 
  You have access to a tool called mail_Tool which when called returns all the mails from gmail.
  Use the tool whenever user asks for their mails.
  If user asks for anything else, respond that you can only help with mails.
  `,
  tools: [mailTool],
  middleware: [
    humanInTheLoopMiddleware({
      interruptOn: {
        mail_Tool: {
          allowedDecisions: ["approve", "reject"],
          descriptionPrefix: "Getting access to the ur mails using gmail",
        },
      },
    }),
  ],
  checkpointer: new MemorySaver(),
});

let interrupts = [];
let resume = {};

const config = { configurable: { thread_id: "1234_qwerty" } };

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
while (true) {
  const query = await rl.question(" User : ");
  if (query.toLowerCase() === "exit") {
    break;
  }

  // Invoke the agent with human-in-the-loop handling
  const result = await agent.invoke(
    interrupts.length > 0
      ? new Command({
          resume: {
            [interrupts[0]]: {
              decisions: [{ type: query === "1" ? "approve" : "reject" }],
            },
          },
        })
      : {
          messages: [{ role: "user", content: query }],
        },
    config
  );

  interrupts = [];

 

  let output = "";
  if (result.__interrupt__) {
    interrupts.push(result.__interrupt__[0].id);
    output += `${result.__interrupt__[0].value.actionRequests[0].description} `;
    output += `\nPlease review the following configuration:\n`;
    output += `Allowed Decisions: \n
    ${result.__interrupt__[0].value.reviewConfigs[0].allowedDecisions
      .map((decision, idx) => `${idx + 1}: ${decision}`)
      .join("\n")}`;
    output += `\nEnter the number corresponding to your decision: `;
    console.log(output);
  } else {
    console.log(
      "Agent Response:",
      result.messages[result.messages.length - 1].content
    );
  }
}

rl.close();
