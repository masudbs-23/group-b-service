import cors from "cors";
import express from "express";
import { errorHandler } from "./middleware/errorHandler";
import apiRoutes from "./routes";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "group-web-service",
    version: "1.0.0",
    docs: "REST API under /api/v1",
  });
});

app.use("/api/v1", apiRoutes);

app.use(errorHandler);

export default app;
