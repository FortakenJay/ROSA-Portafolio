// Crawlers that collect pages and pictures to train AI models. Rosa's work stays out of training sets.
export const TRAINING_CRAWLERS = [
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "meta-externalagent",
  "cohere-ai",
  "ImagesiftBot",
];

// Crawlers that let ChatGPT, Claude, and Perplexity find and cite the site when someone asks about her.
// They already fall under "*", and are named here so the choice is on record.
export const ANSWER_CRAWLERS = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User"];
