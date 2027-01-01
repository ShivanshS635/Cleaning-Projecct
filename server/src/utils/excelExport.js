import ExcelJS from 'exceljs';

const EXCEL_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function buildExportFilename(suffix) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const cleanSuffix = String(suffix || 'Shine_Group_Report').replace(/[^a-zA-Z0-9_-]+/g, '_');
  return `${y}-${m}-${d}_${hh}-${mm}-${ss}_${cleanSuffix}.xlsx`;
}

function toExcelDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  // Normalize to UTC midnight so Excel/Sheets display the exact calendar date
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function styleHeaderRow(row, bgArgb, fgArgb) {
  row.height = 26;
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: fgArgb } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { vertical: 'middle', horizontal: cell.alignment?.horizontal || 'left' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFD6D6CC' } },
    };
  });
}

function styleDataRow(row, index) {
  row.height = 22;
  const isEven = index % 2 === 1;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF252823' } };
    if (isEven) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F8F3' } };
    }
    cell.border = {
      bottom: { style: 'hair', color: { argb: 'FFE2E2D8' } },
    };
    cell.alignment = { ...cell.alignment, vertical: 'middle' };
  });
}

export async function buildDailyRecordsWorkbook(records = []) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Shine Group';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Daily Records', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'Date', key: 'date', width: 15, style: { numFmt: 'dd mmm yyyy' } },
    { header: 'Suburb', key: 'suburbName', width: 20 },
    { header: 'Cleaner', key: 'cleanerName', width: 20 },
    { header: 'Cleaner Amount', key: 'cleanerAmount', width: 18, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
    { header: 'Job Amount', key: 'jobAmount', width: 16, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
    { header: 'Account', key: 'account', width: 16 },
    { header: 'Account Recovery Status', key: 'accountRecoveryStatus', width: 24, style: { alignment: { horizontal: 'center' } } },
    { header: 'Profit', key: 'profit', width: 16, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
  headerRow.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' };
  headerRow.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
  styleHeaderRow(headerRow, 'FF172820', 'FFF8F7F0');

  records.forEach((record, index) => {
    const status = record.accountRecoveryStatus === 'Completed' ? 'Completed' : 'Pending';
    const row = sheet.addRow({
      date: toExcelDate(record.entryDate || record.createdAt),
      suburbName: record.suburbName || '',
      cleanerName: record.cleanerName || '',
      cleanerAmount: toNumber(record.cleanerAmount),
      jobAmount: toNumber(record.jobAmount),
      account: record.account || '',
      accountRecoveryStatus: status,
      profit: toNumber(record.jobAmount) - toNumber(record.cleanerAmount),
    });

    styleDataRow(row, index);
    row.getCell(1).numFmt = 'dd mmm yyyy';
    row.getCell(4).numFmt = '$#,##0.00';
    row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(5).numFmt = '$#,##0.00';
    row.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(8).numFmt = '$#,##0.00';
    row.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };

    const statusCell = row.getCell(7);
    if (status === 'Completed') {
      statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF29462B' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5EDCF' } };
    } else {
      statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF8A5A10' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3D6' } };
    }
  });

  if (records.length > 0) {
    const lastDataRow = records.length + 1;
    const totalRow = sheet.addRow({
      suburbName: 'Completed Totals Only',
      cleanerAmount: { formula: `SUMIF(G2:G${lastDataRow},"Completed",D2:D${lastDataRow})` },
      jobAmount: { formula: `SUMIF(G2:G${lastDataRow},"Completed",E2:E${lastDataRow})` },
      profit: { formula: `SUMIF(G2:G${lastDataRow},"Completed",H2:H${lastDataRow})` },
    });
    totalRow.height = 24;
    totalRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF172820' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5EDCF' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF9CB58A' } },
        bottom: { style: 'double', color: { argb: 'FF9CB58A' } },
      };
      cell.alignment = { ...cell.alignment, vertical: 'middle' };
    });
    totalRow.getCell(4).numFmt = '$#,##0.00';
    totalRow.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
    totalRow.getCell(5).numFmt = '$#,##0.00';
    totalRow.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
    totalRow.getCell(8).numFmt = '$#,##0.00';
    totalRow.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };

    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: lastDataRow, column: 8 },
    };
  } else {
    sheet.autoFilter = 'A1:H1';
  }

  return workbook;
}

export async function buildExpensesWorkbook(expenses = []) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Shine Group';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Expenses', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'Expense Date', key: 'expenseDate', width: 16, style: { numFmt: 'dd mmm yyyy' } },
    { header: 'Description', key: 'description', width: 40 },
    { header: 'Amount', key: 'amount', width: 16, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
  styleHeaderRow(headerRow, 'FF2D2621', 'FFF6F2EC');

  expenses.forEach((expense, index) => {
    const row = sheet.addRow({
      expenseDate: toExcelDate(expense.expenseDate || expense.createdAt),
      description: expense.description || '',
      amount: toNumber(expense.amount),
    });

    styleDataRow(row, index);
    row.getCell(1).numFmt = 'dd mmm yyyy';
    row.getCell(2).alignment = { vertical: 'middle', wrapText: true };
    row.getCell(3).numFmt = '$#,##0.00';
    row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
  });

  if (expenses.length > 0) {
    const lastDataRow = expenses.length + 1;
    const totalRow = sheet.addRow({
      description: 'Total Expenses',
      amount: { formula: `SUM(C2:C${lastDataRow})` },
    });
    totalRow.height = 24;
    totalRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF2D2621' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E5D8' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFC9AD94' } },
        bottom: { style: 'double', color: { argb: 'FFC9AD94' } },
      };
      cell.alignment = { ...cell.alignment, vertical: 'middle' };
    });
    totalRow.getCell(3).numFmt = '$#,##0.00';
    totalRow.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };

    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: lastDataRow, column: 3 },
    };
  } else {
    sheet.autoFilter = 'A1:C1';
  }

  return workbook;
}

export async function sendWorkbook(res, workbook, filename) {
  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Type', EXCEL_MIME_TYPE);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.byteLength);
  res.send(Buffer.from(buffer));
}
