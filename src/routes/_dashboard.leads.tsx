import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_dashboard/leads")({
  head: () => ({
    meta: [
      { title: "Leads — LEARNOVA Admin" },
      { name: "description", content: "Live list of incoming customer leads." },
      { property: "og:title", content: "Leads — LEARNOVA Admin" },
      { property: "og:description", content: "Live list of incoming customer leads." },
    ],
  }),
  component: LeadsPage,
});

type Lead = {
  id: string | number;
  customer_name?: string;
  customer_phone?: string;
  intent_summary?: string;
  status?: string;
  created_at?: string;
};

function formatDateTime(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function LeadsPage() {
  const qc = useQueryClient();
  const key = ["table", "leads"];

  const list = useQuery<Lead[]>({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Lead[];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("leads-inserts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "leads" },
        () => {
          qc.invalidateQueries({ queryKey: key });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Leads</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Incoming customer leads — updates live as new leads arrive.
        </p>
      </div>

      <div className="rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Customer Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Intent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Received</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-12">
                  Loading…
                </TableCell>
              </TableRow>
            ) : (list.data ?? []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-12">
                  No leads yet.
                </TableCell>
              </TableRow>
            ) : (
              (list.data ?? []).map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="font-medium">{lead.customer_name ?? "—"}</TableCell>
                  <TableCell className="font-mono tabular-nums">{lead.customer_phone ?? "—"}</TableCell>
                  <TableCell className="max-w-64">
                    <span className="line-clamp-2 text-muted-foreground">
                      {lead.intent_summary ?? "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    {lead.status ? (
                      <Badge variant="outline">{lead.status}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {formatDateTime(lead.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
