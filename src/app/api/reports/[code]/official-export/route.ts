import { NextResponse } from "next/server";
import { getByCode } from "@/lib/queries";
import { CATEGORIES, placeLabel, type Category } from "@/lib/domain";

export const runtime = "nodejs";

/**
 * Exports a structured appeal payload compatible with Decree #341 / murojaat.gov.uz
 * so verified reports can be forwarded to official e-government systems via API.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const data = await getByCode(decodeURIComponent(code));
  if (!data) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  const { report, issue } = data;
  const cat = CATEGORIES[issue.category as Category] ?? CATEGORIES.other;
  const secCat = issue.secondary_category ? CATEGORIES[issue.secondary_category] : null;

  return NextResponse.json({
    schema: "uz.murojaat.decree341.v1",
    exported_at: new Date().toISOString(),
    tracking_code: report.code,
    legal_identification: {
      oneid_verified: report.verified_oneid,
      oneid_subject_hash: report.oneid_hash,
      decree_341_eligible: report.verified_oneid,
    },
    routing: {
      primary_category: issue.category,
      primary_agency_uz: cat.agency.uz,
      primary_agency_ru: cat.agency.ru,
      secondary_category: issue.secondary_category,
      secondary_agency_ru: secCat?.agency.ru ?? null,
      priority: issue.priority,
      sla_due_at: issue.due_at.toISOString(),
    },
    location: {
      district_id: issue.district,
      place_uz: placeLabel(issue.district, "uz"),
      place_ru: placeLabel(issue.district, "ru"),
      lat: issue.lat,
      lng: issue.lng,
      address: report.address,
    },
    appeal: {
      language: report.lang,
      channel: report.channel,
      title_uz: issue.title_uz,
      title_ru: issue.title_ru,
      summary: issue.summary,
      citizen_text: report.text,
      submitted_at: report.created_at.toISOString(),
      status: issue.status,
      verification_status: issue.verification_status,
    },
  });
}
