import { departments, type Department, type Student } from '@/lib/university'

export type ImportableStudent = Pick<Student, 'id' | 'name' | 'email' | 'dob' | 'department' | 'gpa'>

export type StudentCsvRow = {
  rowNumber: number
  student: ImportableStudent
  issues: string[]
}

type CsvResult = { rows: StudentCsvRow[]; error?: string }

const requiredColumns = ['id', 'name', 'email', 'dob', 'department', 'gpa'] as const
const columnAliases: Record<(typeof requiredColumns)[number], string[]> = {
  id: ['id', 'studentid', 'studentnumber'],
  name: ['name', 'fullname', 'studentname'],
  email: ['email', 'emailaddress'],
  dob: ['dob', 'dateofbirth', 'birthdate'],
  department: ['department', 'major'],
  gpa: ['gpa', 'gradepointaverage'],
}

function readCsvRecords(input: string) {
  const records: string[][] = []
  let record: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index]
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        cell += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        cell += character
      }
      continue
    }

    if (character === '"') {
      if (cell.trim()) throw new Error(`Unexpected quote near character ${index + 1}.`)
      cell = ''
      quoted = true
    } else if (character === ',') {
      record.push(cell)
      cell = ''
    } else if (character === '\n' || character === '\r') {
      record.push(cell)
      records.push(record)
      record = []
      cell = ''
      if (character === '\r' && input[index + 1] === '\n') index += 1
    } else {
      cell += character
    }
  }

  if (quoted) throw new Error('A quoted value is missing its closing quote.')
  if (cell.length || record.length) {
    record.push(cell)
    records.push(record)
  }
  return records
}

function isValidDateOfBirth(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return false
  return value < new Date().toISOString().slice(0, 10)
}

export function parseStudentCsv(input: string, existingStudents: Student[]): CsvResult {
  if (input.length > 1_000_000) return { rows: [], error: 'The CSV is too large. Choose a file under 1 MB.' }

  let records: string[][]
  try {
    records = readCsvRecords(input.replace(/^\uFEFF/, ''))
  } catch (error) {
    return { rows: [], error: error instanceof Error ? error.message : 'The CSV could not be read.' }
  }

  const header = records.shift()
  if (!header?.length) return { rows: [], error: 'The CSV is empty. Include a header row and at least one student.' }

  const normalizedHeaders = header.map((value) => value.trim().toLowerCase().replace(/[^a-z0-9]/g, ''))
  const columnIndexes: Partial<Record<(typeof requiredColumns)[number], number>> = {}
  for (const column of requiredColumns) {
    const matches = normalizedHeaders.flatMap((value, index) => columnAliases[column].includes(value) ? [index] : [])
    if (matches.length > 1) return { rows: [], error: `The CSV has more than one column for ${column}. Keep a single matching header.` }
    if (matches.length === 1) columnIndexes[column] = matches[0]
  }

  const missingColumns = requiredColumns.filter((column) => columnIndexes[column] === undefined)
  if (missingColumns.length) return { rows: [], error: `Missing required column${missingColumns.length > 1 ? 's' : ''}: ${missingColumns.join(', ')}.` }

  const dataRecords = records.filter((row) => row.some((value) => value.trim()))
  if (!dataRecords.length) return { rows: [], error: 'No student rows were found under the header.' }
  if (dataRecords.length > 1000) return { rows: [], error: 'A single import can contain up to 1,000 student rows.' }

  const existingIds = new Set(existingStudents.map((student) => student.id))
  const existingEmails = new Set(existingStudents.map((student) => student.email.trim().toLowerCase()))
  const seenIds = new Set<number>()
  const seenEmails = new Set<string>()

  const rows = dataRecords.map((values, index): StudentCsvRow => {
    const valueFor = (column: (typeof requiredColumns)[number]) => values[columnIndexes[column] as number]?.trim() ?? ''
    const rawId = valueFor('id')
    const rawName = valueFor('name')
    const email = valueFor('email').toLowerCase()
    const dob = valueFor('dob')
    const rawDepartment = valueFor('department')
    const rawGpa = valueFor('gpa')
    const id = rawId ? Number(rawId) : Number.NaN
    const gpa = rawGpa ? Number(rawGpa) : Number.NaN
    const department = departments.find((item) => item.toLowerCase() === rawDepartment.toLowerCase())
    const issues: string[] = []

    if (!Number.isSafeInteger(id) || id < 1) issues.push('ID must be a positive whole number.')
    else if (existingIds.has(id) || seenIds.has(id)) issues.push(`Student ID ${id} is already in use.`)
    if (Number.isSafeInteger(id) && id > 0) seenIds.add(id)

    if (rawName.trim().length < 2) issues.push('Name must contain at least two characters.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) issues.push('Email address is invalid.')
    else if (existingEmails.has(email) || seenEmails.has(email)) issues.push(`Email ${email} is already in use.`)
    if (email) seenEmails.add(email)

    if (!isValidDateOfBirth(dob)) issues.push('Date of birth must be a valid past date in YYYY-MM-DD format.')
    if (!department) issues.push('Department must match one of the university departments.')
    if (!Number.isFinite(gpa) || gpa < 0 || gpa > 4) issues.push('GPA must be between 0.00 and 4.00.')

    return {
      rowNumber: index + 2,
      student: {
        id,
        name: rawName.trim(),
        email,
        dob,
        department: department ?? departments[0] as Department,
        gpa,
      },
      issues,
    }
  })

  return { rows }
}
