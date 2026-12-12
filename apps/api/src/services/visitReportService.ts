import type { z } from "zod";
import { Visit, VisitReport, AuditLog, Order, Shop, User } from "../models/index.js";
import { AppError } from "../lib/errors.js";
import type { AuthUser } from "../middleware/auth.js";
import type { visitReportSchema } from "../schemas/visit.js";

type VisitReportInput = z.infer<typeof visitReportSchema>;

export async function submitVisitReport(visitId: string, input: VisitReportInput, actor: AuthUser) {
  if (actor.role !== "agent") throw new AppError("Forbidden", 403, "FORBIDDEN");
  const visit = await Visit.findOne({ _id: visitId, agentId: actor.id });
  if (!visit) throw new AppError("Visit not found", 404, "NOT_FOUND");

  const summary = input.discussionSummary || input.report || "";
  visit.report = summary;
  visit.checkOutAt = input.checkOutAt ? new Date(input.checkOutAt) : (visit.checkOutAt ?? new Date());
  await visit.save();

  const order = await Order.findOne({ visitId: visit._id, agentId: actor.id }).sort({ placedAt: -1 }).select("_id").lean();

  const doc = await VisitReport.findOneAndUpdate(
    { visitId: visit._id },
    {
      $set: {
        visitId: visit._id,
        agentId: visit.agentId,
        shopId: visit.shopId,
        distributorId: visit.distributorId,
        outcome: input.outcome ?? "",
        interestLevel: input.interestLevel ?? "",
        stockStatus: input.stockStatus ?? "",
        competitorActivity: input.competitorActivity ?? "",
        discussionSummary: input.discussionSummary ?? input.report ?? "",
        ownerFeedback: input.ownerFeedback ?? "",
        nextAction: input.nextAction ?? "",
        nextActionDate: input.nextActionDate ? new Date(input.nextActionDate) : null,
        orderId: (order as any)?._id ?? null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: "visit_report_submitted",
    entityType: "Visit",
    entityId: String(visit._id),
    distributorId: visit.distributorId,
    meta: { visitReportId: String(doc._id) },
  });

  return { visit, report: doc };
}

function esc(s: unknown) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function getVisitReportPdfData(visitId: string, actor: AuthUser) {
  if (actor.role === "agent") {
    // agents can view their own; managers/distributors can view scoped
  }
  const visit: any = await Visit.findById(visitId).lean();
  if (!visit) throw new AppError("Visit not found", 404, "NOT_FOUND");
  if (actor.role === "agent" && String(visit.agentId) !== actor.id) throw new AppError("Forbidden", 403, "FORBIDDEN");
  if (actor.role !== "agent" && actor.distributorId && String(visit.distributorId) !== String(actor.distributorId)) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }

  const [report, agent, shop, order] = await Promise.all([
    VisitReport.findOne({ visitId: visit._id }).lean(),
    User.findById(visit.agentId).select("name email phone").lean(),
    Shop.findById(visit.shopId).select("name address").lean(),
    Order.findOne({ visitId: visit._id }).sort({ placedAt: -1 }).lean(),
  ]);

  return { visit, report, agent, shop, order };
}

