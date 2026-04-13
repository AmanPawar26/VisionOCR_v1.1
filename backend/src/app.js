import cors from 'cors'
import express from 'express'
import minicpmRoutes from './routes/minicpm-test.routes.js'
import uploadProcessOcrRoutes from "./routes/upload.process.routes.js"
import schedulerRoutes from "./routes/scheduler.routes.js"
import customPrompt from "./routes/custom.prompt.routes.js"
import invoiceHistoryRoutes from "./routes/invoice.history.routes.js"
import "./db/sqlite.js"

const app = express();
app.use(express.json());
app.use(cors({
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));


app.use("/api/minicpm", minicpmRoutes)
app.use("/api/upload-process", uploadProcessOcrRoutes);
app.use("/api/cron/", schedulerRoutes)
app.use("/api/custom/", customPrompt)
app.use("/api/invoices", invoiceHistoryRoutes)

export default app;