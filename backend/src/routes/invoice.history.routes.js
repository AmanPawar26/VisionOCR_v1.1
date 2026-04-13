import express from "express";
import {
  listInvoices,
  getInvoice,
  patchInvoice,
  deleteInvoice,
  getInvoiceFile,
} from "../controller/invoice.history.controller.js";

const router = express.Router();

router.get("/", listInvoices);
router.get("/:id/file", getInvoiceFile);
router.get("/:id", getInvoice);
router.patch("/:id", patchInvoice);
router.delete("/:id", deleteInvoice);

export default router;