export function renderVisitReportHtml(data: Awaited<ReturnType<typeof getVisitReportPdfData>>) {
  const { visit, report, agent, shop, order } = data as any;
  const checkIn = visit.checkInAt ? new Date(visit.checkInAt) : null;
  const checkOut = visit.checkOutAt ? new Date(visit.checkOutAt) : null;
  const durationMin = checkIn && checkOut ? Math.max(0, Math.round((checkOut.getTime() - checkIn.getTime()) / 60000)) : null;
  const gps = visit.isMockLocation ? "Flagged (mock location)" : "Verified within 100m geofence";
  const outcome = report?.outcome || "—";
  const interest = report?.interestLevel || "—";
  const stock = report?.stockStatus || "—";
  const competitor = report?.competitorActivity || "—";
  const items = (order?.items || []) as any[];
  const total = order?.totalAmount ?? items.reduce((s: number, it: any) => s + (Number(it.qty)||0)*(Number(it.unitPrice)||0), 0);

  return `<!doctype html><html><head><meta charset="utf-8"/>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;margin:0;padding:32px;background:#fff;}
    .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #16a34a;padding-bottom:16px;margin-bottom:20px;}
    .brand{font-size:22px;font-weight:800;color:#14532d;} .sub{color:#64748b;font-size:12px;margin-top:4px;}
    .badge{display:inline-block;padding:6px 10px;border-radius:999px;background:#dcfce7;color:#166534;font-size:12px;font-weight:700;}
    h2{font-size:14px;margin:22px 0 10px;color:#14532d;text-transform:uppercase;letter-spacing:.04em;}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
    .card{border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;background:#f8fafc;}
    .label{font-size:11px;color:#64748b;margin-bottom:4px;} .value{font-size:13px;color:#0f172a;font-weight:600;}
    .chips{display:flex;flex-wrap:wrap;gap:8px;} .chip{padding:6px 10px;border-radius:999px;background:#eef2ff;color:#334155;font-size:12px;border:1px solid #cbd5e1;}
    .text{border:1px solid #e2e8f0;border-radius:10px;padding:12px;background:#fff;font-size:13px;line-height:1.5;white-space:pre-wrap;}
    table{width:100%;border-collapse:collapse;font-size:12px;} th,td{padding:8px;border-bottom:1px solid #e2e8f0;text-align:left;} th{color:#475569;background:#f8fafc;}
    .total{margin-top:10px;text-align:right;font-weight:800;color:#166534;}
    .muted{color:#64748b;}
    .footer{margin-top:28px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;display:flex;justify-content:space-between;}
  </style></head><body>
    <div class="header">
      <div><div class="brand">Nexus FieldForce</div><div class="sub">Field Visit Report</div></div>
      <div style="text-align:right"><div class="badge">VISIT REPORT</div><div class="sub" style="margin-top:8px">Generated: ${esc(new Date().toLocaleString())}</div></div>
    </div>

    <h2>Visit Details</h2>
    <div class="grid">
      <div class="card"><div class="label">Shop</div><div class="value">${esc(shop?.name || "—")}</div><div class="muted" style="font-size:12px;margin-top:4px">${esc(shop?.address || "")}</div></div>
      <div class="card"><div class="label">Agent</div><div class="value">${esc(agent?.name || "—")}</div><div class="muted" style="font-size:12px;margin-top:4px">${esc(agent?.phone || agent?.email || "")}</div></div>
      <div class="card"><div class="label">Date / Check-in</div><div class="value">${esc(checkIn ? checkIn.toLocaleString() : "—")}</div></div>
      <div class="card"><div class="label">Duration / GPS</div><div class="value">${esc(durationMin != null ? `${durationMin} min` : "—")} · ${esc(gps)}</div></div>
    </div>

    <h2>Outcome & Observations</h2>
    <div class="chips">
      <span class="chip">Outcome: <strong>${esc(outcome)}</strong></span>
      <span class="chip">Interest: <strong>${esc(interest)}</strong></span>
      <span class="chip">Stock: <strong>${esc(stock)}</strong></span>
      <span class="chip">Competitor: <strong>${esc(competitor)}</strong></span>
    </div>

    <h2>Discussion Summary</h2>
    <div class="text">${esc(report?.discussionSummary || report?.report || "—")}</div>

    <h2>Owner Feedback</h2>
    <div class="text">${esc(report?.ownerFeedback || "—")}</div>

    <h2>Next Action</h2>
    <div class="text">${esc(report?.nextAction || "—")}${report?.nextActionDate ? `\nDate: ${esc(new Date(report.nextActionDate).toLocaleDateString())}` : ""}</div>

    <h2>Order Summary</h2>
    ${items.length ? `
      <table><thead><tr><th>SKU</th><th>Product</th><th>Qty</th><th>Unit</th><th>Line Total</th></tr></thead>
      <tbody>${items.map((it:any)=>`<tr><td>${esc(it.sku)}</td><td>${esc(it.name)}</td><td>${esc(it.qty)}</td><td>${esc(Number(it.unitPrice).toFixed(2))}</td><td>${esc((Number(it.qty)*Number(it.unitPrice)).toFixed(2))}</td></tr>`).join("")}</tbody></table>
      <div class="total">Total: ${esc(Number(total).toFixed(2))}</div>
    ` : `<div class="text muted">No order placed during this visit.</div>`}

    <div class="footer"><span>Visit ID: ${esc(String(visit._id))}</span><span>Nexus FieldForce</span></div>
  </body></html>`;
}
