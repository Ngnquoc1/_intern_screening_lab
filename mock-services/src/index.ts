import cors from "cors";
import express from "express";

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "mock-services" });
});

app.post("/llm/generate", async (req, res) => {
  const { title, modelVariant, slowMode, altResponseShape } = req.body as {
    title?: string;
    modelVariant?: string;
    slowMode?: boolean;
    altResponseShape?: boolean;
  };

  if (slowMode) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  if (altResponseShape) {
    return res.json({
      payload: {
        html: `<p>Legacy content block for ${title ?? "unknown"} via ${modelVariant ?? "legacy"}.</p>`
      },
      model: modelVariant ?? "legacy",
      tokens: 321
    });
  }

  return res.json({
    contentHtml: `<p><strong>${title ?? "Untitled test"}</strong> generated with ${modelVariant ?? "unknown-model"}.</p>`,
    model: modelVariant ?? "unknown-model",
    tokens: 183
  });
});

app.post("/email/send", (req, res) => {
  res.json({
    ok: true,
    preview: req.body.preview ?? null
  });
});

app.post("/analytics/track", (req, res) => {
  res.json({
    ok: true,
    event: req.body.event ?? "unknown"
  });
});

const port = Number(process.env.MOCK_PORT || 4100);
app.listen(port, () => {
  console.log(`mock services listening on ${port}`);
});
