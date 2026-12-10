/**
 * Office Script: EscribirExcel
 * Writes the Summary download (JSON from Power Apps: {"nombre":"...","h":[headers],"r":[[row],[row]...]})
 * into the first sheet of the file, as an Excel table with autofit columns.
 */
function main(workbook: ExcelScript.Workbook, datosJson: string): string {
  const d = JSON.parse(datosJson) as { nombre: string; h: string[]; r: string[][] };
  const sh = workbook.getWorksheets()[0];
  sh.setName("Summary");
  sh.getRange().clear();
  const filas: (string | number | boolean)[][] = [d.h].concat(d.r.map(r => r.map(v => (v === null || v === undefined) ? "" : String(v))));
  const rango = sh.getRangeByIndexes(0, 0, filas.length, d.h.length);
  rango.setValues(filas);
  const t = sh.addTable(rango, true);
  t.setName("Summary");
  sh.getRange().getFormat().autofitColumns();
  sh.freezePanes.freezeRows(1);
  return String(d.r.length);
}
