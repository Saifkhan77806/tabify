"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const PAGE_SIZES = [25, 50, 100, 250];
const DEFAULT_PAGE_SIZE = 100;

/**
 * Paginated + memoized. Rendering every row at once (~3,900 rows × 14 cells)
 * made the DOM so large that any page-wide restyle, such as a theme switch,
 * stalled the browser. Only the current page is in the DOM now.
 */
export const SalesTable = React.memo(function SalesTable({
  rows,
}: {
  rows: SalesRow[];
}) {
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);
  const [page, setPage] = React.useState(1);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));

  // New import (different row count) -> back to the first page
  React.useEffect(() => {
    setPage(1);
  }, [rows.length]);

  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  return (
    <div className="space-y-3">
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
            {pageRows.map((row, i) => (
              <SalesTableRow key={start + i} row={row} />
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col-reverse items-center justify-between gap-3 text-sm sm:flex-row">
        <p className="text-muted-foreground">
          {rows.length === 0
            ? "No rows"
            : `Rows ${(start + 1).toLocaleString()}–${Math.min(start + pageSize, rows.length).toLocaleString()} of ${rows.length.toLocaleString()}`}
        </p>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger size="sm" className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <span className="whitespace-nowrap">
            Page {current} of {pageCount}
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => setPage(1)}
              disabled={current === 1}
              aria-label="First page"
            >
              <ChevronsLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => setPage(current - 1)}
              disabled={current === 1}
              aria-label="Previous page"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => setPage(current + 1)}
              disabled={current === pageCount}
              aria-label="Next page"
            >
              <ChevronRight />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => setPage(pageCount)}
              disabled={current === pageCount}
              aria-label="Last page"
            >
              <ChevronsRight />
            </Button>
          </div>
        </div>
      </div>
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
