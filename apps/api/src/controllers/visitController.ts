import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { checkIn } from "../services/visitService.js";
import { submitVisitReport, getVisitReportPdfData, renderVisitReportHtml } from "../services/visitReportService.js";
import { env } from "../config/env.js";

export async function checkInHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const visit = await checkIn(req.body, req.user);
  res.status(201).json({ success: true, data: { visit } });
}

export async function visitReportHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const { id } = req.params as { id: string };
  const result = await submitVisitReport(id, req.body, req.user);
  res.status(200).json({ success: true, data: result });
}

export async function visitReportPdfHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const { id } = req.params as { id: string };
  const data = await getVisitReportPdfData(id, req.user);
  const html = renderVisitReportHtml(data);
  const asDownload = String((req.query as any)?.download || "") === "1" || String((req.query as any)?.download || "").toLowerCase() === "true";
  const filename = `VisitReport_${id}.pdf`;

  // Lazy import so API can still boot without puppeteer installed in some envs.
// @ts-ignore
  let puppeteer: any;
  try {
    puppeteer = (await import("puppeteer")).default ?? (await import("puppeteer"));
  } catch {
    // Fallback: return printable HTML when puppeteer isn't available.
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (asDownload) res.setHeader("Content-Disposition", `attachment; filename="VisitReport_${id}.html"`);
    res.status(200).send(html);
    return;
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "12mm", right: "12mm" } });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `${asDownload ? "attachment" : "inline"}; filename="${filename}"`);
    res.status(200).send(pdf);
  } finally {
    await browser.close();
  }
  void env; // keep import used if lint rules tighten
}
