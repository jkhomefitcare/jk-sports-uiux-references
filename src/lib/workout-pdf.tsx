import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 11, color: "#1d2b1f", fontFamily: "Helvetica" },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 4 },
  sub: { fontSize: 11, color: "#5b6b5d", marginBottom: 14 },
  h2: { fontSize: 13, fontWeight: 700, marginTop: 16, marginBottom: 6, color: "#2f5d3a" },
  row: { flexDirection: "row", borderBottom: "1px solid #dfe7dc", paddingVertical: 5 },
  cell: { flex: 1, paddingRight: 8 },
  cellWide: { flex: 2, paddingRight: 8 },
  bold: { fontWeight: 700 },
  muted: { color: "#5b6b5d" },
  scoreBox: { backgroundColor: "#eef4ea", borderRadius: 8, padding: 12, marginTop: 10 },
  footer: { position: "absolute", bottom: 28, left: 36, right: 36, fontSize: 8, color: "#8a978c", textAlign: "center" },
});

type PdfItem = {
  id: string; name: string; category: string; sets?: number | null; reps?: number | null;
  durationSec?: number | null; restSec?: number | null; cues?: string | null; targetAreas: string[];
  trainerDoneAt?: number | null; customerDoneAt?: number | null; status: string;
};
type PdfError = { id: string; itemId: string; tags: string[]; severity: string; deduction: number; notes?: string | null };
type PdfWorkout = {
  id: string;
  title: string; status: string; scheduledDate?: string | null;
  items: PdfItem[]; errors: PdfError[];
  score: { formScore: number; adherencePct: number; totalDeduction: number; dualDone: number; total: number };
};

function itemLabel(i: PdfItem) {
  const parts: string[] = [];
  if (i.sets) parts.push(`${i.sets} sets`);
  if (i.reps) parts.push(`${i.reps} reps`);
  if (i.durationSec) parts.push(`${i.durationSec}s`);
  if (i.restSec) parts.push(`rest ${i.restSec}s`);
  return parts.join(" · ") || "—";
}

export function BookingReportDocument({ booking, workout }: {
  booking: { id: string; customerName: string; date: string; time: string; serviceId: string; status: string; report?: { notes?: string } };
  workout: PdfWorkout;
}) {
  const errorsByItem = new Map<string, PdfError[]>();
  for (const e of workout.errors) {
    const list = errorsByItem.get(e.itemId) ?? [];
    list.push(e);
    errorsByItem.set(e.itemId, list);
  }
  return (
    <Document title={`JK Home Fitcare report ${booking.id}`} author="JK Home Fitcare">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>JK Home Fitcare — Session Report</Text>
        <Text style={styles.sub}>
          {booking.id} · {booking.customerName} · {booking.serviceId} · {booking.date} {booking.time} · Status: {booking.status}
        </Text>
        <View style={styles.scoreBox}>
          <Text>
            <Text style={styles.bold}>Form score: {workout.score.formScore}/100</Text>
            {"  ·  "}Adherence (dual-verified): {workout.score.adherencePct}% ({workout.score.dualDone}/{workout.score.total})
            {"  ·  "}Total deductions: −{workout.score.totalDeduction}
          </Text>
        </View>
        <Text style={styles.h2}>{workout.title}</Text>
        {workout.items.map((i, idx) => (
          <View key={i.id} style={styles.row}>
            <Text style={[styles.cell, { flex: 0.4 }]}>{idx + 1}.</Text>
            <View style={styles.cellWide}>
              <Text style={styles.bold}>{i.name}</Text>
              <Text style={styles.muted}>{i.category}{i.targetAreas?.length ? ` · ${i.targetAreas.join(", ")}` : ""}</Text>
              {(errorsByItem.get(i.id) ?? []).map((e) => (
                <Text key={e.id} style={styles.muted}>
                  ⚠ {e.tags.join(", ")} ({e.severity}, −{e.deduction}){e.notes ? ` — ${e.notes}` : ""}
                </Text>
              ))}
            </View>
            <Text style={styles.cell}>{itemLabel(i)}</Text>
            <Text style={styles.cell}>{i.status === "dual_verified" ? "Dual-verified" : i.status.replace("_", " ")}</Text>
          </View>
        ))}
        {booking.report?.notes ? (
          <>
            <Text style={styles.h2}>Trainer notes</Text>
            <Text>{booking.report.notes}</Text>
          </>
        ) : null}
        <Text style={styles.footer}>JK Home Fitcare · Rourkela · Generated from your workout record</Text>
      </Page>
    </Document>
  );
}

export function SummaryReportDocument({ customerName, from, to, workouts }: {
  customerName: string; from: string; to: string;
  workouts: (PdfWorkout & { bookingId: string; date: string; service: string })[];
}) {
  const totalDual = workouts.reduce((a, w) => a + w.score.dualDone, 0);
  const totalItems = workouts.reduce((a, w) => a + w.score.total, 0);
  const avgScore = workouts.length ? Math.round(workouts.reduce((a, w) => a + w.score.formScore, 0) / workouts.length) : 0;
  const errorTags = new Map<string, number>();
  for (const w of workouts) for (const e of w.errors) for (const t of e.tags) errorTags.set(t, (errorTags.get(t) ?? 0) + 1);
  const topErrors = [...errorTags.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <Document title="JK Home Fitcare progress report" author="JK Home Fitcare">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>JK Home Fitcare — Progress Report</Text>
        <Text style={styles.sub}>{customerName} · {from} to {to} · {workouts.length} workout(s)</Text>
        <View style={styles.scoreBox}>
          <Text>
            <Text style={styles.bold}>Average form score: {avgScore}/100</Text>
            {"  ·  "}Dual-verified adherence: {totalItems ? Math.round((totalDual / totalItems) * 100) : 0}% ({totalDual}/{totalItems})
          </Text>
        </View>
        <Text style={styles.h2}>Workout history</Text>
        {workouts.map((w) => (
          <View key={w.id} style={styles.row}>
            <Text style={styles.cell}>{w.date}</Text>
            <View style={styles.cellWide}>
              <Text style={styles.bold}>{w.service}</Text>
              <Text style={styles.muted}>{w.title} · {w.bookingId}</Text>
            </View>
            <Text style={styles.cell}>{w.score.dualDone}/{w.score.total}</Text>
            <Text style={styles.cell}>{w.score.formScore}/100</Text>
          </View>
        ))}
        {workouts.length === 0 && <Text style={styles.muted}>No workouts in this period.</Text>}
        <Text style={styles.h2}>Most common form errors</Text>
        {topErrors.length ? topErrors.map(([tag, n]) => (
          <Text key={tag} style={styles.row}><Text>{tag}</Text><Text style={styles.muted}> ×{n}</Text></Text>
        )) : <Text style={styles.muted}>No form errors recorded — great form!</Text>}
        <Text style={styles.footer}>JK Home Fitcare · Rourkela · Generated from your workout record</Text>
      </Page>
    </Document>
  );
}
