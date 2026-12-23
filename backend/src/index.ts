import "./env";
import { app } from "./app";

const port = Number(process.env.PORT) || 3001;

app.listen(port, () => {
  console.log(`FlowForge API listening on http://localhost:${port}`);
});

const workerUrl = process.env.WORKER_URL?.replace(/\/+$/, "");
const WORKER_PING_INTERVAL_MS = 10 * 60 * 1000;

async function pingWorker() {
  if (!workerUrl) return;
  try {
    const response = await fetch(`${workerUrl}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) {
      console.error(`Notification worker health check returned ${response.status}.`);
    }
  } catch (error) {
    console.error("Unable to reach notification worker:", error);
  }
}

if (workerUrl) {
  pingWorker();
  setInterval(pingWorker, WORKER_PING_INTERVAL_MS);
}
