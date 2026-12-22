/**
 * Safe, streaming-friendly (statement-level) parser for phpMyAdmin MySQL dumps.
 * Pure TypeScript with zero external dependencies so `scripts/migrate-from-legacy.ts`
 * and offline snapshot generation share the exact same parser.
 *
 * Handles:
 * - single-quoted strings with MySQL backslash escapes (\' , \\ , \" , \n, \r, \t, \0, \b, \Z, \/ etc.) and doubled '' quotes
 * - backtick identifiers (with doubled `` escapes)
 * - `-- ` line comments (only when followed by whitespace/EOL), `#` comments, `/* ... *\/` comments (skipped)
 * - INSERT INTO `t` (`c1`, ...) VALUES (...), (...) batches of arbitrary size
 * - NULL literal vs 'NULL' string vs quoted numeric strings vs numbers
 * - tinyint(1) -> boolean and '0000-00-00' / '0000-00-00 00:00:00' -> null conversion helpers
 */

export interface ColumnInfo {
  name: string;
  definition: string;
  type: string; // e.g. 'int', 'varchar(255)', 'longtext', 'enum(\'draft\',\'published\',\'archived\')'
  nullable: boolean;
  hasDefault: boolean;
  defaultValue: string | number | boolean | null;
  autoIncrement: boolean;
  isTinyInt1: boolean;
}

export interface TableDefinition {
  name: string;
  columns: ColumnInfo[];
  body: string;
  tail: string;
}

export interface ParsedDump {
  tables: Record<string, TableDefinition>;
  rows: Record<string, Record<string, unknown>[]>;
  primaryKeys: Record<string, string[]>;
  indexes: Record<string, { name: string; columns: string[] }[]>;
  foreignKeyConstraints: string[];
  autoIncrementValues: Record<string, number | null>;
  statementCount: number;
}

function isWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f';
}

