import { createApp } from "./app.js";

async function main() {
  const { app } = await createApp();
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => {
    console.log(`api listening on ${port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
