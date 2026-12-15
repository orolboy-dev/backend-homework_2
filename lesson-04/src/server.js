import express from "express";
import { requestContext, requireJson, validatePreview } from "./middleware.js";

const app = express();
const PORT = 3000;

// Global middleware'lar
app.use(requestContext);
app.use(express.json());

// POST /api/previews route (requireJson dan keyin validatePreview ishlaydi)
app.post("/api/previews", requireJson, validatePreview, (req, res) => {
  const preview = res.locals.preview;

  return res.status(200).json({
    message: "Preview muvaffaqiyatli yaratildi",
    data: preview,
  });
});

app.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} da ishga tushdi`);
});