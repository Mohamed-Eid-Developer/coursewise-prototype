'use client'

import { useState } from 'react'
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { UniversityData } from '@/lib/university'
import { parseStudentCsv, type ImportableStudent, type StudentCsvRow } from '@/lib/student-csv'

type Props = {
  open: boolean
  data: UniversityData
  onClose: () => void
  onImport: (students: ImportableStudent[]) => number
}

export function StudentCsvImport({ open, data, onClose, onImport }: Props) {
  const [rows, setRows] = useState<StudentCsvRow[]>([])
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')

  if (!open) return null

  const validRows = rows.filter((row) => row.issues.length === 0)
  const invalidRows = rows.length - validRows.length

  const readFile = async (file?: File) => {
    if (!file) return
    setRows([])
    setFileName(file.name)
    setError('')
    if (!file.name.toLowerCase().endsWith('.csv')) return setError('Choose a .csv file to continue.')
    if (file.size > 1_000_000) return setError('The CSV is too large. Choose a file under 1 MB.')
    try {
      const result = parseStudentCsv(await file.text(), data.students)
      if (result.error) setError(result.error)
      else setRows(result.rows)
    } catch {
      setError('This file could not be read. Try saving it as a UTF-8 CSV and selecting it again.')
    }
  }

  const downloadTemplate = () => {
    const template = [
      'id,name,email,dob,department,gpa',
      '128,Jamie Rivera,jamie.rivera@northstar.edu,2004-06-12,Computer Science,3.65',
      '',
    ].join('\n')
    const url = URL.createObjectURL(new Blob([template], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'student-import-template.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const submit = () => {
    const imported = onImport(validRows.map((row) => row.student))
    if (imported > 0) {
      setRows([])
      setFileName('')
      setError('')
      onClose()
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="student-import-title" aria-describedby="student-import-description">
        <header className="modal-header">
          <div>
            <h2 id="student-import-title">Import students from CSV</h2>
            <p id="student-import-description">Review records before adding them to the student directory.</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X /></button>
        </header>

        <div className="csv-import-body">
          <div className="csv-import-instructions">
            <div>
              <strong>Required columns</strong>
              <p>Student ID, name, email, date of birth, department, and GPA. Use YYYY-MM-DD dates and a GPA from 0 to 4.</p>
            </div>
            <Button variant="outline" type="button" onClick={downloadTemplate}><Download data-icon="inline-start" /> Download CSV template</Button>
          </div>

          <label
            className="csv-dropzone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); void readFile(event.dataTransfer.files[0]) }}
          >
            <input
              className="sr-only"
              type="file"
              accept=".csv,text/csv"
              aria-label="Choose a student CSV file"
              onChange={(event) => { void readFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }}
            />
            <span className="csv-drop-icon"><FileSpreadsheet aria-hidden="true" /></span>
            <span className="csv-drop-copy"><strong>{fileName || 'Choose a CSV file'}</strong><small>Drop it here or browse · UTF-8 · up to 1 MB and 1,000 rows</small></span>
            <span className="csv-browse-label">Browse files</span>
          </label>

          {error && <p className="csv-import-error" role="alert">{error}</p>}

          {rows.length > 0 && (
            <section className="csv-review" aria-live="polite" aria-label="CSV import preview">
              <div className="csv-review-heading">
                <div><strong>Import preview</strong><small>{rows.length} student {rows.length === 1 ? 'row' : 'rows'} found</small></div>
                <div className="csv-review-counts"><span>{validRows.length} ready</span><span>{invalidRows} skipped</span></div>
              </div>
              <div className="csv-preview-list">
                {rows.slice(0, 6).map((row) => (
                  <div className="csv-preview-row" key={row.rowNumber}>
                    <span className="csv-preview-row-number">Row {row.rowNumber}</span>
                    <span className="csv-preview-student"><strong>{row.student.name || 'Unnamed student'}</strong><small>{row.student.email || 'No email'} · ID {Number.isFinite(row.student.id) ? row.student.id : '—'}</small></span>
                    <span className={`csv-preview-status${row.issues.length ? ' invalid' : ''}`}>{row.issues.length ? 'Review' : 'Ready'}</span>
                    {row.issues.length > 0 && <small className="csv-preview-issues">{row.issues.slice(0, 2).join(' ')}</small>}
                  </div>
                ))}
              </div>
              {rows.length > 6 && <p className="csv-preview-more">Showing 6 of {rows.length} rows. All rows are included in the validation summary.</p>}
              {invalidRows > 0 && <p className="csv-skip-note">Rows with errors will be skipped; valid rows can still be imported.</p>}
            </section>
          )}

          <div className="form-actions">
            <Button variant="outline" type="button" onClick={onClose}>Cancel</Button>
            <Button type="button" onClick={submit} disabled={validRows.length === 0}><Upload data-icon="inline-start" /> Import {validRows.length} {validRows.length === 1 ? 'student' : 'students'}</Button>
          </div>
        </div>
      </section>
    </div>
  )
}
