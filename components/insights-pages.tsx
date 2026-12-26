'use client'

import { useMemo, useState } from 'react'
import { Activity as ActivityIcon, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Bell, BookOpen, Check, ChevronDown, Download, GraduationCap, PieChart as PieIcon, RotateCcw, Search, ShieldCheck, SlidersHorizontal, Sparkles, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { ageFromDob, departmentCode, departments, initials, shortDate, fullDateTime, type Activity, type UniversityData } from '@/lib/university'

type Section = 'Overview' | 'Students' | 'Courses' | 'Instructors' | 'Enrollments' | 'Reports & Analytics' | 'Activity Logs' | 'Settings'
type Stats = { students: number; courses: number; instructors: number; enrollments: number; averageGpa: number; mostPopular: UniversityData['courses'][number] | null; leastPopular: UniversityData['courses'][number] | null; averagePerCourse: number }
type Preferences = { compactRows: boolean; emailAlerts: boolean; assignmentAlerts: boolean; enrollmentAlerts: boolean }

const chartPalette = ['#5264d8', '#278b7c', '#8e9adc', '#bbc1d8']
const departmentNames: Record<string, string> = { 'Computer Science': 'Computer Science', 'Artificial Intelligence': 'Artificial Intelligence', 'Information Technology': 'Information Technology', 'Information Systems': 'Information Systems' }

function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading-row"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>{action && <div className="heading-actions">{action}</div>}</div>
}

function StatCard({ icon: Icon, label, value, note, tone = 'indigo' }: { icon: typeof Users; label: string; value: string | number; note: string; tone?: 'indigo' | 'teal' | 'navy' | 'lavender' }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon /></div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-note"><span className="neutral-indicator" />{note}</span></article>
}

