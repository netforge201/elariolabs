'use client';

import './seating-print.css';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SeatingObject, SeatingPlanV2 } from '@/lib/seating-types';
import type { Locale } from './invitation/catalog';
import { formatDateParts } from './invitation/event-time';
import { PRINT_SECTIONS, printOptionsQuery, type PrintOptions, type PrintSection } from './seating-print-options';

export type PrintGuest = {
  id: string;
  name: string;
  inviteName: string | null;
  gender: 'male' | 'female' | null;
  withFamily: boolean;
  rsvpEnabled: boolean;
  rsvpStatus: 'yes' | 'no' | null;
  rsvpGuests: number | null;
};

type Props = {
  locale: Locale;
  /** Language of the invitation — decides "bəy" / "xanım" on place cards. */
  inviteLocale: Locale;
  couple: string;
  eventDay: string | null;
  eventTime: string | null;
  venueName: string | null;
  guests: PrintGuest[];
  plan: SeatingPlanV2;
  initialOptions: PrintOptions;
};

const WORDS = {
  az: {
    title: 'Qonaqların oturma planı', plan: 'Zalın sxemi', tables: 'Masalar', index: 'Əlifba göstəricisi',
    indexHint: 'Girişdə qonağı tez tapmaq üçün', unseated: 'Yeri təyin edilməmiş qonaqlar', allSeated: 'Bütün qonaqlar yerləşdirilib.',
    tableCards: 'Masa nömrələri', placeCards: 'Ad kartları', table: 'Masa', seat: 'Yer', seatShort: 'yer', guest: 'Qonaq',
    invitations: 'Dəvətnamə', seated: 'Yerləşdirilib', notSeated: 'Yersiz', tablesCount: 'Masa', seats: 'yer', free: 'boş',
    coming: 'Gələcək', declined: 'Gəlməyəcək', pending: 'Cavab gözlənilir', rsvpOff: 'RSVP bağlı', people: 'nəfər',
    invitationsShort: 'dəvətnamə', family: 'ailə ilə', expected: 'Gözlənilir', emptyTable: 'Boş masa', freeSeats: 'boş yer',
    warnDeclined: 'Gəlməyəcəyini bildirib, amma yeri saxlanılıb', contents: 'Tərkib', generated: 'Tarix', page: 'səh.',
    taken: 'Tutulub', freeLegend: 'Boş', print: 'PDF kimi saxla', back: 'Redaktora qayıt', tableWord: 'Masa', pages: 'səh.', thumbs: 'Miniatürlər', large: 'Böyük', settings: 'Parametrlər', pageOf: 'Səhifə', tentHint: 'Vərəqi qırıq xətt üzrə qatlayın — nömrə hər iki tərəfdən görünəcək.',
    hint: 'Çap pəncərəsində “PDF kimi saxla” seçin.', include: 'Daxil et', idxTable: 'Masa', idxGuest: 'Qonaq', paper: 'Kağız', namesLabel: 'Adlar',
    namesInvite: 'Dəvətnamədəki ad', namesNick: 'Ləqəb', rsvpLabel: 'RSVP', on: 'Göstər', off: 'Gizlət', seatsLabel: 'Stullar', seatsOn: 'Masalar və stullar', seatsOff: 'Yalnız masalar',
    noSections: 'Ən azı bir bölmə seçin.', cut: 'Kəsik xətti üzrə kəsin', noTables: 'Planda hələ masa yoxdur.',
    sections: { summary: 'Xülasə', plan: 'Zalın sxemi', tables: 'Masalar', index: 'Əlifba göstəricisi', unseated: 'Yersiz qonaqlar', tablecards: 'Masa nömrələri', placecards: 'Ad kartları' },
  },
  ru: {
    title: 'План рассадки гостей', plan: 'Схема зала', tables: 'Столы', index: 'Алфавитный указатель',
    indexHint: 'Чтобы быстро найти гостя на входе', unseated: 'Гости без места', allSeated: 'Все гости рассажены.',
    tableCards: 'Номера столов', placeCards: 'Именные карточки', table: 'Стол', seat: 'Место', seatShort: 'место', guest: 'Гость',
    invitations: 'Приглашений', seated: 'Рассажено', notSeated: 'Без места', tablesCount: 'Столов', seats: 'мест', free: 'свободно',
    coming: 'Придут', declined: 'Не придут', pending: 'Ждём ответа', rsvpOff: 'RSVP выключен', people: 'чел.',
    invitationsShort: 'приглаш.', family: 'с семьёй', expected: 'Ожидается', emptyTable: 'Пустой стол', freeSeats: 'свободных мест',
    warnDeclined: 'Отказались (RSVP), но место за ними занято', contents: 'Содержание', generated: 'Дата', page: 'стр.',
    taken: 'Занято', freeLegend: 'Свободно', print: 'Сохранить PDF', back: 'Вернуться к редактору', tableWord: 'Стол', pages: 'стр.', thumbs: 'Миниатюры', large: 'Крупно', settings: 'Настройки', pageOf: 'Страница', tentHint: 'Согните лист по пунктиру — номер будет виден с обеих сторон.',
    hint: 'В окне печати выберите «Сохранить как PDF».', include: 'Включить', idxTable: 'Стол', idxGuest: 'Гость', paper: 'Бумага', namesLabel: 'Имена',
    namesInvite: 'Имя из приглашения', namesNick: 'Ник', rsvpLabel: 'RSVP', on: 'Показать', off: 'Скрыть', seatsLabel: 'Стулья', seatsOn: 'Столы и стулья', seatsOff: 'Только столы',
    noSections: 'Выберите хотя бы один раздел.', cut: 'Разрежьте по пунктиру', noTables: 'На плане пока нет столов.',
    sections: { summary: 'Сводка', plan: 'Схема зала', tables: 'Столы', index: 'Алфавитный указатель', unseated: 'Гости без места', tablecards: 'Номера столов', placecards: 'Именные карточки' },
  },
  en: {
    title: 'Guest seating plan', plan: 'Floor plan', tables: 'Tables', index: 'Alphabetical index',
    indexHint: 'To find a guest quickly at the entrance', unseated: 'Guests without a seat', allSeated: 'Every guest has a seat.',
    tableCards: 'Table numbers', placeCards: 'Place cards', table: 'Table', seat: 'Seat', seatShort: 'seat', guest: 'Guest',
    invitations: 'Invitations', seated: 'Seated', notSeated: 'No seat', tablesCount: 'Tables', seats: 'seats', free: 'free',
    coming: 'Coming', declined: 'Not coming', pending: 'Awaiting reply', rsvpOff: 'RSVP off', people: 'people',
    invitationsShort: 'invitations', family: 'with family', expected: 'Expected', emptyTable: 'Empty table', freeSeats: 'free seats',
    warnDeclined: 'Declined (RSVP) but still holding a seat', contents: 'Contents', generated: 'Date', page: 'p.',
    taken: 'Taken', freeLegend: 'Free', print: 'Save as PDF', back: 'Back to editor', tableWord: 'Table', pages: 'pp.', thumbs: 'Thumbnails', large: 'Large', settings: 'Settings', pageOf: 'Page', tentHint: 'Fold the sheet along the dashed line — the number shows on both sides.',
    hint: 'Choose “Save as PDF” in the print dialog.', include: 'Include', idxTable: 'Table', idxGuest: 'Guest', paper: 'Paper', namesLabel: 'Names',
    namesInvite: 'Invitation name', namesNick: 'Nickname', rsvpLabel: 'RSVP', on: 'Show', off: 'Hide', seatsLabel: 'Chairs', seatsOn: 'Tables and chairs', seatsOff: 'Tables only',
    noSections: 'Choose at least one section.', cut: 'Cut along the dashed lines', noTables: 'There are no tables on the plan yet.',
    sections: { summary: 'Summary', plan: 'Floor plan', tables: 'Tables', index: 'Alphabetical index', unseated: 'Guests without a seat', tablecards: 'Table numbers', placecards: 'Place cards' },
  },
} as const;

