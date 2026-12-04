"use client";

import { PageIntro } from "@/components/layout/PageIntro";
import { Badge, statusTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Field, Input, Select } from "@/components/ui/Field";
import { TableSkeleton, CardSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useResource } from "@/hooks/useResource";
import { ATTENDANCE_STATUSES } from "@/lib/constants";
import { post } from "@/lib/client";
import { todayDate } from "@/lib/utils";
import { useMemo, useState } from "react";

type Row = { id: string; attDate: string; inTime: string; outTime: string; status: string; remarks: string; engineerId: string };

export default function EngineerAttendancePage() {
  const { data = [], loading, reload } = useResource<Row[]>("/api/attendance");
  const [status, setStatus] = useState("Present");
  const [attDate, setAttDate] = useState(() => todayDate());
  const toast = useToast();
  const dayRow = useMemo(() => data.find((row) => row.attDate === attDate), [data, attDate]);
  const timed = status === "Present" || status === "Half Day";
  const markingOut = timed && Boolean(dayRow?.inTime) && !dayRow?.outTime;
  const actionLabel = !timed ? "Save attendance" : !dayRow?.inTime ? "Mark in" : markingOut ? "Mark out" : "Update attendance";

  async function mark(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await post("/api/attendance", {
        engineerId: "self",
        attDate,
        status,
        remarks: form.get("remarks"),
      });
      toast.push(!timed ? "Attendance saved" : markingOut ? "Out time saved" : dayRow?.inTime ? "Attendance updated" : "In time saved");
      await reload();
    } catch (error) {
      toast.push(error instanceof Error ? error.message : "Save failed", "error");
    }
  }

  return (
    <div>
      <PageIntro title="Attendance" subtitle="In time is captured on the first save. Out time is captured the next time you save that day." />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form onSubmit={mark} className="space-y-4 rounded-3xl border border-line bg-white p-4 shadow-card lg:p-6">
          <Field label="Date"><Input name="attDate" type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} required /></Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              {ATTENDANCE_STATUSES.map((item) => <option key={item}>{item}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-canvas px-3 py-3 text-sm">
            <p><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-muted">In</span>{dayRow?.inTime || "Saved on mark in"}</p>
            <p><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Out</span>{dayRow?.outTime || "Saved on mark out"}</p>
          </div>
          <Field label="Remarks"><Input name="remarks" /></Field>
          <Button type="submit" className="w-full">{actionLabel}</Button>
        </form>
        <div>
          {loading ? (
            <>
              <div className="md:hidden">
                <CardSkeleton count={4} />
              </div>
              <div className="hidden md:block">
                <TableSkeleton rows={5} columns={5} />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {data.slice(0, 12).map((row) => (
                  <Card key={row.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-bold">{row.attDate}</p>
                      <p className="text-sm text-muted">{row.inTime || "—"} · {row.outTime || "—"}</p>
                    </div>
                    <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                  </Card>
                ))}
              </div>
              <DataTable
                columns={[
                  { key: "attDate", label: "Date" },
                  { key: "inTime", label: "In" },
                  { key: "outTime", label: "Out" },
                  { key: "status", label: "Status" },
                  { key: "remarks", label: "Remarks" },
                ]}
                rows={data}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