/** Splits raw SQL into statements at top-level semicolons outside strings/comments/backticks. */
export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let buf = '';
  const n = sql.length;
  let i = 0;

  while (i < n) {
    const ch = sql[i];

    // line comment -- (followed by space or newline)
    if (ch === '-' && sql[i + 1] === '-' && (i + 2 >= n || isWhitespace(sql[i + 2]))) {
      const nl = sql.indexOf('\n', i);
      i = nl === -1 ? n : nl;
      continue;
    }
    // hash comment
    if (ch === '#') {
      const nl = sql.indexOf('\n', i);
      i = nl === -1 ? n : nl;
      continue;
    }
    // block comment (including /*! ... */ versioned directives, which are SET statements here)
    if (ch === '/' && sql[i + 1] === '*') {
      const close = sql.indexOf('*/', i + 2);
      i = close === -1 ? n : close + 2;
      continue;
    }

    if (ch === '`') {
      buf += '`';
      i++;
      while (i < n) {
        buf += sql[i];
        if (sql[i] === '`') {
          i++;
          if (i < n && sql[i] === '`') {
            buf += '`';
            i++;
            continue;
          }
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === "'") {
      buf += "'";
      i++;
      while (i < n) {
        const c = sql[i];
        if (c === '\\' && i + 1 < n) {
          buf += c + sql[i + 1];
          i += 2;
          continue;
        }
        if (c === "'") {
          buf += "'";
          i++;
          if (i < n && sql[i] === "'") {
            buf += "'";
            i++;
            continue;
          }
          break;
        }
        buf += c;
        i++;
      }
      continue;
    }

    if (ch === ';') {
      const trimmed = buf.trim();
      if (trimmed.length > 0) statements.push(trimmed);
      buf = '';
      i++;
      continue;
    }

    buf += ch;
    i++;
  }
  const tail = buf.trim();
  if (tail.length > 0) statements.push(tail);
  return statements;
}

function unescapeMysqlString(rawBody: string): string {
  let out = '';
  for (let i = 0; i < rawBody.length; i++) {
    const c = rawBody[i];
    if (c === '\\' && i + 1 < rawBody.length) {
      const next = rawBody[i + 1];
      switch (next) {
        case 'n': out += '\n'; break;
        case 'r': out += '\r'; break;
        case 't': out += '\t'; break;
        case 'b': out += '\b'; break;
        case '0': out += '\0'; break;
        case 'Z': out += '\u001a'; break;
        default: out += next; // handles \\, \', \", \/, and any other escaped char -> literal char
      }
      i++;
      continue;
    }
    if (c === "'" && rawBody[i + 1] === "'") {
      out += "'";
      i++;
      continue;
    }
    out += c;
  }
  return out;
}

function decodeQuotedTokenAt(s: string, start: number): { value: string; end: number } {
  // s[start] must be "'"
  let i = start + 1;
  const n = s.length;
  let out = '';
  while (i < n) {
    const c = s[i];
    if (c === '\\' && i + 1 < n) {
      const next = s[i + 1];
      switch (next) {
        case 'n': out += '\n'; break;
        case 'r': out += '\r'; break;
        case 't': out += '\t'; break;
        case 'b': out += '\b'; break;
        case '0': out += '\0'; break;
        case 'Z': out += '\u001a'; break;
        default: out += next; // \\ -> \, \' -> ', \" -> ", \/ -> /
      }
      i += 2;
      continue;
    }
    if (c === "'") {
      if (s[i + 1] === "'") {
        out += "'";
        i += 2;
        continue;
      }
      i++;
      break;
    }
    out += c;
    i++;
  }
  return { value: out, end: i };
}

function splitTopLevelCommaList(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inBacktick = false;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inSingle) {
      cur += ch;
      if (ch === '\\' && i + 1 < s.length) {
        cur += s[i + 1];
        i++;
      } else if (ch === "'") {
        if (s[i + 1] === "'") {
          cur += "'";
          i++;
        } else {
          inSingle = false;
        }
      }
      continue;
    }
    if (inBacktick) {
      cur += ch;
      if (ch === '`') inBacktick = false;
      continue;
    }
    if (ch === "'") { inSingle = true; cur += ch; continue; }
    if (ch === '`') { inBacktick = true; cur += ch; continue; }
    if (ch === '(') { depth++; cur += ch; continue; }
    if (ch === ')') { depth--; cur += ch; continue; }
    if (ch === ',' && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function parseColumnDefinition(colName: string, restOfLine: string): ColumnInfo {
  const def = restOfLine.replace(/,$/, '').trim();
  // Parse type: either enum(...) with balanced parens or word[(size[,scale])] plus optional CHARACTER SET/COLLATE? Take leading type expression before keywords like NOT/NULL/DEFAULT/CHARACTER/COLLATE/ON/COMMENT
  let typeEnd = 0;
  while (typeEnd < def.length) {
    while (typeEnd < def.length && (def[typeEnd] === ' ' || def[typeEnd] === '\t')) typeEnd++;
    if (typeEnd >= def.length) break;
    if (def[typeEnd] === '(') {
      // find matching close paren (respecting single quotes inside enum)
      let d = 1;
      let j = typeEnd + 1;
      let inS = false;
      while (j < def.length && d > 0) {
        const cj = def[j];
        if (inS) {
          if (cj === '\\') { j += 2; continue; }
          if (cj === "'") inS = false;
        } else {
          if (cj === "'") inS = true;
          else if (cj === '(') d++;
          else if (cj === ')') d--;
        }
        j++;
      }
      typeEnd = j;
      break;
    }
    const spaceIdx = def.indexOf(' ', typeEnd);
    if (spaceIdx === -1) { typeEnd = def.length; break; }
    const token = def.slice(typeEnd, spaceIdx).toUpperCase();
    typeEnd = spaceIdx;
    if (token === 'CHARACTER' || token === 'COLLATE' || token === 'NOT' || token === 'DEFAULT' || token === 'COMMENT' || token === 'ON' || token === 'PRIMARY') {
      break;
    }
  }
  const baseType = def.slice(0, typeEnd).trim();
  // Types like `double unsigned` not present; keep simple baseType trimmed
  const upperDef = def.toUpperCase();
  const nullable = !upperDef.includes('NOT NULL');
  const autoIncrement = upperDef.includes('AUTO_INCREMENT');
  let hasDefault = false;
  let defaultValue: string | number | boolean | null = null;
  const dm = def.match(/\bDEFAULT\s+('(?:\\.|''|[^'])*'|[^\s,]+)/i);
  if (dm) {
    hasDefault = true;
    const tok = dm[1];
    if (tok.startsWith("'")) {
      defaultValue = decodeQuotedTokenAt(tok, 0).value;
    } else if (tok.toUpperCase() === 'NULL') {
      defaultValue = null;
    } else if (/^-?\d+$/.test(tok)) {
      defaultValue = Number(tok);
    } else {
      defaultValue = tok;
    }
  }
  const isTinyInt1 = /^tinyint\(1\)(?:\s|$)/i.test(baseType);
  return {
    name: colName,
    definition: def,
    type: baseType,
    nullable,
    hasDefault,
    defaultValue,
    autoIncrement,
    isTinyInt1,
  };
}

function parseTupleAt(s: string, start: number): { values: (string | number | null | boolean)[]; end: number } {
  // s[start] === '('
  const n = s.length;
  let i = start + 1;
  const values: (string | number | null | boolean)[] = [];

  while (true) {
    while (i < n && isWhitespace(s[i])) i++;
    if (i >= n) throw new Error('Unexpected end of dump inside VALUES tuple');
    if (s[i] === "'") {
      const { value, end } = decodeQuotedTokenAt(s, i);
      values.push(value);
      i = end;
    } else {
      let j = i;
      while (j < n && s[j] !== ',' && s[j] !== ')') j++;
      const tok = s.slice(i, j).trim();
      if (tok.toUpperCase() === 'NULL') values.push(null);
      else if (tok.toUpperCase() === 'TRUE') values.push(true);
      else if (tok.toUpperCase() === 'FALSE') values.push(false);
      else if (/^-?\d+$/.test(tok)) values.push(Number(tok));
      else if (/^-?\d+\.\d+$/.test(tok)) values.push(Number(tok));
      else values.push(tok);
      i = j;
    }
    while (i < n && isWhitespace(s[i])) i++;
    if (i < n && s[i] === ',') { i++; continue; }
    if (i < n && s[i] === ')') { i++; break; }
    throw new Error(`Malformed VALUES tuple near offset ${i}: ${s.slice(i, i + 60)}`);
  }
  return { values, end: i };
}

export function parseMysqlDump(sql: string): ParsedDump {
  const statements = splitSqlStatements(sql);
  const tables: Record<string, TableDefinition> = {};
  const rows: Record<string, Record<string, unknown>[]> = {};
  const primaryKeys: Record<string, string[]> = {};
  const indexes: Record<string, { name: string; columns: string[] }[]> = {};
  const foreignKeyConstraints: string[] = [];
  const autoIncrementValues: Record<string, number | null> = {};

  for (const st of statements) {
    const cm = st.match(/^CREATE TABLE\s+`([^`]+)`\s*\(/i);
    if (cm) {
      const name = cm[1];
      const openIdx = st.indexOf('(', cm.index ?? 0);
      // find matching close paren respecting quotes/backticks
      let depth = 0, inS = false, inB = false, endIdx = -1;
      for (let i = openIdx; i < st.length; i++) {
        const c = st[i];
        if (inS) {
          if (c === '\\') { i++; continue; }
          if (c === "'") { if (st[i + 1] === "'") i++; else inS = false; }
          continue;
        }
        if (inB) { if (c === '`') inB = false; continue; }
        if (c === "'") { inS = true; continue; }
        if (c === '`') { inB = true; continue; }
        if (c === '(') depth++;
        else if (c === ')') { depth--; if (depth === 0) { endIdx = i; break; } }
      }
      if (endIdx === -1) throw new Error(`Unclosed CREATE TABLE definition for ${name}`);
      const body = st.slice(openIdx + 1, endIdx);
      const tail = st.slice(endIdx + 1).trim().replace(/;$/, '').trim();
      const columns: ColumnInfo[] = [];
      for (const piece of splitTopLevelCommaList(body)) {
        const m = piece.match(/^`([^`]+)`\s+([\s\S]+)$/);
        if (m) {
          columns.push(parseColumnDefinition(m[1], m[2]));
        }
      }
      tables[name] = { name, columns, body, tail };
      rows[name] = rows[name] ?? [];
      continue;
    }

    const im = st.match(/^INSERT INTO\s+`([^`]+)`\s*\(/i);
    if (im) {
      const name = im[1];
      const openCols = st.indexOf('(', im.index ?? 0);
      const closeCols = st.indexOf(')', openCols);
      const colsBlock = st.slice(openCols + 1, closeCols);
      const colNames = splitTopLevelCommaList(colsBlock).map((c) => c.replace(/`/g, '').trim());
      const valKeyword = st.slice(closeCols + 1).match(/^\s*VALUES\s*/i);
      if (!valKeyword) throw new Error(`INSERT without VALUES clause for ${name}`);
      let i = closeCols + 1 + valKeyword[0].length;
      rows[name] = rows[name] ?? [];
      const target = rows[name];
      while (i < st.length) {
        while (i < st.length && (isWhitespace(st[i]) || st[i] === ',')) i++;
        if (i >= st.length) break;
        if (st[i] !== '(') throw new Error(`Expected '(' for row tuple in ${name} at ${i}: ${st.slice(i, i + 40)}`);
        const { values, end } = parseTupleAt(st, i);
        i = end;
        if (values.length !== colNames.length) {
          throw new Error(`Column count mismatch in ${name}: got ${values.length} values for ${colNames.length} columns`);
        }
        const row: Record<string, unknown> = {};
        for (let k = 0; k < colNames.length; k++) row[colNames[k]] = values[k];
        target.push(row);
      }
      continue;
    }

    const am = st.match(/^ALTER TABLE\s+`([^`]+)`\s*([\s\S]+)$/i);
    if (am) {
      const t = am[1];
      const body = am[2].replace(/\s+/g, ' ');
      if (/ADD\s+CONSTRAINT/i.test(body)) foreignKeyConstraints.push(st);
      for (const part of body.split(/,\s*(?=(?:ADD|MODIFY)\b)/i)) {
        const pk = part.match(/ADD PRIMARY KEY\s*\(([^)]+)\)/i);
        if (pk) primaryKeys[t] = pk[1].split(',').map((x) => x.trim().replace(/`/g, ''));
        const key = part.match(/ADD (?:UNIQUE\s+)?KEY\s+`([^`]+)`\s*\(([^)]+)\)/i);
        if (key) {
          (indexes[t] ??= []).push({ name: key[1], columns: key[2].split(',').map((x) => x.trim().replace(/`/g, '')) });
        }
        const ai = part.match(/MODIFY\s+`(\w+)`\s+int\s+NOT\s+NULL\s+AUTO_INCREMENT(?:,\s*AUTO_INCREMENT=(\d+))?/i);
        if (ai) autoIncrementValues[t] = ai[2] ? Number(ai[2]) : null;
      }
    }
  }

  return {
    tables,
    rows,
    primaryKeys,
    indexes,
    foreignKeyConstraints,
    autoIncrementValues,
    statementCount: statements.length,
  };
}

export function normalizeLegacyDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s || s === '0000-00-00' || s.startsWith('0000-00-00 ')) return null;
  return s.slice(0, 10);
}

export function normalizeLegacyTimestamp(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s || s.startsWith('0000-00-00')) return null;
  // Keep MySQL DATETIME/TIMESTAMP string in ISO-ish form with +00:00 (dump uses `SET time_zone = "+00:00"`)
  const iso = s.includes('T') ? s : s.replace(' ', 'T');
  return `${iso}+00:00`;
}

export function applyTinyInt1Conversion(row: Record<string, unknown>, columns: ColumnInfo[]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };
  for (const col of columns) {
    if (col.isTinyInt1 && out[col.name] !== null && out[col.name] !== undefined) {
      out[col.name] = Boolean(Number(out[col.name]));
    }
  }
  return out;
}

export function parseMysqlDumpFileContent(text: string): ParsedDump {
  return parseMysqlDump(text);
}