const TABLE_TYPES = ['round-table', 'rect-table', 'oval-table'];
const isTable = (object: SeatingObject) => TABLE_TYPES.includes(object.type);
const capacityOf = (table: SeatingObject) => table.capacity ?? 8;

type Seated = { guest: PrintGuest; table: SeatingObject; seat: number };

export default function SeatingPrintReport({
  locale, inviteLocale, couple, eventDay, eventTime, venueName, guests, plan, initialOptions,
}: Props) {
  const w = WORDS[locale];
  const [options, setOptions] = useState<PrintOptions>(initialOptions);
  const [showSeats, setShowSeats] = useState(true);

  // Keep the choices in the URL so a reload or a shared link reproduces the same PDF.
  useEffect(() => {
    window.history.replaceState(null, '', printOptionsQuery(options));
  }, [options]);

  const [format, setFormat] = useState<'pdf' | 'xlsx'>('pdf');
  const [grid, setGrid] = useState(true);
  const docRef = useRef<HTMLDivElement>(null);
  const [pageCounts, setPageCounts] = useState<Partial<Record<PrintSection, number>>>({});
  // Rough printed-page count per section: sheet heights measured at full size.
  useEffect(() => {
    const doc = docRef.current;
    if (!doc) return;
    const mm = 96 / 25.4;
    const pageH = (options.paper === 'a3' ? 388 : 265) * mm;
    const counts: Partial<Record<PrintSection, number>> = {};
    doc.querySelectorAll<HTMLElement>('.pr-sheet[data-section]').forEach(el => {
      const key = el.dataset.section as PrintSection;
      const zoom = grid ? 0.3 : 1;
      const fixed = el.classList.contains('pr-cards') || el.classList.contains('pr-tent') || el.classList.contains('pr-plan') || key === 'summary';
      counts[key] = (counts[key] ?? 0) + (fixed ? 1 : Math.max(1, Math.ceil(el.getBoundingClientRect().height / zoom / pageH - 0.05)));
    });
    setPageCounts(counts);
  }, [options, showSeats, grid, format]);
  const totalPages = Object.values(pageCounts).reduce((a, b) => a + (b ?? 0), 0);
  function jumpTo(section: PrintSection) {
    setGrid(false);
    requestAnimationFrame(() => docRef.current?.querySelector(`[data-section="${section}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }
  const XLSX_SECTIONS: PrintSection[] = ['tables', 'index', 'unseated', 'summary'];
  const has = (section: PrintSection) => options.sections.includes(section);
  const shown = (guest: PrintGuest) => (options.names === 'invite' ? guest.inviteName?.trim() || guest.name : guest.name);

  const data = useMemo(() => {
    const tables = plan.objects.filter(isTable).sort((a, b) => naturalCompare(a.name, b.name, locale));
    const tableById = new Map(tables.map(table => [table.id, table]));
    const guestById = new Map(guests.map(guest => [guest.id, guest]));

    // Only seats that still exist (table present, index within capacity), one seat per guest.
    const seated: Seated[] = [];
    const seen = new Set<string>();
    for (const assignment of plan.assignments) {
      const match = assignment.seatId.match(/^(.*)-seat-(\d+)$/);
      const table = match ? tableById.get(match[1]) : undefined;
      const guest = guestById.get(assignment.guestId);
      const index = match ? Number(match[2]) : -1;
      if (!table || !guest || index < 0 || index >= capacityOf(table) || seen.has(guest.id)) continue;
      seen.add(guest.id);
      seated.push({ guest, table, seat: index + 1 });
    }

    const byTable = new Map<string, Seated[]>();
    for (const row of seated) byTable.set(row.table.id, [...(byTable.get(row.table.id) ?? []), row]);
    for (const rows of byTable.values()) rows.sort((a, b) => a.seat - b.seat);

    const seatOf = new Map(seated.map(row => [row.guest.id, row]));
    const unseated = guests.filter(guest => !seatOf.has(guest.id));
    const totalSeats = tables.reduce((sum, table) => sum + capacityOf(table), 0);

    const rsvpOn = guests.filter(g => g.rsvpEnabled);
    const yes = rsvpOn.filter(g => g.rsvpStatus === 'yes');
    const rsvp = {
      any: rsvpOn.length > 0,
      yesInvites: yes.length,
      yesPeople: yes.reduce((sum, g) => sum + (g.rsvpGuests ?? 1), 0),
      no: rsvpOn.filter(g => g.rsvpStatus === 'no').length,
      pending: rsvpOn.filter(g => !g.rsvpStatus).length,
      off: guests.length - rsvpOn.length,
    };
    const declinedSeated = seated.filter(row => row.guest.rsvpEnabled && row.guest.rsvpStatus === 'no');

    return { tables, seated, byTable, seatOf, unseated, totalSeats, rsvp, declinedSeated };
  }, [plan, guests, locale]);

  const sortedGuests = useMemo(
    () => [...guests].sort((a, b) => compareNames(shown(a), shown(b), locale)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `shown` depends only on options.names
    [guests, locale, options.names],
  );

  const date = eventDay ? formatDateParts(eventDay, locale) : null;
  const eventLine = [date ? `${date.weekday}, ${date.full}` : null, eventTime, venueName].filter(Boolean).join(' · ');
  const showRsvp = options.rsvp && data.rsvp.any;

  const footer = `${couple} · ${w.title}`.replace(/[\\"]/g, '\\$&').replace(/\s+/g, ' ');
  const size = options.paper === 'a3' ? 'A3' : 'A4';
  const pageCss = `
@page { size: ${size}; margin: 14mm 12mm 16mm;
  @bottom-left { content: "${footer}"; font: 8pt 'DM Sans', system-ui, sans-serif; color: #6b7d73; }
  @bottom-right { content: "${w.page} " counter(page) " / " counter(pages); font: 8pt 'DM Sans', system-ui, sans-serif; color: #6b7d73; }
}
@page plan { size: ${size} landscape; margin: 10mm 10mm 14mm; }
@page tent { size: ${options.paper === 'a3' ? 'A3' : 'A4'} landscape; margin: 0; @bottom-left { content: none; } @bottom-right { content: none; } }
@page cards { margin: 8mm; @bottom-left { content: none; } @bottom-right { content: none; } }`;

  function toggleSection(section: PrintSection) {
    setOptions(o => ({
      ...o,
      sections: o.sections.includes(section) ? o.sections.filter(s => s !== section) : [...o.sections, section],
    }));
  }

  function print() {
    if (format === 'xlsx') { void exportXlsx(); return; }
    void document.fonts.ready.then(() => window.print());
  }

  async function exportXlsx() {
    const X = XW[locale];
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    const thin = { style: 'thin' as const }, med = { style: 'medium' as const };
    const bold = { bold: true, size: 12 };
    // Side colours (fill): groom = light blue, bride = light green.
    const sideFill = (g: PrintGuest) => {
      const side = plan.guestProfiles[g.id]?.side;
      const argb = side === 'groom' ? 'FFCFE6FA' : side === 'bride' ? 'FFD5EFD3' : null;
      return argb ? { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb } } : undefined;
    };
    const legend = (ws: import('exceljs').Worksheet, col: number) => {
      const r = ws.rowCount + 2;
      ([['FFCFE6FA', X.groom], ['FFD5EFD3', X.bride]] as const).forEach(([argb, label], i) => {
        const c = ws.getCell(r + i, col);
        c.value = label; c.font = bold;
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
        c.border = { top: thin, bottom: thin, left: thin, right: thin };
      });
    };
    const answer = (g: PrintGuest) => !g.rsvpEnabled ? '' : g.rsvpStatus === 'yes' ? `✓ ${g.rsvpGuests ?? 1}` : g.rsvpStatus === 'no' ? '✗' : '…';
    const setup = (ws: import('exceljs').Worksheet) => {
      ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .4, right: .4, top: .5, bottom: .5, header: .2, footer: .2 } };
      ws.views = [{ state: 'frozen', ySplit: 1 }];
    };
    // Split a list into two halves that sit side by side (like the paper template).
    const halves = <T,>(items: T[], size: (t: T) => number) => {
      const total = items.reduce((n, t) => n + size(t), 0);
      let acc = 0, cut = items.length;
      for (let i = 0; i < items.length; i++) { if (acc >= total / 2) { cut = i; break; } acc += size(items[i]); }
      return [items.slice(0, cut), items.slice(cut)];
    };
    const head = (ws: import('exceljs').Worksheet, col: number, labels: string[]) => {
      labels.forEach((label, i) => {
        const c = ws.getCell(1, col + i);
        c.value = label; c.font = bold; c.alignment = { horizontal: 'center', vertical: 'middle' };
        c.border = { top: med, bottom: med, left: i === 0 ? med : thin, right: i === labels.length - 1 ? med : thin };
      });
    };

    if (has('tables')) {
      const ws = wb.addWorksheet(X.byTables);
      const withRsvp = showRsvp;
      const width = withRsvp ? 4 : 3;
      ws.columns = [...[6, 14, 34, ...(withRsvp ? [7] : [])], 3, ...[6, 14, 34, ...(withRsvp ? [7] : [])]].map(w => ({ width: w }));
      const tables = data.tables.filter(t => (data.byTable.get(t.id) ?? []).length);
      const [left, right] = halves(tables, t => (data.byTable.get(t.id) ?? []).length);
      let n = 0;
      const startNo = new Map<string, number>();
      for (const t of [...left, ...right]) { startNo.set(t.id, n); n += (data.byTable.get(t.id) ?? []).length; }
      [left, right].forEach((list, side) => {
        const col = side === 0 ? 1 : width + 2;
        head(ws, col, ['№', X.table, X.byTablesHead, ...(withRsvp ? [X.rsvp] : [])]);
        let r = 2;
        for (const t of list) {
          const rows = data.byTable.get(t.id) ?? [];
          const top = r, bottom = r + rows.length - 1;
          rows.forEach((row, i) => {
            const cells = [startNo.get(t.id)! + i + 1, i === 0 ? t.name : null, shown(row.guest), ...(withRsvp ? [answer(row.guest)] : [])];
            cells.forEach((v, k) => {
              const c = ws.getCell(r, col + k);
              if (v !== null) c.value = v;
              c.font = k === 2 ? { size: 12 } : bold;
              c.alignment = k === 0 ? { horizontal: 'right', vertical: 'middle' } : k === 1 ? { horizontal: 'center', vertical: 'middle', textRotation: 'vertical', wrapText: true } : { vertical: 'middle', horizontal: k === 3 ? 'center' : 'left' };
              c.border = { left: k === 0 ? med : thin, right: k === width - 1 ? med : thin, top: r === top ? med : thin, bottom: r === bottom ? med : thin };
              const fill = k >= 2 ? sideFill(row.guest) : undefined;
              if (fill) c.fill = fill;
            });
            r++;
          });
          if (rows.length > 1) ws.mergeCells(top, col + 1, bottom, col + 1);
        }
      });
      legend(ws, 3);
      setup(ws);
    }

    if (has('index')) {
      const ws = wb.addWorksheet(X.alpha);
      ws.columns = [8, 34, 3, 8, 34].map(w => ({ width: w }));
      const [left, right] = halves(sortedGuests, () => 1);
      [left, right].forEach((list, side) => {
        const col = side === 0 ? 1 : 4;
        head(ws, col, [X.table, X.alphaHead]);
        list.forEach((g, i) => {
          const seat = data.seatOf.get(g.id);
          const r = i + 2;
          const a = ws.getCell(r, col), b = ws.getCell(r, col + 1);
          a.value = seat ? (showSeats ? `${seat.table.name} - ${seat.seat}` : seat.table.name) : '—';
          b.value = shown(g);
          a.font = bold; b.font = { size: 12 };
          a.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; b.alignment = { vertical: 'middle' };
          const last = i === list.length - 1;
          a.border = { left: med, right: thin, top: thin, bottom: last ? med : thin };
          b.border = { left: thin, right: med, top: thin, bottom: last ? med : thin };
          const fill = sideFill(g);
          if (fill) b.fill = fill;
        });
      });
      legend(ws, 2);
      setup(ws);
    }

    if (has('unseated')) {
      const ws = wb.addWorksheet(X.unseated);
      ws.columns = [6, 34].map(w => ({ width: w }));
      head(ws, 1, ['№', X.alphaHead]);
      const list = [...data.unseated].sort((a, b) => compareNames(shown(a), shown(b), locale));
      list.forEach((g, i) => {
        const r = i + 2, last = i === list.length - 1;
        const a = ws.getCell(r, 1), b = ws.getCell(r, 2);
        a.value = i + 1; b.value = shown(g); a.font = bold; b.font = { size: 12 };
        a.border = { left: med, right: thin, top: thin, bottom: last ? med : thin };
        b.border = { left: thin, right: med, top: thin, bottom: last ? med : thin };
        const fill = sideFill(g);
        if (fill) b.fill = fill;
      });
      legend(ws, 2);
      setup(ws);
    }

    if (has('summary')) {
      const ws = wb.addWorksheet(X.summary);
      ws.columns = [30, 22].map(w => ({ width: w }));
      const rows: [string, string | number][] = [
        [w.invitations, guests.length], [w.seated, data.seated.length], [w.notSeated, data.unseated.length],
        [w.tablesCount, data.tables.length], [X.totalSeats, data.totalSeats], [X.freeSeats, data.totalSeats - data.seated.length],
        ...(data.rsvp.any ? [[w.coming, `${data.rsvp.yesPeople} ${w.people}`], [w.declined, data.rsvp.no], [w.pending, data.rsvp.pending]] as [string, string | number][] : []),
      ];
      ws.getCell(1, 1).value = couple; ws.getCell(1, 1).font = { bold: true, size: 14 };
      ws.getCell(2, 1).value = eventLine;
      rows.forEach(([k, v], i) => {
        const r = i + 4, last = i === rows.length - 1;
        const a = ws.getCell(r, 1), b = ws.getCell(r, 2);
        a.value = k; b.value = v; a.font = { size: 12 }; b.font = bold; b.alignment = { horizontal: 'center' };
        a.border = { left: med, right: thin, top: i === 0 ? med : thin, bottom: last ? med : thin };
        b.border = { left: thin, right: med, top: i === 0 ? med : thin, bottom: last ? med : thin };
      });
    }

    if (!wb.worksheets.length) return;
    wb.eachSheet(sheet => sheet.eachRow({ includeEmpty: true }, row => row.eachCell({ includeEmpty: true }, c => { c.font = { ...c.font, name: 'Arial' }; })));
    const buffer = await wb.xlsx.writeBuffer();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    link.download = `${couple.replace(/[\\/:*?"<>|&]+/g, '').trim() || 'seating'} — ${w.title}.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }


  const placeName = (guest: PrintGuest) => {
    const name = shown(guest);
    if (inviteLocale !== 'az' || options.names !== 'invite') return name;
    return guest.gender === 'male' ? `${name} bəy` : guest.gender === 'female' ? `${name} xanım` : name;
  };

  const rsvpMark = (guest: PrintGuest) => {
    if (!showRsvp || !guest.rsvpEnabled) return null;
    if (guest.rsvpStatus === 'yes') return <span className="pr-mark is-yes">✓ {guest.rsvpGuests ?? 1}</span>;
    if (guest.rsvpStatus === 'no') return <span className="pr-mark is-no">✗</span>;
    return <span className="pr-mark is-pending">…</span>;
  };

  const placeCardPages = chunk([...data.seated].sort((a, b) => compareNames(shown(a.guest), shown(b.guest), locale)), 8);
  const indexGroups = groupByLetter(sortedGuests, shown);
  // Alphabetical index: rows split into fixed-height columns, 2 per A4 page (3 on A3).
  type IxItem = { kind: 'letter'; letter: string } | { kind: 'guest'; guest: PrintGuest };
  const ixItems: IxItem[] = indexGroups.flatMap(([letter, items]) => [{ kind: 'letter' as const, letter }, ...items.map(guest => ({ kind: 'guest' as const, guest }))]);
  const ixRows = options.paper === 'a3' ? 60 : 42;
  const ixPerPage = options.paper === 'a3' ? 3 : 2;
  const ixCols: IxItem[][] = [];
  for (let i = 0; i < ixItems.length; i += ixRows) ixCols.push(ixItems.slice(i, i + ixRows));
  const indexPages: IxItem[][][] = [];
  for (let i = 0; i < ixCols.length; i += ixPerPage) indexPages.push(ixCols.slice(i, i + ixPerPage));

  return (
    <div className={`pr-root pr-paper-${options.paper}`}>
      <style>{pageCss}</style>

      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;500&family=Great+Vibes&display=swap" />
      <aside className="pr-toolbar pr-side" aria-label={w.settings}>
        <Link href="/dashboard/seating" className="pr-side-back">← {w.back}</Link>
        <Segment label={XW[locale].format} value={format} onChange={setFormat} items={[['pdf', 'PDF'], ['xlsx', 'Excel']]} />
        <fieldset className="pr-side-group">
          <legend>{w.include}</legend>
          {PRINT_SECTIONS.filter(section => format === 'pdf' || XLSX_SECTIONS.includes(section)).map(section => (
            <label key={section} className={`pr-side-check ${has(section) ? 'is-on' : ''}`}>
              <input type="checkbox" checked={has(section)} onChange={() => toggleSection(section)} />
              <span>{w.sections[section]}</span>
              {format === 'pdf' && has(section) && pageCounts[section] ? <small>{pageCounts[section]} {w.pages}</small> : null}
            </label>
          ))}
        </fieldset>
        {format === 'pdf' && (
          <>
            <Segment label={w.paper} value={options.paper} onChange={paper => setOptions(o => ({ ...o, paper }))}
              items={[['a4', 'A4'], ['a3', 'A3']]} />
            <Segment label={w.seatsLabel} value={showSeats ? 'on' : 'off'} onChange={v => setShowSeats(v === 'on')}
              items={[['on', w.seatsOn], ['off', w.seatsOff]]} />
          </>
        )}
        <Segment label={w.namesLabel} value={options.names} onChange={names => setOptions(o => ({ ...o, names }))}
          items={[['invite', w.namesInvite], ['nick', w.namesNick]]} />
        {data.rsvp.any && (
          <Segment label={w.rsvpLabel} value={options.rsvp ? 'on' : 'off'} onChange={v => setOptions(o => ({ ...o, rsvp: v === 'on' }))}
            items={[['on', w.on], ['off', w.off]]} />
        )}
        {options.sections.length === 0 && <p className="pr-warning" role="alert">{w.noSections}</p>}
        <div className="pr-side-foot">
          <button type="button" className="pr-btn pr-btn--primary" onClick={print}
            disabled={format === 'xlsx' ? !options.sections.some(x => XLSX_SECTIONS.includes(x)) : options.sections.length === 0}>
            {format === 'xlsx' ? XW[locale].download : `${w.print}${totalPages ? ` · ${totalPages} ${w.pages}` : ''}`}
          </button>
          {format === 'pdf' && <span className="pr-hint">{w.hint}</span>}
          {format === 'pdf' && has('tablecards') && <span className="pr-hint">{w.tentHint}</span>}
        </div>
      </aside>

      <main className="pr-main">
        {format === 'pdf' && (
          <div className="pr-main-bar">
            <nav className="pr-main-nav">
              {PRINT_SECTIONS.filter(has).map(section => (
                <button key={section} type="button" onClick={() => jumpTo(section)}>{w.sections[section]}</button>
              ))}
            </nav>
            <div className="pr-segment" role="radiogroup">
              <button type="button" className={grid ? 'is-on' : ''} onClick={() => setGrid(true)}>{w.thumbs}</button>
              <button type="button" className={!grid ? 'is-on' : ''} onClick={() => setGrid(false)}>{w.large}</button>
            </div>
          </div>
        )}
        {format === 'xlsx' && <p className="pr-xlsx-note">{XW[locale].download} — {options.sections.filter(x => XLSX_SECTIONS.includes(x)).map(x => w.sections[x]).join(', ')}</p>}

      <div ref={docRef} className={`pr-document ${showSeats ? '' : 'pr-no-seats'} ${grid ? 'is-grid' : ''} ${format === 'xlsx' ? 'is-hidden' : ''}`}
          onClick={event => { if (!grid) return; const sheet = (event.target as HTMLElement).closest('.pr-sheet'); if (sheet) { setGrid(false); requestAnimationFrame(() => sheet.scrollIntoView({ block: 'start' })); } }}>
        {has('summary') && (
          <section className="pr-sheet pr-summary" data-section="summary">
            <p className="pr-kicker">ELARIO</p>
            <h1>{w.title}</h1>
            <p className="pr-couple">{couple}</p>
            {eventLine && <p className="pr-event">{eventLine}</p>}

            <div className="pr-stats">
              <Stat label={w.invitations} value={guests.length} />
              <Stat label={w.seated} value={`${data.seated.length} / ${guests.length}`} />
              <Stat label={w.notSeated} value={data.unseated.length} tone={data.unseated.length ? 'warn' : undefined} />
              <Stat label={w.tablesCount} value={data.tables.length}
                note={`${data.totalSeats} ${w.seats} · ${Math.max(0, data.totalSeats - data.seated.length)} ${w.free}`} />
            </div>

            {showRsvp && (
              <>
                <h2 className="pr-h2">RSVP</h2>
                <div className="pr-stats">
                  <Stat label={w.coming} value={`${data.rsvp.yesPeople} ${w.people}`} note={`${data.rsvp.yesInvites} ${w.invitationsShort}`} tone="yes" />
                  <Stat label={w.declined} value={data.rsvp.no} tone={data.rsvp.no ? 'no' : undefined} />
                  <Stat label={w.pending} value={data.rsvp.pending} />
                  <Stat label={w.rsvpOff} value={data.rsvp.off} />
                </div>
              </>
            )}

            {showRsvp && data.declinedSeated.length > 0 && (
              <div className="pr-alert">
                <strong>{w.warnDeclined}: {data.declinedSeated.length}</strong>
                <ul>
                  {data.declinedSeated.map(row => (
                    <li key={row.guest.id}>{shown(row.guest)} — {tableNo(row.table.name)}{showSeats ? `, ${w.seatShort} ${row.seat}` : ''}</li>
                  ))}
                </ul>
              </div>
            )}

            <h2 className="pr-h2">{w.contents}</h2>
            <ol className="pr-contents">
              {PRINT_SECTIONS.filter(s => s !== 'summary' && has(s)).map(s => <li key={s}>{w.sections[s]}</li>)}
            </ol>
            <p className="pr-generated" suppressHydrationWarning>{w.generated}: {formatGeneratedDate(new Date())}</p>
          </section>
        )}

        {has('plan') && (
          <section className="pr-sheet pr-plan" data-section="plan">
            <header className="pr-section-head">
              <h2>{w.plan}</h2>
              <span className="pr-legend">
                <i className="is-taken" aria-hidden="true" />{w.taken}
                <i aria-hidden="true" />{w.freeLegend}
              </span>
            </header>
            <FloorPlan plan={plan} tables={showSeats ? data.tables : []} byTable={data.byTable} label={w.plan} />
          </section>
        )}

        {has('tables') && (
          <section className="pr-sheet" data-section="tables">
            <header className="pr-section-head"><h2>{w.tables}</h2><span>{couple}</span></header>
            {data.tables.length === 0 ? <p className="pr-muted">{w.noTables}</p> : (
              <div className="pr-table-grid">
                {data.tables.map(table => {
                  const rows = data.byTable.get(table.id) ?? [];
                  const expected = rows.reduce((sum, r) => sum + (r.guest.rsvpEnabled && r.guest.rsvpStatus === 'yes' ? (r.guest.rsvpGuests ?? 1) : 0), 0);
                  return (
                    <article className="pr-table-card" key={table.id}>
                      <header>
                        <h3>{tableNo(table.name)}</h3>
                        <span className="pr-occupancy">{rows.length}/{capacityOf(table)}</span>
                      </header>
                      {rows.length === 0 ? <p className="pr-muted">{w.emptyTable}</p> : (
                        <table>
                          <tbody>
                            {rows.map(row => (
                              <tr key={row.guest.id}>
                                <td className="pr-seat-no">{row.seat}</td>
                                <td>
                                  {shown(row.guest)}
                                  {row.guest.withFamily && <span className="pr-tag">{w.family}</span>}
                                </td>
                                <td className="pr-mark-cell">{rsvpMark(row.guest)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                      <footer>
                        {capacityOf(table) - rows.length > 0 && <span>{capacityOf(table) - rows.length} {w.freeSeats}</span>}
                        {showRsvp && expected > 0 && <span>{w.expected}: {expected} {w.people}</span>}
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {has('index') && indexPages.map((page, pageIndex) => (
          <section className="pr-sheet" data-section="index" key={`ix-${pageIndex}`}>
            {pageIndex === 0 && <header className="pr-section-head"><h2>{w.index}</h2><span>{w.indexHint}</span></header>}
            <div className="pr-ix-cols">
              {page.map((col, colIndex) => (
                <table className="pr-ix" key={colIndex}>
                  <thead><tr><th className="pr-ix-no">{w.idxTable}</th><th>{w.idxGuest}</th></tr></thead>
                  <tbody>
                    {col.map(item => item.kind === 'letter'
                      ? <tr className="pr-ix-letter" key={`l-${item.letter}`}><td colSpan={2}>{item.letter}</td></tr>
                      : (() => {
                        const seat = data.seatOf.get(item.guest.id);
                        return (
                          <tr key={item.guest.id}>
                            <td className="pr-ix-no">{seat ? (showSeats ? `${tableNo(seat.table.name)} - ${seat.seat}` : tableNo(seat.table.name)) : '—'}</td>
                            <td>{shown(item.guest)}</td>
                          </tr>
                        );
                      })())}
                  </tbody>
                </table>
              ))}
            </div>
          </section>
        ))}

        {has('unseated') && (
          <section className={`pr-sheet ${has('index') ? 'pr-continue' : ''}`}>
            <header className="pr-section-head"><h2>{w.unseated}</h2><span>{data.unseated.length}</span></header>
            {data.unseated.length === 0 ? <p className="pr-muted">{w.allSeated}</p> : (
              <ol className="pr-unseated">
                {[...data.unseated].sort((a, b) => compareNames(shown(a), shown(b), locale)).map(guest => (
                  <li key={guest.id}>
                    {shown(guest)}
                    {guest.withFamily && <span className="pr-tag">{w.family}</span>}
                    {rsvpMark(guest)}
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}

        {has('tablecards') && data.tables.map(table => (
          <section className="pr-sheet pr-tent" data-section="tablecards" key={`tc-${table.id}`} aria-label={w.tableCards}>
            {[true, false].map(flip => (
              <div className={`pr-tent-half ${flip ? 'is-flipped' : ''}`} key={String(flip)}>
                <TentArt />
                <div className="pr-tent-text">
                  <p className="pr-tent-kicker">{w.tableWord}</p>
                  <p className="pr-tent-no">{tableNo(table.name)}</p>
                  <p className="pr-tent-couple">{couple}</p>
                </div>
              </div>
            ))}
            <i className="pr-tent-fold" aria-hidden="true" />
          </section>
        ))}

        {has('placecards') && placeCardPages.map((cards, pageIndex) => (
          <section className="pr-sheet pr-cards pr-placecards" data-section="placecards" key={`pc-${pageIndex}`} aria-label={w.placeCards}>
            {cards.map(row => (
              <div className="pr-placecard" key={row.guest.id}>
                <p className="pr-placecard-name">{placeName(row.guest)}</p>
                <p className="pr-placecard-seat">{tableNo(row.table.name)}{showSeats ? ` · ${w.seatShort} ${row.seat}` : ''}</p>
                {row.guest.withFamily && <p className="pr-placecard-family">{w.family}</p>}
              </div>
            ))}
            {pageIndex === 0 && <p className="pr-cut-hint">{w.cut}</p>}
          </section>
        ))}
      </div>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------

/** Style A: thin double arch with olive branches on both sides. */
function TentArt() {
  const leaf = (d: string) => <path d={d} fill="#d4dcc8" />;
  return (
    <svg className="pr-tent-art" viewBox="0 0 297 105" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path d="M113 98 V42 A35.5 35.5 0 0 1 184 42 V98" fill="none" stroke="#b9975b" strokeWidth=".7" />
      <path d="M117.5 98 V43 A31 31 0 0 1 179.5 43 V98" fill="none" stroke="#b9975b" strokeWidth=".3" />
      <g fill="none" stroke="#8a9a7b" strokeWidth=".6" strokeLinecap="round">
        <path d="M106 98 C92 84 90 66 98 48" />
        {leaf('M98 56 c-7 -2 -10 -8 -9 -12 c6 1 9 7 9 12z')}{leaf('M97 68 c-8 0 -12 -5 -12 -9 c6 0 10 4 12 9z')}
        {leaf('M99 80 c-7 1 -11 -3 -12 -7 c6 -1 10 3 12 7z')}{leaf('M103 91 c-6 2 -10 -1 -12 -5 c6 -1 10 1 12 5z')}
        <path d="M191 98 C205 84 207 66 199 48" />
        {leaf('M199 56 c7 -2 10 -8 9 -12 c-6 1 -9 7 -9 12z')}{leaf('M200 68 c8 0 12 -5 12 -9 c-6 0 -10 4 -12 9z')}
        {leaf('M198 80 c7 1 11 -3 12 -7 c-6 -1 -10 3 -12 7z')}{leaf('M194 91 c6 2 10 -1 12 -5 c-6 -1 -10 1 -12 5z')}
      </g>
    </svg>
  );
}

function Segment<T extends string>({ label, value, items, onChange }: {
  label: string; value: T; items: [T, string][]; onChange: (value: T) => void;
}) {
  return (
    <div className="pr-field">
      <span className="pr-field-label">{label}</span>
      <div className="pr-segment" role="radiogroup" aria-label={label}>
        {items.map(([id, text]) => (
          <button key={id} type="button" role="radio" aria-checked={value === id}
            className={value === id ? 'is-on' : ''} onClick={() => onChange(id)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string | number; note?: string; tone?: 'yes' | 'no' | 'warn' }) {
  return (
    <div className={`pr-stat ${tone ? `is-${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function FloorPlan({ plan, tables, byTable, label }: {
  plan: SeatingPlanV2; tables: SeatingObject[]; byTable: Map<string, Seated[]>; label: string;
}) {
  // Sizes follow the venue size so seat numbers stay legible however big the hall is.
  const unit = Math.max(1, Math.max(plan.venue.width, plan.venue.height) / 1400);
  const seatR = 13 * unit;
  return (
    <div className="pr-floor">
      <svg viewBox={`0 0 ${plan.venue.width} ${plan.venue.height}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
        <rect x="0" y="0" width={plan.venue.width} height={plan.venue.height} fill="#fbfcfa" />
        {plan.venue.background && (
          <image href={plan.venue.background} x="0" y="0" width={plan.venue.width} height={plan.venue.height}
            preserveAspectRatio="none" opacity="0.55" />
        )}
        <rect x="2" y="2" width={plan.venue.width - 4} height={plan.venue.height - 4} fill="none" stroke="#c9d4cc" strokeWidth="3" strokeDasharray="12 8" />

        {plan.objects.map(object => {
          const table = isTable(object);
          const cx = object.x + object.width / 2;
          const cy = object.y + object.height / 2;
          const rows = table ? byTable.get(object.id) ?? [] : [];
          const fill = object.type === 'wall' ? '#5b6b62'
            : object.type === 'dancefloor' ? '#e7efe8'
            : object.type === 'stage' ? '#ece7dc'
            : table ? '#ffffff' : '#eef1ec';
          return (
            <g key={object.id} transform={`rotate(${object.rotation} ${cx} ${cy})`}>
              {object.type === 'column' ? (
                <circle cx={cx} cy={cy} r={Math.min(object.width, object.height) / 2} fill="#cfd8d1" stroke="#7e8f84" strokeWidth="2" />
              ) : (
                <rect x={object.x} y={object.y} width={object.width} height={object.height}
                  rx={object.type === 'round-table' ? object.width / 2 : object.type === 'oval-table' ? object.height / 2 : 8}
                  fill={fill} stroke={table ? '#1f3a2e' : '#9fb0a5'} strokeWidth={table ? 2.5 : 2} />
              )}
              {table ? (
                <>
                  <text x={cx} y={cy - 4 * unit} textAnchor="middle" fontSize={19 * unit} fontWeight="700" fill="#1f3a2e" fontFamily="Sora, DM Sans, sans-serif">{tableNo(object.name)}</text>
                  <text x={cx} y={cy + 17 * unit} textAnchor="middle" fontSize={13 * unit} fill="#4d6358" fontFamily="DM Sans, sans-serif">{rows.length}/{capacityOf(object)}</text>
                </>
              ) : object.type !== 'wall' && (
                <text x={cx} y={cy + 5 * unit} textAnchor="middle" fontSize={16 * unit} fill="#3f5248" fontFamily="DM Sans, sans-serif">{object.name}</text>
              )}
            </g>
          );
        })}

        {tables.flatMap(table => {
          const taken = new Set((byTable.get(table.id) ?? []).map(row => row.seat));
          return Array.from({ length: capacityOf(table) }, (_, index) => {
            const point = seatPoint(table, index);
            const occupied = taken.has(index + 1);
            return (
              <g key={`${table.id}-${index}`}>
                <circle cx={point.x} cy={point.y} r={seatR} fill={occupied ? '#1f3a2e' : '#ffffff'} stroke={occupied ? '#1f3a2e' : '#8fa197'} strokeWidth="1.8" />
                <text x={point.x} y={point.y + 4.5 * unit} textAnchor="middle" fontSize={12 * unit} fontWeight="700"
                  fill={occupied ? '#ffffff' : '#4d6358'} fontFamily="DM Sans, sans-serif">{index + 1}</text>
              </g>
            );
          });
        })}
      </svg>
    </div>
  );
}

/** Seat positions — the same geometry the editor draws. */
function seatPoint(table: SeatingObject, index: number) {
  const point = seatPointUnrotated(table, index);
  if (!table.rotation) return point;
  const cx = table.x + table.width / 2;
  const cy = table.y + table.height / 2;
  const angle = (table.rotation * Math.PI) / 180;
  const dx = point.x - cx;
  const dy = point.y - cy;
  return {
    x: cx + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: cy + dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

function seatPointUnrotated(table: SeatingObject, index: number) {
  const count = capacityOf(table);
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  if (table.type === 'round-table' || table.type === 'oval-table') {
    return {
      x: table.x + table.width / 2 + Math.cos(angle) * (table.width / 2 + 23),
      y: table.y + table.height / 2 + Math.sin(angle) * (table.height / 2 + 23),
    };
  }
  // Rectangular tables: seats split over the four sides in proportion to their
  // length, centred and evenly spaced on each side.
  const { top, right, bottom } = rectSideCounts(count, table.width, table.height);
  const gap = 24;
  if (index < top) {
    return { x: table.x + ((index + 0.5) * table.width) / top, y: table.y - gap };
  }
  if (index < top + right) {
    const i = index - top;
    return { x: table.x + table.width + gap, y: table.y + ((i + 0.5) * table.height) / right };
  }
  if (index < top + right + bottom) {
    const i = index - top - right;
    return { x: table.x + table.width - ((i + 0.5) * table.width) / bottom, y: table.y + table.height + gap };
  }
  const left = count - top - right - bottom;
  const i = index - top - right - bottom;
  return { x: table.x - gap, y: table.y + table.height - ((i + 0.5) * table.height) / left };
}

/** How many seats go on each side of a rectangular table (top, right, bottom, left). */
function rectSideCounts(count: number, width: number, height: number) {
  const across = Math.min(Math.floor(count / 2), Math.round((count * width) / (2 * (width + height))));
  const top = across;
  const bottom = across;
  const rest = count - top - bottom;
  const right = Math.ceil(rest / 2);
  return { top, right, bottom, left: rest - right };
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** First letter for the index; Azerbaijani i/ı handled without relying on browser locale data. */
function initialOf(name: string) {
  const ch = name.trim().charAt(0);
  if (ch === 'i') return 'İ';
  if (ch === 'ı') return 'I';
  return ch.toUpperCase() || '#';
}

function groupByLetter(guests: PrintGuest[], shown: (g: PrintGuest) => string): [string, PrintGuest[]][] {
  const groups: [string, PrintGuest[]][] = [];
  for (const guest of guests) {
    const letter = initialOf(shown(guest));
    const last = groups[groups.length - 1];
    if (last && last[0] === letter) last[1].push(guest);
    else groups.push([letter, [guest]]);
  }
  return groups;
}

/** "Masa 2" before "Masa 10". */
function naturalCompare(a: string, b: string, locale: string) {
  const pad = (s: string) => s.replace(/\d+/g, d => d.padStart(8, '0'));
  return compareNames(pad(a), pad(b), locale);
}

/** Same output on the server (Node ICU) and in every browser: dd.mm.yyyy in Baku time. */
function formatGeneratedDate(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Baku',
  }).formatToParts(date);
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return `${get('day')}.${get('month')}.${get('year')}`;
}

// Browsers ship without Azerbaijani collation while Node has it, so localeCompare(…, 'az')
// sorts differently on server and client. Sort by the Azerbaijani alphabet explicitly.
const AZ_ALPHABET = 'aAbBcCçÇdDeEəƏfFgGğĞhHxXıIiİjJkKqQlLmMnNoOöÖpPrRsSşŞtTuUüÜvVyYzZ';
function azKey(value: string) {
  return Array.from(value.trim(), ch => {
    const index = AZ_ALPHABET.indexOf(ch);
    if (index !== -1) return String.fromCharCode(0x100 + Math.floor(index / 2));
    return /\s/.test(ch) ? ' ' : String.fromCharCode(0x200 + (ch.codePointAt(0) ?? 0));
  }).join('');
}
function compareNames(a: string, b: string, locale: string) {
  if (locale !== 'az') return a.localeCompare(b, locale);
  const ka = azKey(a), kb = azKey(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}


/** PDF shows only the number from a table name ("ВАФЛЯ 13" → "13"); names without digits stay as they are. */
function tableNo(name: string) {
  return name.match(/\d+/)?.[0] ?? name;
}

const XW = {
  az: { format: 'Format', download: 'Excel yüklə', rsvp: 'Cavab', groom: 'Bəy tərəfi', bride: 'Gəlin tərəfi', byTables: 'Masalar üzrə', byTablesHead: 'MASALAR ÜZRƏ', table: 'MASA', alpha: 'Əlifba ilə', alphaHead: 'ƏLİFBA İLƏ', unseated: 'Yersiz', summary: 'Xülasə', totalSeats: 'Ümumi yer', freeSeats: 'Boş yer' },
  ru: { format: 'Формат', download: 'Скачать Excel', rsvp: 'Ответ', groom: 'Сторона жениха', bride: 'Сторона невесты', byTables: 'По столам', byTablesHead: 'ПО СТОЛАМ', table: 'СТОЛ', alpha: 'По алфавиту', alphaHead: 'ПО АЛФАВИТУ', unseated: 'Без места', summary: 'Сводка', totalSeats: 'Всего мест', freeSeats: 'Свободно мест' },
  en: { format: 'Format', download: 'Download Excel', rsvp: 'RSVP', groom: "Groom's side", bride: "Bride's side", byTables: 'By table', byTablesHead: 'BY TABLE', table: 'TABLE', alpha: 'A–Z', alphaHead: 'A–Z', unseated: 'No seat', summary: 'Summary', totalSeats: 'Total seats', freeSeats: 'Free seats' },
};