function MetricTooltip({ active, payload, label }: { active?: boolean; payload?: { value?: number; name?: string; color?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{label ?? payload[0].name}</strong><span>{payload[0].value} {payload[0].name === 'Students' ? 'students' : 'records'}</span></div>
}

export function OverviewPage({ data, stats, onNavigate }: { data: UniversityData; stats: Stats; onNavigate: (section: Section) => void }) {
  const departmentData = departments.map((department) => ({ name: departmentNames[department], short: departmentCode[department], value: data.students.filter((student) => student.department === department).length })).filter((item) => item.value > 0)
  const courseData = [...data.courses].sort((a, b) => b.studentIds.length - a.studentIds.length).map((course) => ({ name: course.name.split(' · ')[0], fullName: course.name, students: course.studentIds.length, capacity: course.capacity }))
  const gpaData = [
    { range: '3.70–4.00', students: data.students.filter((student) => student.gpa >= 3.7).length },
    { range: '3.00–3.69', students: data.students.filter((student) => student.gpa >= 3 && student.gpa < 3.7).length },
    { range: '2.00–2.99', students: data.students.filter((student) => student.gpa >= 2 && student.gpa < 3).length },
    { range: '0.00–1.99', students: data.students.filter((student) => student.gpa < 2).length },
  ]
  const topStudents = [...data.students].sort((a, b) => b.gpa - a.gpa || a.name.localeCompare(b.name)).slice(0, 4)
  const recentStudents = [...data.students].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4)
  const recentCourses = [...data.courses].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3)
  const chartTotal = departmentData.reduce((sum, item) => sum + item.value, 0)

  return <>
    <PageIntro eyebrow="UNIVERSITY AT A GLANCE" title="Good morning, Admin" description="Here’s the pulse of Northstar University for Fall 2026." action={<Button variant="outline" onClick={() => onNavigate('Reports & Analytics')}><BarChart3 data-icon="inline-start" /> View reports</Button>} />
    <section className="welcome-banner"><div className="welcome-copy"><span className="welcome-chip"><span className="welcome-pulse" />ACADEMIC YEAR 2026–27</span><h2 className="font-serif">A clear view of campus,<br />all in one place.</h2><p>Manage students, courses, and faculty with current enrollment data and a live activity trail.</p><div className="welcome-actions"><Button onClick={() => onNavigate('Enrollments')}>Manage enrollments <ArrowRight data-icon="inline-end" /></Button><span><ShieldCheck /> Data synced locally</span></div></div><div className="welcome-graphic" role="group" aria-label="Current course enrollment preview"><div className="welcome-preview-heading"><span><small>FALL 2026</small><strong>Course enrollment</strong></span><span className="welcome-live-pill"><i />Live</span></div>{courseData.slice(0, 3).map((course) => <div className="welcome-course-row" key={course.name}><span><strong>{course.name}</strong><small>{course.students} / {course.capacity} seats</small></span><span className="welcome-course-meter"><i style={{ width: `${Math.min(100, course.capacity ? course.students / course.capacity * 100 : 0)}%` }} /></span></div>)}</div></section>
    <section className="stats-grid" aria-label="University statistics"><StatCard icon={Users} label="Total students" value={stats.students} note="Across 4 departments" tone="indigo" /><StatCard icon={BookOpen} label="Active courses" value={stats.courses} note="In the current catalog" tone="navy" /><StatCard icon={GraduationCap} label="Instructors" value={stats.instructors} note="Faculty directory" tone="teal" /><StatCard icon={ActivityIcon} label="Enrollments" value={stats.enrollments} note="Active registrations" tone="lavender" /><StatCard icon={Sparkles} label="Average GPA" value={stats.students ? stats.averageGpa.toFixed(2) : '—'} note="On a 4.00 scale" tone="teal" /></section>
    <section className="dashboard-chart-grid"><article className="panel chart-panel department-panel"><div className="panel-heading"><div><p className="eyebrow">STUDENT BODY</p><h2>By department</h2><p>Academic program distribution</p></div><span className="panel-icon"><PieIcon /></span></div>{data.students.length ? <div className="donut-layout"><div className="donut-chart-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={departmentData} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="88%" paddingAngle={3} stroke="none">{departmentData.map((entry, index) => <Cell key={entry.name} fill={chartPalette[index % chartPalette.length]} />)}</Pie><Tooltip content={<MetricTooltip />} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{chartTotal}</strong><small>students</small></div></div><div className="department-legend">{departments.map((department, index) => { const count = data.students.filter((student) => student.department === department).length; return <div className="legend-row" key={department}><span className="legend-dot" style={{ background: chartPalette[index] }} /><span>{departmentCode[department]} <small>{department}</small></span><strong>{count}</strong></div> })}</div></div> : <div className="chart-empty">Add students to see department distribution.</div>}</article>
      <article className="panel chart-panel enrollment-panel"><div className="panel-heading"><div><p className="eyebrow">COURSE CAPACITY</p><h2>Enrollment by course</h2><p>Students registered in each course</p></div><button type="button" className="panel-link" onClick={() => onNavigate('Courses')}>All courses <ArrowRight /></button></div>{courseData.length ? <div className="bar-chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={courseData} layout="vertical" margin={{ top: 3, right: 20, bottom: 4, left: 12 }} barSize={16}><CartesianGrid horizontal={false} stroke="#e7e9ef" /><XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#77819a', fontSize: 11 }} allowDecimals={false} /><YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#29344e', fontSize: 12, fontWeight: 600 }} width={48} /><Tooltip content={<MetricTooltip />} cursor={{ fill: '#f4f5fa' }} /><Bar dataKey="students" name="Students" fill="#5264d8" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer></div> : <div className="chart-empty">Create a course to see its enrollment.</div>}</article>
    </section>
    <section className="dashboard-lower-grid"><article className="panel gpa-panel"><div className="panel-heading"><div><p className="eyebrow">ACADEMIC HEALTH</p><h2>GPA distribution</h2><p>Student count by GPA range</p></div><span className="panel-icon soft"><BarChart3 /></span></div><div className="gpa-chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={gpaData} margin={{ top: 8, right: 6, bottom: 0, left: -18 }} barSize={24}><CartesianGrid vertical={false} stroke="#e7e9ef" /><XAxis dataKey="range" axisLine={false} tickLine={false} tick={{ fill: '#77819a', fontSize: 10 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#77819a', fontSize: 10 }} /><Tooltip content={<MetricTooltip />} cursor={{ fill: '#f4f5fa' }} /><Bar dataKey="students" name="Students" fill="#278b7c" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></article>
      <article className="panel top-students-panel"><div className="panel-heading"><div><p className="eyebrow">RECOGNITION</p><h2>Top performing students</h2></div><button type="button" className="panel-link" onClick={() => onNavigate('Reports & Analytics')}>Full report <ArrowRight /></button></div>{topStudents.length ? <div className="compact-list">{topStudents.map((student, index) => <div className="compact-list-row" key={student.id}><span className={`rank-marker rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span><span className="avatar avatar-student">{initials(student.name)}</span><span className="compact-person"><strong>{student.name}</strong><small>{departmentCode[student.department]} · ID {student.id}</small></span><span className="gpa-badge high"><span />{student.gpa.toFixed(2)}</span></div>)}</div> : <div className="empty-inline">Student records will appear here.</div>}</article>
      <article className="panel recent-panel"><div className="panel-heading"><div><p className="eyebrow">RECENTLY ADDED</p><h2>New students</h2></div><button type="button" className="panel-link" onClick={() => onNavigate('Students')}>Student list <ArrowRight /></button></div>{recentStudents.length ? <div className="compact-list">{recentStudents.slice(0, 3).map((student) => <div className="compact-list-row" key={student.id}><span className="avatar avatar-student">{initials(student.name)}</span><span className="compact-person"><strong>{student.name}</strong><small>{departmentCode[student.department]} · ID {student.id}</small></span><span className="compact-date">{shortDate(student.createdAt)}</span></div>)}</div> : <div className="empty-inline">New student profiles appear here.</div>}</article>
      <article className="panel recent-courses-panel"><div className="panel-heading"><div><p className="eyebrow">RECENTLY ADDED</p><h2>New courses</h2></div><button type="button" className="panel-link" onClick={() => onNavigate('Courses')}>Course catalog <ArrowRight /></button></div>{recentCourses.length ? <div className="compact-list">{recentCourses.map((course) => <div className="compact-list-row" key={course.id}><span className="course-icon"><BookOpen /></span><span className="compact-person"><strong>{course.name.split(' · ')[0]}</strong><small>{course.studentIds.length} enrolled · ID {course.id}</small></span><span className="compact-date">{shortDate(course.createdAt)}</span></div>)}</div> : <div className="empty-inline">New course records appear here.</div>}</article><article className="panel activity-preview-panel"><div className="panel-heading"><div><p className="eyebrow">LIVE AUDIT TRAIL</p><h2>Recent activity</h2></div><button type="button" className="panel-link" onClick={() => onNavigate('Activity Logs')}>Activity log <ArrowRight /></button></div>{data.activities.slice(0, 3).map((item) => <div className="activity-preview-row" key={item.id}><span className={`activity-indicator ${item.status}`} /><span><strong>{item.operation}</strong><small>{item.entity}</small></span><time>{new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(item.timestamp))}</time></div>)}</article></section>
    <section className="dashboard-bottom-row"><div className="popular-course-box"><div><span className="popular-icon"><ArrowUpRight /></span><span><small>MOST POPULAR COURSE</small><strong>{stats.mostPopular?.name.split(' · ')[0] ?? 'No courses yet'}</strong></span></div><span className="popular-count">{stats.mostPopular?.studentIds.length ?? 0}<small>enrolled</small></span></div><div className="popular-course-box quiet"><div><span className="popular-icon"><ArrowDownRight /></span><span><small>LEAST POPULAR</small><strong>{stats.leastPopular?.name.split(' · ')[0] ?? 'No courses yet'}</strong></span></div><span className="popular-count">{stats.leastPopular?.studentIds.length ?? 0}<small>enrolled</small></span></div><div className="average-per-course"><span><small>AVERAGE STUDENTS / COURSE</small><strong>{stats.courses ? stats.averagePerCourse.toFixed(1) : '—'}</strong></span><span className="mini-bars"><i /><i /><i /><i /><i /></span></div></section>
  </>
}

const reportKinds = [
  { id: 'course-students', label: 'Students in a course', description: 'Academic profile and GPA for a course roster.' },
  { id: 'student-courses', label: 'Courses by student', description: 'Course registrations for one student.' },
  { id: 'instructor-courses', label: 'Instructor schedule', description: 'Courses assigned to a faculty member.' },
  { id: 'top-gpa', label: 'Top performing students', description: 'Students ranked by GPA, highest first.' },
  { id: 'gpa-threshold', label: 'Students above a GPA', description: 'Students meeting a minimum GPA threshold.' },
  { id: 'average-gpa', label: 'Average GPA', description: 'The current average across all students.' },
] as const

type ReportRow = Record<string, string | number>

function csvSafe(value: string | number) {
  const raw = String(value)
  const safe = /^[\\s]*[=+@\\-]/.test(raw) ? `'${raw}` : raw
  const text = safe.replace(/"/g, '""')
  return `"${text}"`
}

function downloadCsv(rows: ReportRow[], title: string) {
  if (!rows.length) return
  const columns = Object.keys(rows[0])
  const content = [columns.map(csvSafe).join(','), ...rows.map((row) => columns.map((column) => csvSafe(row[column])).join(','))].join('\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function ReportsPage({ data, stats, search }: { data: UniversityData; stats: Stats; search: string }) {
  const [report, setReport] = useState<(typeof reportKinds)[number]['id']>('course-students')
  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedStudent, setSelectedStudent] = useState('')
  const [selectedInstructor, setSelectedInstructor] = useState('')
  const [topN, setTopN] = useState(5)
  const [minimumGpa, setMinimumGpa] = useState(3.5)
  const [generated, setGenerated] = useState(false)

  const reportRows = useMemo<ReportRow[]>(() => {
    if (report === 'course-students') {
      const courseId = Number(selectedCourse)
      return data.enrollments.filter((item) => item.courseId === courseId).map((item) => data.students.find((student) => student.id === item.studentId)).filter((student): student is UniversityData['students'][number] => Boolean(student)).map((student) => ({ 'Student ID': student.id, Name: student.name, Department: student.department, GPA: student.gpa.toFixed(2) }))
    }
    if (report === 'student-courses') {
      const student = data.students.find((item) => item.id === Number(selectedStudent))
      return (student?.courseIds ?? []).map((id) => data.courses.find((course) => course.id === id)).filter((course): course is UniversityData['courses'][number] => Boolean(course)).map((course) => ({ 'Course ID': course.id, Course: course.name, 'Students enrolled': course.studentIds.length, Capacity: course.capacity }))
    }
    if (report === 'instructor-courses') {
      const instructor = data.instructors.find((item) => item.id === Number(selectedInstructor))
      return (instructor?.courseIds ?? []).map((id) => data.courses.find((course) => course.id === id)).filter((course): course is UniversityData['courses'][number] => Boolean(course)).map((course) => ({ 'Course ID': course.id, Course: course.name, Enrollment: course.studentIds.length, Capacity: course.capacity }))
    }
    if (report === 'top-gpa') return [...data.students].sort((a, b) => b.gpa - a.gpa || a.name.localeCompare(b.name)).slice(0, Math.max(1, topN)).map((student, index) => ({ Rank: index + 1, 'Student ID': student.id, Name: student.name, Department: student.department, GPA: student.gpa.toFixed(2) }))
    if (report === 'gpa-threshold') return [...data.students].filter((student) => student.gpa >= minimumGpa).sort((a, b) => b.gpa - a.gpa).map((student) => ({ 'Student ID': student.id, Name: student.name, Department: student.department, GPA: student.gpa.toFixed(2) }))
    return data.students.length ? [{ 'Student count': data.students.length, 'Average GPA': stats.averageGpa.toFixed(2), 'Highest GPA': Math.max(...data.students.map((student) => student.gpa)).toFixed(2), 'Lowest GPA': Math.min(...data.students.map((student) => student.gpa)).toFixed(2) }] : []
  }, [report, selectedCourse, selectedStudent, selectedInstructor, topN, minimumGpa, data, stats.averageGpa])

  const selectedReport = reportKinds.find((item) => item.id === report)!
  const validToGenerate = report === 'average-gpa' || report === 'top-gpa' || report === 'gpa-threshold' || (report === 'course-students' ? Boolean(selectedCourse) : report === 'student-courses' ? Boolean(selectedStudent) : Boolean(selectedInstructor))
  const filteredRows = reportRows.filter((row) => !search || Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase()))
  const courseStats = [...data.courses].sort((a, b) => b.studentIds.length - a.studentIds.length)

  return <>
    <PageIntro eyebrow="DECISIONS, BACKED BY DATA" title="Reports & analytics" description="Explore academic activity and export live reports from the current records." action={<span className="data-source-tag"><span />Live prototype data</span>} />
    <section className="report-stat-grid"><div><span className="report-stat-icon"><Users /></span><span><small>TOTAL STUDENTS</small><strong>{stats.students}</strong></span></div><div><span className="report-stat-icon teal"><BookOpen /></span><span><small>COURSES</small><strong>{stats.courses}</strong></span></div><div><span className="report-stat-icon"><GraduationCap /></span><span><small>INSTRUCTORS</small><strong>{stats.instructors}</strong></span></div><div><span className="report-stat-icon teal"><ActivityIcon /></span><span><small>ENROLLMENTS</small><strong>{stats.enrollments}</strong></span></div></section>
    <section className="report-builder-grid"><article className="panel report-selector-panel"><div className="panel-heading"><div><p className="eyebrow">REPORT BUILDER</p><h2>Choose a report</h2><p>Current data, no pre-built snapshots</p></div></div><div className="report-option-list">{reportKinds.map((item) => <button type="button" key={item.id} className={`report-option${report === item.id ? ' active' : ''}`} onClick={() => { setReport(item.id); setGenerated(false) }}><span className="report-option-icon">{item.id === 'average-gpa' ? <BarChart3 /> : item.id === 'instructor-courses' ? <GraduationCap /> : item.id === 'course-students' ? <BookOpen /> : <Users />}</span><span><strong>{item.label}</strong><small>{item.description}</small></span><ArrowRight /></button>)}</div></article>
      <article className="panel report-results-panel"><div className="report-results-heading"><div><p className="eyebrow">{generated ? 'REPORT READY' : 'CONFIGURATION'}</p><h2>{selectedReport.label}</h2><p>{selectedReport.description}</p></div>{generated && filteredRows.length > 0 && <Button variant="outline" size="sm" onClick={() => downloadCsv(filteredRows, selectedReport.label)}><Download data-icon="inline-start" /> Export CSV</Button>}</div>
        {report === 'course-students' && <label className="report-control"><span>Choose a course</span><select value={selectedCourse} onChange={(event) => { setSelectedCourse(event.target.value); setGenerated(false) }}><option value="">Select a course…</option>{data.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>}
        {report === 'student-courses' && <label className="report-control"><span>Choose a student</span><select value={selectedStudent} onChange={(event) => { setSelectedStudent(event.target.value); setGenerated(false) }}><option value="">Select a student…</option>{data.students.map((student) => <option key={student.id} value={student.id}>{student.name} · ID {student.id}</option>)}</select></label>}
        {report === 'instructor-courses' && <label className="report-control"><span>Choose an instructor</span><select value={selectedInstructor} onChange={(event) => { setSelectedInstructor(event.target.value); setGenerated(false) }}><option value="">Select an instructor…</option>{data.instructors.map((instructor) => <option key={instructor.id} value={instructor.id}>{instructor.name} · {instructor.department}</option>)}</select></label>}
        {report === 'top-gpa' && <label className="report-control"><span>Number of students to rank</span><input type="number" min="1" max={Math.max(1, data.students.length)} value={topN} onChange={(event) => { setTopN(Math.max(1, Number(event.target.value))); setGenerated(false) }} /></label>}
        {report === 'gpa-threshold' && <label className="report-control"><span>Minimum GPA · 0.00 to 4.00</span><input type="number" min="0" max="4" step="0.1" value={minimumGpa} onChange={(event) => { setMinimumGpa(Math.min(4, Math.max(0, Number(event.target.value)))); setGenerated(false) }} /></label>}
        {report === 'average-gpa' && <div className="average-report-preview"><span className="average-report-icon"><BarChart3 /></span><div><small>CALCULATED FROM {stats.students} STUDENT RECORDS</small><strong>{stats.students ? stats.averageGpa.toFixed(2) : '—'}<small> / 4.00</small></strong><p>{stats.students ? 'Average GPA across all currently active student records.' : 'There are no student records to calculate an average.'}</p></div></div>}
        <div className="report-run-row"><span><ShieldCheck /> Changes reflect immediately</span><Button disabled={!validToGenerate} onClick={() => setGenerated(true)}>Generate report <ArrowRight data-icon="inline-end" /></Button></div>
        {generated && <div className="report-table-wrap"><div className="report-table-title"><strong>{filteredRows.length} {filteredRows.length === 1 ? 'result' : 'results'}</strong><span>Generated from current records</span></div>{filteredRows.length ? <div className="table-scroll"><table className="data-table compact"><thead><tr>{Object.keys(filteredRows[0]).map((key) => <th key={key}>{key}</th>)}</tr></thead><tbody>{filteredRows.map((row, index) => <tr key={index}>{Object.values(row).map((value, cellIndex) => <td key={cellIndex}>{String(value)}</td>)}</tr>)}</tbody></table></div> : <p className="report-empty">No matching records for this report.</p>}</div>}
      </article></section>
    <section className="report-bottom-grid"><article className="panel report-capacity-panel"><div className="panel-heading"><div><p className="eyebrow">COURSE UTILIZATION</p><h2>Enrollment percentage</h2><p>Active students compared with course capacity</p></div></div>{courseStats.length ? <div className="utilization-list">{courseStats.map((course) => { const percent = course.capacity ? Math.round(course.studentIds.length / course.capacity * 100) : 0; return <div className="utilization-row" key={course.id}><div><span><strong>{course.name.split(' · ')[0]}</strong><small>{course.studentIds.length} / {course.capacity} seats</small></span><strong>{percent}%</strong></div><span className="meter-track"><span style={{ width: `${Math.min(100, percent)}%` }} /></span></div> })}</div> : <p className="empty-inline">Add a course to see utilization.</p>}</article><article className="panel system-stat-panel"><div className="panel-heading"><div><p className="eyebrow">SYSTEM SNAPSHOT</p><h2>At a glance</h2></div></div><div className="system-stat-list"><div><span>Average students per course</span><strong>{stats.courses ? stats.averagePerCourse.toFixed(1) : '—'}</strong></div><div><span>Most popular course</span><strong>{stats.mostPopular?.name.split(' · ')[0] ?? '—'}</strong></div><div><span>Least popular course</span><strong>{stats.leastPopular?.name.split(' · ')[0] ?? '—'}</strong></div><div><span>Average GPA</span><strong>{stats.students ? stats.averageGpa.toFixed(2) : '—'}</strong></div><div><span>Department programs</span><strong>{departments.length}</strong></div></div></article></section>
  </>
}

const activityFilters: Activity['type'][] = ['Create', 'Update', 'Delete', 'Enrollment', 'Assignment', 'Validation', 'System']

export function ActivityPage({ data, search }: { data: UniversityData; search: string }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')
  const [date, setDate] = useState('all')
  const combinedSearch = `${search} ${query}`.trim().toLowerCase()
  const filtered = data.activities.filter((activity) => {
    const matchesSearch = !combinedSearch || `${activity.operation} ${activity.entity} ${activity.details} ${activity.type}`.toLowerCase().includes(combinedSearch)
    const matchesType = type === 'all' || activity.type === type
    const timestamp = new Date(activity.timestamp).getTime()
    const days = (Date.now() - timestamp) / 86400000
    const matchesDate = date === 'all' || (date === 'today' ? days < 1 : date === 'week' ? days < 7 : days < 30)
    return matchesSearch && matchesType && matchesDate
  })
  const successCount = data.activities.filter((item) => item.status === 'success').length
  const errorCount = data.activities.filter((item) => item.status === 'error').length

  return <>
    <PageIntro eyebrow="AUDIT & OPERATIONS" title="Activity log" description="A timestamped record of administrative changes, registrations, and validation outcomes." action={<span className="data-source-tag"><span />{data.activities.length} events recorded</span>} />
    <section className="activity-summary"><div><span className="activity-summary-icon"><ActivityIcon /></span><span><small>RECENT EVENTS</small><strong>{data.activities.length}</strong></span></div><div><span className="activity-summary-icon success"><Check /></span><span><small>SUCCESSFUL</small><strong>{successCount}</strong></span></div><div><span className="activity-summary-icon failed"><ShieldCheck /></span><span><small>ATTENTION NEEDED</small><strong>{errorCount}</strong></span></div></section>
    <div className="toolbar activity-toolbar"><label className="toolbar-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search activity, entity, or details" aria-label="Search activity log" /></label><label className="filter-select"><ActivityIcon /><select value={type} onChange={(event) => setType(event.target.value)} aria-label="Filter by operation type"><option value="all">All operation types</option>{activityFilters.map((filter) => <option key={filter}>{filter}</option>)}</select><ChevronDown /></label><label className="filter-select"><ActivityIcon /><select value={date} onChange={(event) => setDate(event.target.value)} aria-label="Filter by date"><option value="all">Any time</option><option value="today">Last 24 hours</option><option value="week">Last 7 days</option><option value="month">Last 30 days</option></select><ChevronDown /></label></div>
    <section className="panel activity-log-panel"><div className="table-card-top"><div><strong>System events</strong><small>Newest activity appears first · {filtered.length} matching events</small></div><span className="audit-live"><span />Audit trail</span></div>{filtered.length ? <div className="activity-log-list">{filtered.map((activity, index) => <article className="activity-log-row" key={activity.id}><div className="activity-timeline"><span className={`activity-indicator ${activity.status}`} />{index !== filtered.length - 1 && <i />}</div><div className="activity-log-copy"><div className="activity-operation-row"><strong>{activity.operation}</strong><span className={`type-pill type-${activity.type.toLowerCase()}`}>{activity.type}</span><span className={`status-text ${activity.status}`}>{activity.status === 'success' ? 'Success' : 'Needs review'}</span></div><p>{activity.details}</p><div className="activity-meta"><span>{activity.entity}</span><span>·</span><time dateTime={activity.timestamp}>{fullDateTime(activity.timestamp)}</time></div></div></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Search /></span><strong>No activity found</strong><p>Adjust the search or date filter to see more events.</p></div>}</section>
  </>
}

export function SettingsPage({ preferences, onPreferencesChange, onReset }: { preferences: Preferences; onPreferencesChange: (value: Partial<Preferences>) => void; onReset: () => void }) {
  const [confirmReset, setConfirmReset] = useState(false)
  return <>
    <PageIntro eyebrow="WORKSPACE PREFERENCES" title="Settings" description="Manage the local administration profile and prototype experience." />
    <div className="settings-layout"><div className="settings-main-column"><section className="panel settings-panel"><div className="settings-panel-header"><div><p className="eyebrow">ADMINISTRATOR</p><h2>Profile information</h2><p>Your current workspace administrator.</p></div><span className="settings-header-icon"><Users /></span></div><div className="settings-profile-card"><span className="avatar avatar-large avatar-admin">AD</span><div><strong>Admin Director</strong><small>Administrator · Northstar University</small></div><span className="profile-status"><span />Active</span></div><div className="settings-info-grid"><div><small>EMAIL ADDRESS</small><strong>admin@northstar.edu</strong></div><div><small>ACCESS LEVEL</small><strong>University administrator</strong></div></div></section>
      <section className="panel settings-panel"><div className="settings-panel-header"><div><p className="eyebrow">INSTITUTION</p><h2>University information</h2><p>Context shown across the administrative workspace.</p></div><span className="settings-header-icon"><GraduationCap /></span></div><div className="settings-info-grid"><div><small>UNIVERSITY</small><strong>Northstar University</strong></div><div><small>ACADEMIC YEAR</small><strong>2026–2027</strong></div><div><small>CURRENT SEMESTER</small><strong>Fall 2026</strong></div><div><small>DATA MODE</small><strong><span className="local-mode-dot" /> Browser prototype</strong></div></div><div className="settings-note"><ShieldCheck /><span><strong>Demo workspace</strong><small>Changes are stored in this browser only and are not sent to a university system.</small></span></div></section>
      <section className="panel settings-panel"><div className="settings-panel-header"><div><p className="eyebrow">PREFERENCES</p><h2>Interface preferences</h2><p>Small adjustments for your administration workflow.</p></div><span className="settings-header-icon"><SlidersHorizontal /></span></div><PreferenceToggle title="Compact data tables" detail="Reduce row height in management tables." value={preferences.compactRows} onChange={(value) => onPreferencesChange({ compactRows: value })} /></section></div>
      <div className="settings-side-column"><section className="panel settings-panel"><div className="settings-panel-header"><div><p className="eyebrow">NOTIFICATIONS</p><h2>Activity alerts</h2><p>Choose which prototype actions appear as alerts.</p></div><Bell className="settings-simple-icon" /></div><PreferenceToggle title="Email notifications" detail="Preference only; no email is sent by this prototype." value={preferences.emailAlerts} onChange={(value) => onPreferencesChange({ emailAlerts: value })} /><PreferenceToggle title="Course assignments" detail="Notify when faculty and courses are connected." value={preferences.assignmentAlerts} onChange={(value) => onPreferencesChange({ assignmentAlerts: value })} /><PreferenceToggle title="Enrollment changes" detail="Notify when a student registers or is removed." value={preferences.enrollmentAlerts} onChange={(value) => onPreferencesChange({ enrollmentAlerts: value })} /></section>
        <section className="panel reset-panel"><span className="reset-icon"><RotateCcw /></span><p className="eyebrow">DEMO CONTROLS</p><h2>Reset demo data</h2><p>Restore the starting student, course, faculty, enrollment, and activity records. Your current changes will be lost.</p><Button variant="outline" onClick={() => setConfirmReset(true)}><RotateCcw data-icon="inline-start" /> Reset to sample data</Button><small>Stored locally in this browser</small></section><section className="prototype-note"><span><Sparkles /></span><div><strong>Prototype, not production</strong><p>This UI demonstrates workflows and validations using browser storage. It has no backend connection.</p></div></section></div></div>
    {confirmReset && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmReset(false) }}><section className="modal-card" role="alertdialog" aria-modal="true" aria-labelledby="reset-title"><header className="modal-header"><div><h2 id="reset-title">Reset all demo data?</h2><p>This restores the original sample dataset and clears current edits.</p></div></header><div className="confirm-actions"><Button variant="outline" onClick={() => setConfirmReset(false)}>Keep my data</Button><Button variant="destructive" onClick={() => { onReset(); setConfirmReset(false) }}><RotateCcw data-icon="inline-start" />Reset demo</Button></div></section></div>}
  </>
}

function PreferenceToggle({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (value: boolean) => void }) {
  return <div className="preference-row"><span><strong>{title}</strong><small>{detail}</small></span><button type="button" className={`switch${value ? ' on' : ''}`} role="switch" aria-checked={value} aria-label={title} onClick={() => onChange(!value)}><span /></button></div>
}
