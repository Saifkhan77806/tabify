"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type SalesRow = {
  srNo: string;
  date: string;
  vchNo: string;
  patient: string;
  patientAddr: string;
  patientMobile: string;
  doctor: string;
  doctorAddr: string;
  doctorTelephone: string;
  product: string;
  qty: string;
  unit: string;
  batch: string;
  hsnCode?: string;
};

const HEADERS = [
  "Sr No",
  "Date",
  "Vch No",
  "Patient",
  "Patient Address",
  "Patient Mobile",
  "Doctor",
  "Doctor Address",
  "Doctor Telephone",
  "Product",
  "Qty",
  "Unit",
  "Batch",
  "HSN Code",
];

/** Memoized: only re-renders when the rows themselves change. */
export const SalesTable = React.memo(function SalesTable({
  rows,
}: {
  rows: SalesRow[];
}) {
  return (
    <div className="max-h-[600px] overflow-auto rounded-md border">
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-muted">
          <TableRow>
            {HEADERS.map((h) => (
              <TableHead key={h} className="whitespace-nowrap">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <SalesTableRow key={index} row={row} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
});

// Rows keep their object identity unless their HSN changes, so applying an
// HSN code only re-renders the affected rows.
const SalesTableRow = React.memo(function SalesTableRow({ row }: { row: SalesRow }) {
  return (
    <TableRow>
      <TableCell className="text-muted-foreground">{row.srNo}</TableCell>
      <TableCell className="whitespace-nowrap">{row.date}</TableCell>
      <TableCell>{row.vchNo}</TableCell>
      <TableCell className="whitespace-nowrap">{row.patient}</TableCell>
      <TableCell className="whitespace-nowrap">{row.patientAddr}</TableCell>
      <TableCell>{row.patientMobile}</TableCell>
      <TableCell className="whitespace-nowrap">{row.doctor}</TableCell>
      <TableCell className="whitespace-nowrap">{row.doctorAddr}</TableCell>
      <TableCell>{row.doctorTelephone}</TableCell>
      <TableCell className="whitespace-nowrap font-medium">{row.product}</TableCell>
      <TableCell>{row.qty}</TableCell>
      <TableCell>{row.unit}</TableCell>
      <TableCell>{row.batch}</TableCell>
      <TableCell>
        {row.hsnCode && row.hsnCode !== "-" ? (
          <Badge variant="secondary" className="font-mono">
            {row.hsnCode}
          </Badge>
        ) : (
          <span className="text-muted-foreground">-</span>
        )}
      </TableCell>
    </TableRow>
  );
});
