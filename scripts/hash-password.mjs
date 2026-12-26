import bcrypt from "bcryptjs";
import readline from "node:readline";

const COST = 12;

async function readPasswordFromStdin() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  return new Promise((resolve) => {
    rl.question("Enter password to hash: ", (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const arg = process.argv[2];
  const password = arg ?? (await readPasswordFromStdin());

  if (!password || typeof password !== "string" || password.trim().length === 0) {
    console.error("Error: Password cannot be empty.");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password.trim(), COST);
  const escaped = hash.replace(/\$/g, "\\$");
  console.log("\nFor local .env.local (escape $ for Next.js dotenv-expand):\n");
  console.log(`CASE_STUDY_PASSWORD_HASH="${escaped}"\n`);
  console.log("For hosting provider env vars (e.g. Vercel — unescaped):\n");
  console.log(`CASE_STUDY_PASSWORD_HASH=${hash}\n`);
}

main().catch(() => {
  console.error("Error: Failed to generate password hash.");
  process.exit(1);
});
