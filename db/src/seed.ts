import { createDatabaseClient } from "./client.js";
import { createRepository } from "./repository.js";

async function main() {
  const client = createDatabaseClient();
  const repo = createRepository(client);
  await repo.seedDemoData();
  repo.close();
  console.log(`Seeded database at ${client.file}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
