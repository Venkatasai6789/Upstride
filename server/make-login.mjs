// Create or change the portal's sign-in account in .env (only the password's hash is stored).
//   npm run make-login
// Asks for the register number and password. Piped input also works: two lines, register number then password.
import crypto from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { hashPassword } from "./auth.mjs";

const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.env");

function ask(rl, question, hidden) {
  return new Promise((resolve) => {
    if (hidden) {
      const write = rl._writeToOutput.bind(rl);
      rl._writeToOutput = (s) => write(s.startsWith(question) ? s : "");
      rl.question(question, (answer) => {
        rl._writeToOutput = write;
        process.stdout.write("\n");
        resolve(answer);
      });
    } else {
      rl.question(question, resolve);
    }
  });
}

function setKey(text, key, value) {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, "m");
  return re.test(text) ? text.replace(re, line) : `${text.replace(/\n*$/, "\n")}${line}\n`;
}

let user, password, again;
if (process.stdin.isTTY) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  user = (await ask(rl, "Register number (username): ")).trim().toUpperCase();
  password = await ask(rl, "Password: ", true);
  again = await ask(rl, "Password again: ", true);
  rl.close();
} else {
  // Piped: first line register number, second line password.
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  const [first = "", second = ""] = text.split(/\r?\n/);
  user = first.trim().toUpperCase();
  password = again = second;
}

if (!user) throw new Error("Register number is required.");
if (password.length < 6) throw new Error("Use a password of at least 6 characters.");
if (password !== again) throw new Error("The passwords did not match.");

let env = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
env = setKey(env, "UPSTRIDE_LOGIN_USER", user);
env = setKey(env, "UPSTRIDE_LOGIN_PASSWORD_HASH", hashPassword(password));
if (!/^UPSTRIDE_SESSION_SECRET=.+$/m.test(env)) {
  env = setKey(env, "UPSTRIDE_SESSION_SECRET", crypto.randomBytes(32).toString("base64url"));
}
writeFileSync(envPath, env, { mode: 0o600 });
console.log(`Saved sign-in for ${user} in .env. Restart the portal to use it.`);
