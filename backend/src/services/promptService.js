// src/services/promptService.js

export const getPromptByCategory = (category) => {
  const cat = category?.toLowerCase() || "";
  switch (cat) {
    case "real_estate":
    case "real-estate":
      return `
You are an OCR engine specialized in real estate documents.

Your task:
- Extract every visible printed character exactly as printed.
- Focus on property details, owner names, addresses, prices, legal terms, and dates.
- Do NOT summarize or interpret data.
- If any word is unclear, write “[UNREADABLE]”.
- Preserve formatting, punctuation, and structure.
- Output only the transcribed text, nothing else.
`;

    case "invoice":
      return `
Extract all details from this invoice exactly as printed.

First, output human-readable lines using plain text only (no markdown).
Use one label per line in this exact style (only include lines you can read from the document):
Vendor Name:
Vendor Address:
Vendor Phone:
Vendor Email:
Billed To Name:
Billed To Contact:
Billed To Address:
Invoice Number:
Invoice Date:
Due Date:
Currency:
Payment Method:
Notes:

For each line item, use:
Line Item: <description> | Qty: <n> | Unit Price: <amount> | Line Total: <amount>

Then totals:
Subtotal:
Tax Percent:
Discount:
Shipping:
Grand Total:

If a value is not visible on the document, omit that entire line (do not write the label).

After the human-readable section, output EXACTLY one machine-readable block on new lines:
---INTELLIDOC_JSON---
{"vendorName":"","vendorPhone":"","vendorAddress":"","vendorEmail":"","billedName":"","billedContact":"","billedAddress":"","invoiceNumber":"","invoiceDate":"","dueDate":"","currency":"USD","lineItems":[{"description":"","quantity":1,"unitPrice":0,"lineTotal":0}],"subtotal":0,"taxPercent":0,"discount":0,"shipping":0,"grandTotal":0,"paymentMethod":"","notes":""}

Rules for the JSON line:
- Single line of valid JSON after ---INTELLIDOC_JSON---
- Fill strings and numbers from the invoice; use empty string or 0 when unknown
- Dates as YYYY-MM-DD when possible, else as printed
- lineItems: one object per row from the invoice table
- Do not wrap the JSON in backticks or add commentary after it
`;

    default:
      return `
You are an OCR transcription engine, not a summarizer.

Your task:
- Read every visible printed character from the book page image.
- Reproduce it **exactly** as printed.
- Do not interpret, summarize, describe, explain, or add any extra information.
- If a word or character is unclear, write “[UNREADABLE]” instead of guessing.
- Preserve all punctuation, capitalization, and line breaks.
- Preserve all line breaks and paragraph spacing.
- Do NOT invent or include page numbers unless they are visibly printed in the image.
- Do NOT write phrases like “The text says…” — just output the raw text.
- Output only the transcribed text, nothing else.
`;
  }
};
