"use client";

/** 가상 운행 실적만 브라우저에서 XLSX로 만든다. 외부 전송은 하지 않는다. */
import writeExcelFile from "write-excel-file/browser";
import type { ExcelExportRow } from "@/types/bus";
import { getTodayKST } from "@/lib/date";

const columns: (keyof ExcelExportRow)[] = ["날짜", "기사명", "차량번호", "노선명", "시간", "출발km", "도착km", "주행거리", "승객수"];

export async function downloadOperationLogsExcel(rows: ExcelExportRow[], filename?: string): Promise<void> {
  const data = [columns, ...rows.map(row => columns.map(key => row[key]))];
  await writeExcelFile(data, { sheet: "가상 운행일지" }).toFile(filename ?? `데모_운행일지_${getTodayKST()}.xlsx`);
}
