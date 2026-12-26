'use client'

import { FormEvent, useMemo, useState } from 'react'
import { ArrowDownUp, ArrowUpRight, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, CirclePlus, ClipboardList, Eye, Filter, GraduationCap, MoreHorizontal, Search, SlidersHorizontal, Trash2, Upload, UserRoundPlus, Users, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ageFromDob, departmentCode, departments, initials, shortDate, type Course, type Department, type Enrollment, type Instructor, type Student, type UniversityData } from '@/lib/university'
import { StudentCsvImport } from '@/components/student-csv-import'
import type { ImportableStudent } from '@/lib/student-csv'

type ManagementSection = 'Students' | 'Courses' | 'Instructors' | 'Enrollments'
type StudentValues = Omit<Student, 'courseIds' | 'createdAt'>
type CourseValues = { id: number; name: string; instructorId: number | null; capacity: number }
type InstructorValues = { id: number; name: string; department: Department }
type Props = {
  section: ManagementSection
  data: UniversityData
  search: string
  compactRows: boolean
  onCompactRowsChange: (value: boolean) => void
  onAddStudent: (values: StudentValues) => boolean
  onImportStudents: (values: ImportableStudent[]) => number
  onUpdateStudent: (id: number, values: StudentValues) => boolean
  onDeleteStudent: (id: number) => void
  onAddCourse: (values: CourseValues) => boolean
  onUpdateCourse: (id: number, values: CourseValues) => boolean
  onDeleteCourse: (id: number) => void
  onAddInstructor: (values: InstructorValues) => boolean
  onUpdateInstructor: (id: number, values: InstructorValues) => boolean
  onDeleteInstructor: (id: number) => void
  onEnroll: (studentId: number, courseId: number) => boolean
  onRemoveEnrollment: (studentId: number, courseId: number) => void
  onAssignCourse: (instructorId: number, courseId: number) => boolean
}

type ModalName = 'student' | 'course' | 'instructor' | 'enrollment' | 'assignment' | null
type Profile = { type: 'student' | 'course' | 'instructor'; id: number } | null
type ConfirmAction = { title: string; description: string; action: () => void } | null

const emptyStudent: StudentValues = { id: 0, name: '', email: '', dob: '', department: 'Computer Science', gpa: 3.5 }
const emptyCourse: CourseValues = { id: 0, name: '', instructorId: null, capacity: 30 }
const emptyInstructor: InstructorValues = { id: 0, name: '', department: 'Computer Science' }

function Modal({ title, description, children, onClose, wide = false }: { title: string; description: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className={`modal-card${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-header"><div><h2 id="modal-title">{title}</h2><p>{description}</p></div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X /></button></header>{children}</section></div>
}

function Field({ label, children, hint, error }: { label: string; children: React.ReactNode; hint?: string; error?: string }) {
  return <label className={`form-field${error ? ' has-error' : ''}`}><span className="field-label">{label}</span>{children}{error ? <small className="field-error">{error}</small> : hint ? <small className="field-hint">{hint}</small> : null}</label>
}

function DepartmentBadge({ department }: { department: Department }) {
  return <span className={`department-badge dept-${departmentCode[department].toLowerCase()}`}><span>{departmentCode[department]}</span>{department}</span>
}

function GpaBadge({ gpa }: { gpa: number }) {
  return <span className={`gpa-badge${gpa >= 3.7 ? ' high' : gpa < 3.1 ? ' low' : ''}`}><span />{gpa.toFixed(2)}</span>
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Search /></span><strong>{title}</strong><p>{detail}</p>{action}</div>
}

function ConfirmDialog({ confirm, onCancel }: { confirm: ConfirmAction; onCancel: () => void }) {
  if (!confirm) return null
  return <Modal title={confirm.title} description={confirm.description} onClose={onCancel}><div className="confirm-actions"><Button variant="outline" type="button" onClick={onCancel}>Cancel</Button><Button variant="destructive" type="button" onClick={() => { confirm.action(); onCancel() }}><Trash2 data-icon="inline-start" /> Confirm removal</Button></div></Modal>
}

function IconAction({ title, onClick, children, danger = false }: { title: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return <button className={`table-action${danger ? ' danger' : ''}`} type="button" aria-label={title} title={title} onClick={(event) => { event.stopPropagation(); onClick() }}>{children}</button>
}

export function ManagementPage(props: Props) {
  const { section } = props
  const [modal, setModal] = useState<ModalName>(null)
  const [profile, setProfile] = useState<Profile>(null)
  const [confirm, setConfirm] = useState<ConfirmAction>(null)
  const [editId, setEditId] = useState<number | null>(null)
  const [studentDraft, setStudentDraft] = useState<StudentValues>(emptyStudent)
  const [courseDraft, setCourseDraft] = useState<CourseValues>(emptyCourse)
  const [instructorDraft, setInstructorDraft] = useState<InstructorValues>(emptyInstructor)
  const [enrollStudent, setEnrollStudent] = useState('')
  const [enrollCourse, setEnrollCourse] = useState('')
  const [assignInstructor, setAssignInstructor] = useState('')
  const [assignCourse, setAssignCourse] = useState('')
  const [formError, setFormError] = useState('')
  const [studentImportOpen, setStudentImportOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [instructorFilter, setInstructorFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [gpaFilter, setGpaFilter] = useState('all')
  const [sort, setSort] = useState('default')
  const [page, setPage] = useState(1)
  const [enrollmentCourseFilter, setEnrollmentCourseFilter] = useState('all')
  const pageSize = 6
  const fullQuery = `${props.search} ${query}`.trim().toLowerCase()

  const openAdd = (target: Exclude<ModalName, null>) => { setEditId(null); setFormError(''); setModal(target) }
  const openStudentEdit = (student: Student) => { setStudentDraft({ id: student.id, name: student.name, email: student.email, dob: student.dob, department: student.department, gpa: student.gpa }); setEditId(student.id); setFormError(''); setModal('student') }
  const openCourseEdit = (course: Course) => { setCourseDraft({ id: course.id, name: course.name, instructorId: course.instructorIds[0] ?? null, capacity: course.capacity }); setEditId(course.id); setFormError(''); setModal('course') }
  const openInstructorEdit = (instructor: Instructor) => { setInstructorDraft({ id: instructor.id, name: instructor.name, department: instructor.department }); setEditId(instructor.id); setFormError(''); setModal('instructor') }

  const visibleStudents = useMemo(() => {
    const result = props.data.students.filter((student) => {
      const matchesText = !fullQuery || `${student.id} ${student.name} ${student.email}`.toLowerCase().includes(fullQuery)
      const matchesDepartment = departmentFilter === 'all' || student.department === departmentFilter
      const matchesGpa = gpaFilter === 'all' || (gpaFilter === 'honors' ? student.gpa >= 3.7 : gpaFilter === 'good' ? student.gpa >= 3 && student.gpa < 3.7 : student.gpa < 3)
      return matchesText && matchesDepartment && matchesGpa
    })
    if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'id') result.sort((a, b) => a.id - b.id)
    if (sort === 'gpa') result.sort((a, b) => b.gpa - a.gpa)
    return result
  }, [props.data.students, fullQuery, departmentFilter, gpaFilter, sort])

  const visibleCourses = useMemo(() => props.data.courses.filter((course) => {
    const matchesText = !fullQuery || `${course.id} ${course.name}`.toLowerCase().includes(fullQuery)
    const matchesInstructor = instructorFilter === 'all' || course.instructorIds.includes(Number(instructorFilter))
    const percent = course.capacity ? course.studentIds.length / course.capacity : 0
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'available' ? percent < 1 : percent >= 1)
    return matchesText && matchesInstructor && matchesStatus
  }).sort((a, b) => sort === 'enrollment' ? b.studentIds.length - a.studentIds.length : a.id - b.id), [props.data.courses, fullQuery, instructorFilter, statusFilter, sort])

  const visibleInstructors = useMemo(() => props.data.instructors.filter((instructor) => {
    const matchesText = !fullQuery || `${instructor.id} ${instructor.name} ${instructor.department}`.toLowerCase().includes(fullQuery)
    return matchesText && (departmentFilter === 'all' || instructor.department === departmentFilter)
  }).sort((a, b) => sort === 'courses' ? b.courseIds.length - a.courseIds.length : a.name.localeCompare(b.name)), [props.data.instructors, fullQuery, departmentFilter, sort])

  const visibleEnrollments = useMemo(() => props.data.enrollments.filter((enrollment) => {
    const student = props.data.students.find((item) => item.id === enrollment.studentId)
    const course = props.data.courses.find((item) => item.id === enrollment.courseId)
    const matchesText = !fullQuery || `${student?.id} ${student?.name} ${course?.name} ${course?.id}`.toLowerCase().includes(fullQuery)
    return matchesText && (enrollmentCourseFilter === 'all' || enrollment.courseId === Number(enrollmentCourseFilter))
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [props.data.enrollments, props.data.students, props.data.courses, fullQuery, enrollmentCourseFilter])

  const currentRows = section === 'Students' ? visibleStudents.length : section === 'Courses' ? visibleCourses.length : section === 'Instructors' ? visibleInstructors.length : visibleEnrollments.length
  const maxPage = Math.max(1, Math.ceil(currentRows / pageSize))
  const safePage = Math.min(page, maxPage)
  const startIndex = (safePage - 1) * pageSize
  const paginatedStudents = visibleStudents.slice(startIndex, startIndex + pageSize)
  const paginatedCourses = visibleCourses.slice(startIndex, startIndex + pageSize)
  const paginatedInstructors = visibleInstructors.slice(startIndex, startIndex + pageSize)
  const paginatedEnrollments = visibleEnrollments.slice(startIndex, startIndex + pageSize)

  const studentRecord = profile?.type === 'student' ? props.data.students.find((item) => item.id === profile.id) : undefined
  const courseRecord = profile?.type === 'course' ? props.data.courses.find((item) => item.id === profile.id) : undefined
  const instructorRecord = profile?.type === 'instructor' ? props.data.instructors.find((item) => item.id === profile.id) : undefined

  const openStudentImport = () => setStudentImportOpen(true)

  const submitStudent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validName = studentDraft.name.trim().length >= 2
    const validEmail = /^\S+@\S+\.\S+$/.test(studentDraft.email)
    if (!Number.isInteger(studentDraft.id) || studentDraft.id < 1) return setFormError('Student ID must be a positive whole number.')
    if (props.data.students.some((student) => student.id === studentDraft.id && student.id !== editId)) { setFormError('Student ID is already in use.'); (editId === null ? props.onAddStudent(studentDraft) : props.onUpdateStudent(editId, studentDraft)); return }
    if (!validName) return setFormError('Enter a student name with at least two characters.')
    if (!validEmail) return setFormError('Enter an email address in a valid format.')
    if (!studentDraft.dob || new Date(studentDraft.dob) >= new Date()) return setFormError('Date of birth must be a valid date in the past.')
    if (studentDraft.gpa < 0 || studentDraft.gpa > 4) return setFormError('GPA must be between 0.00 and 4.00.')
    const ok = editId === null ? props.onAddStudent(studentDraft) : props.onUpdateStudent(editId, studentDraft)
    if (ok) { setModal(null); setFormError('') }
  }

  const submitCourse = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!Number.isInteger(courseDraft.id) || courseDraft.id < 1) return setFormError('Course ID must be a positive whole number.')
    if (props.data.courses.some((course) => course.id === courseDraft.id && course.id !== editId)) { setFormError('Course ID is already in use.'); (editId === null ? props.onAddCourse(courseDraft) : props.onUpdateCourse(editId, courseDraft)); return }
    if (courseDraft.name.trim().length < 2) return setFormError('Course name must have at least two characters.')
    if (!Number.isInteger(courseDraft.capacity) || courseDraft.capacity < 1) return setFormError('Capacity must be at least one seat.')
    const current = editId === null ? null : props.data.courses.find((course) => course.id === editId)
    if (current && courseDraft.capacity < current.studentIds.length) return setFormError(`Capacity cannot be lower than the ${current.studentIds.length} students currently enrolled.`)
    const ok = editId === null ? props.onAddCourse(courseDraft) : props.onUpdateCourse(editId, courseDraft)
    if (ok) { setModal(null); setFormError('') }
  }

  const submitInstructor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!Number.isInteger(instructorDraft.id) || instructorDraft.id < 1) return setFormError('Instructor ID must be a positive whole number.')
    if (props.data.instructors.some((instructor) => instructor.id === instructorDraft.id && instructor.id !== editId)) { setFormError('Instructor ID is already in use.'); (editId === null ? props.onAddInstructor(instructorDraft) : props.onUpdateInstructor(editId, instructorDraft)); return }
    if (instructorDraft.name.trim().length < 2) return setFormError('Enter an instructor name with at least two characters.')
    const ok = editId === null ? props.onAddInstructor(instructorDraft) : props.onUpdateInstructor(editId, instructorDraft)
    if (ok) { setModal(null); setFormError('') }
  }

  const submitEnrollment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!enrollStudent || !enrollCourse) return setFormError('Choose both a student and a course.')
    const student = props.data.students.find((item) => item.id === Number(enrollStudent))
    const course = props.data.courses.find((item) => item.id === Number(enrollCourse))
    if (!student || !course) return setFormError('The selected student or course is no longer available.')
    if (student.courseIds.includes(course.id)) { setFormError('This student is already enrolled in that course.'); props.onEnroll(student.id, course.id); return }
    if (course.studentIds.length >= course.capacity) { setFormError('This course has reached its maximum capacity.'); props.onEnroll(student.id, course.id); return }
    const ok = props.onEnroll(student.id, course.id)
    if (ok) { setModal(null); setEnrollStudent(''); setEnrollCourse(''); setFormError('') }
  }

  const submitAssignment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!assignInstructor || !assignCourse) return setFormError('Choose both an instructor and a course.')
    const ok = props.onAssignCourse(Number(assignInstructor), Number(assignCourse))
    if (ok) { setModal(null); setAssignInstructor(''); setAssignCourse(''); setFormError('') }
  }

  const titleConfig = {
    Students: { eyebrow: 'PEOPLE DIRECTORY', title: 'Student directory', text: 'Keep student records, academic progress, and course registrations in one place.', icon: Users, count: `${props.data.students.length} students` },
    Courses: { eyebrow: 'ACADEMIC CATALOG', title: 'Course catalog', text: 'Manage course capacity, teaching assignments, and active enrollment.', icon: BookOpen, count: `${props.data.courses.length} courses` },
    Instructors: { eyebrow: 'FACULTY DIRECTORY', title: 'Instructor directory', text: 'Manage faculty profiles and the courses they teach.', icon: GraduationCap, count: `${props.data.instructors.length} instructors` },
    Enrollments: { eyebrow: 'COURSE REGISTRATION', title: 'Enrollment management', text: 'Create and review student-to-course registrations with capacity checks.', icon: ClipboardList, count: `${props.data.enrollments.length} active registrations` },
  }[section]
  const TitleIcon = titleConfig.icon
  const closeModal = () => { setModal(null); setFormError('') }

  return <>
    <StudentCsvImport open={studentImportOpen} data={props.data} onClose={() => setStudentImportOpen(false)} onImport={(students) => { const imported = props.onImportStudents(students); if (imported > 0) setPage(1); return imported }} />
    <div className="page-heading-row"><div><p className="eyebrow">{titleConfig.eyebrow}</p><h1>{titleConfig.title}</h1><p className="page-description">{titleConfig.text}</p></div><div className="heading-actions"><span className="subtle-count"><TitleIcon />{titleConfig.count}</span>{section === 'Students' && <><Button variant="outline" onClick={openStudentImport}><Upload data-icon="inline-start" /> Import CSV</Button><Button onClick={() => { setStudentDraft(emptyStudent); openAdd('student') }}><UserRoundPlus data-icon="inline-start" /> Add student</Button></>}{section === 'Courses' && <Button onClick={() => { setCourseDraft(emptyCourse); openAdd('course') }}><CirclePlus data-icon="inline-start" /> Add course</Button>}{section === 'Instructors' && <><Button variant="outline" onClick={() => { setFormError(''); setAssignInstructor(''); setAssignCourse(''); openAdd('assignment') }}><BookOpen data-icon="inline-start" /> Assign course</Button><Button onClick={() => { setInstructorDraft(emptyInstructor); openAdd('instructor') }}><UserRoundPlus data-icon="inline-start" /> Add instructor</Button></>}{section === 'Enrollments' && <Button onClick={() => { setFormError(''); setEnrollStudent(''); setEnrollCourse(''); openAdd('enrollment') }}><CirclePlus data-icon="inline-start" /> New enrollment</Button>}</div></div>

    {section !== 'Enrollments' && <div className="toolbar"><label className="toolbar-search"><Search /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder={section === 'Students' ? 'Search by name, ID or email' : section === 'Courses' ? 'Search by course ID or name' : 'Search by instructor or department'} aria-label={`Search ${section.toLowerCase()}`} /><kbd>/</kbd></label>
      {section === 'Students' && <><label className="filter-select"><Filter /><select aria-label="Filter by department" value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1) }}><option value="all">All departments</option>{departments.map((department) => <option key={department}>{department}</option>)}</select><ChevronDown /></label><label className="filter-select"><SlidersHorizontal /><select aria-label="Filter by GPA" value={gpaFilter} onChange={(event) => { setGpaFilter(event.target.value); setPage(1) }}><option value="all">Any GPA</option><option value="honors">Honors · 3.70+</option><option value="good">Good · 3.00–3.69</option><option value="developing">Developing · under 3.00</option></select><ChevronDown /></label><label className="filter-select sort-filter"><ArrowDownUp /><select aria-label="Sort students" value={sort} onChange={(event) => setSort(event.target.value)}><option value="default">Sort: default</option><option value="name">Name A–Z</option><option value="id">Student ID</option><option value="gpa">Highest GPA</option></select><ChevronDown /></label></>}
      {section === 'Courses' && <><label className="filter-select"><Users /><select aria-label="Filter by instructor" value={instructorFilter} onChange={(event) => { setInstructorFilter(event.target.value); setPage(1) }}><option value="all">All instructors</option>{props.data.instructors.map((instructor) => <option key={instructor.id} value={instructor.id}>{instructor.name}</option>)}</select><ChevronDown /></label><label className="filter-select"><Filter /><select aria-label="Filter by availability" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}><option value="all">All availability</option><option value="available">Open seats</option><option value="full">At capacity</option></select><ChevronDown /></label><button className={`sort-toggle${sort === 'enrollment' ? ' selected' : ''}`} type="button" onClick={() => setSort(sort === 'enrollment' ? 'default' : 'enrollment')}><ArrowDownUp /> Enrollment</button></>}
      {section === 'Instructors' && <><label className="filter-select"><Filter /><select aria-label="Filter by department" value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1) }}><option value="all">All departments</option>{departments.map((department) => <option key={department}>{department}</option>)}</select><ChevronDown /></label><button className={`sort-toggle${sort === 'courses' ? ' selected' : ''}`} type="button" onClick={() => setSort(sort === 'courses' ? 'default' : 'courses')}><ArrowDownUp /> Course count</button></>}
      <button className={`density-toggle${props.compactRows ? ' selected' : ''}`} type="button" aria-label="Toggle compact table rows" title="Toggle compact rows" onClick={() => props.onCompactRowsChange(!props.compactRows)}><SlidersHorizontal />{props.compactRows ? 'Compact' : 'Comfortable'}</button>
    </div>}

    {section === 'Students' && <div className="table-card"><div className="table-card-top"><div><strong>All students</strong><small>Academic records and enrollment overview</small></div><button type="button" className="table-caption-action" onClick={() => setSort(sort === 'gpa' ? 'default' : 'gpa')}><ArrowDownUp /> GPA</button></div>{paginatedStudents.length ? <div className="table-scroll"><table className={`data-table${props.compactRows ? ' compact' : ''}`}><thead><tr><th>Student</th><th>Department</th><th>GPA</th><th>Courses</th><th>Date of birth</th><th>Age</th><th>Created</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{paginatedStudents.map((student) => <tr key={student.id} onClick={() => setProfile({ type: 'student', id: student.id })}><td><div className="person-cell"><span className="avatar avatar-student">{initials(student.name)}</span><span><strong>{student.name}</strong><small>ID {student.id} · {student.email}</small></span></div></td><td><DepartmentBadge department={student.department} /></td><td><GpaBadge gpa={student.gpa} /></td><td><span className="inline-count">{student.courseIds.length}<small> courses</small></span></td><td>{shortDate(student.dob)}</td><td>{ageFromDob(student.dob)}</td><td>{shortDate(student.createdAt)}</td><td><div className="row-actions"><IconAction title="View student details" onClick={() => setProfile({ type: 'student', id: student.id })}><Eye /></IconAction><IconAction title="Edit student" onClick={() => openStudentEdit(student)}><MoreHorizontal /></IconAction><IconAction title="Delete student" danger onClick={() => setConfirm({ title: `Remove ${student.name}?`, description: 'This removes the student record and all of their course enrollments. This action cannot be undone.', action: () => props.onDeleteStudent(student.id) })}><Trash2 /></IconAction></div></td></tr>)}</tbody></table></div> : <EmptyState title="No students match these filters" detail="Try a different search, department, or GPA range." />}{renderPagination(currentRows, safePage, maxPage, setPage)}</div>}

    {section === 'Courses' && <div className="table-card"><div className="table-card-top"><div><strong>Course catalog</strong><small>Capacity, faculty assignments, and student registrations</small></div><span className="table-top-note"><span className="availability-dot" /> Seat availability updates live</span></div>{paginatedCourses.length ? <div className="table-scroll"><table className={`data-table course-table${props.compactRows ? ' compact' : ''}`}><thead><tr><th>Course</th><th>Instructor</th><th>Enrollment</th><th>Available</th><th>Capacity</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{paginatedCourses.map((course) => { const percent = course.capacity ? Math.min(100, (course.studentIds.length / course.capacity) * 100) : 0; const assigned = course.instructorIds.map((id) => props.data.instructors.find((item) => item.id === id)?.name).filter(Boolean); return <tr key={course.id} onClick={() => setProfile({ type: 'course', id: course.id })}><td><div className="course-name-cell"><span className="course-icon"><BookOpen /></span><span><strong>{course.name.split(' · ')[0]}</strong><small>ID {course.id}{course.name.includes(' · ') ? ` · ${course.name.split(' · ').slice(1).join(' · ')}` : ''}</small></span></div></td><td>{assigned.length ? <span className="faculty-names">{assigned.join(', ')}</span> : <span className="muted-text">Unassigned</span>}</td><td><div className="enrollment-meter"><div className="meter-heading"><strong>{course.studentIds.length}</strong><span>{percent.toFixed(0)}%</span></div><span className="meter-track"><span style={{ width: `${percent}%` }} /></span></div></td><td><span className={course.capacity - course.studentIds.length > 0 ? 'seat-count' : 'seat-count full'}>{Math.max(0, course.capacity - course.studentIds.length)} seats</span></td><td>{course.capacity}</td><td><div className="row-actions"><IconAction title="View course details" onClick={() => setProfile({ type: 'course', id: course.id })}><Eye /></IconAction><IconAction title="Edit course" onClick={() => openCourseEdit(course)}><MoreHorizontal /></IconAction><IconAction title="Delete course" danger onClick={() => setConfirm({ title: `Remove ${course.name.split(' · ')[0]}?`, description: 'This removes the course, its instructor assignments, and every student enrollment for it.', action: () => props.onDeleteCourse(course.id) })}><Trash2 /></IconAction></div></td></tr> })}</tbody></table></div> : <EmptyState title="No courses match these filters" detail="Try a different search or instructor filter." />}{renderPagination(currentRows, safePage, maxPage, setPage)}</div>}

    {section === 'Instructors' && <div className="table-card"><div className="table-card-top"><div><strong>Faculty members</strong><small>Teaching assignments across the university</small></div><span className="table-top-note">{props.data.courses.reduce((count, course) => count + course.instructorIds.length, 0)} course assignments</span></div>{paginatedInstructors.length ? <div className="table-scroll"><table className={`data-table${props.compactRows ? ' compact' : ''}`}><thead><tr><th>Instructor</th><th>Department</th><th>Assigned courses</th><th>Course names</th><th>Since</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{paginatedInstructors.map((instructor) => { const names = instructor.courseIds.map((id) => props.data.courses.find((course) => course.id === id)?.name.split(' · ')[0]).filter(Boolean); return <tr key={instructor.id} onClick={() => setProfile({ type: 'instructor', id: instructor.id })}><td><div className="person-cell"><span className="avatar avatar-instructor">{initials(instructor.name)}</span><span><strong>{instructor.name}</strong><small>Faculty ID {instructor.id}</small></span></div></td><td><DepartmentBadge department={instructor.department} /></td><td><span className="course-count-chip">{names.length} {names.length === 1 ? 'course' : 'courses'}</span></td><td><span className="faculty-courses">{names.length ? names.join(', ') : 'No courses assigned'}</span></td><td>{shortDate(instructor.createdAt)}</td><td><div className="row-actions"><IconAction title="View instructor details" onClick={() => setProfile({ type: 'instructor', id: instructor.id })}><Eye /></IconAction><IconAction title="Edit instructor" onClick={() => openInstructorEdit(instructor)}><MoreHorizontal /></IconAction><IconAction title="Delete instructor" danger onClick={() => setConfirm({ title: `Remove ${instructor.name}?`, description: 'This removes the instructor and unassigns them from their courses. Course records remain available.', action: () => props.onDeleteInstructor(instructor.id) })}><Trash2 /></IconAction></div></td></tr> })}</tbody></table></div> : <EmptyState title="No instructors match these filters" detail="Try another search or department." />}{renderPagination(currentRows, safePage, maxPage, setPage)}</div>}

    {section === 'Enrollments' && <><div className="enrollment-overview-strip"><div><span className="strip-icon"><ClipboardList /></span><span><strong>{props.data.enrollments.length}</strong><small>Active registrations</small></span></div><span className="strip-divider" /><div><span className="strip-icon soft"><Users /></span><span><strong>{props.data.students.filter((student) => student.courseIds.length > 0).length}</strong><small>Students enrolled</small></span></div><span className="strip-divider" /><div><span className="strip-icon pale"><BookOpen /></span><span><strong>{props.data.courses.filter((course) => course.capacity > course.studentIds.length).length}</strong><small>Courses with seats</small></span></div></div><div className="table-card"><div className="table-card-top"><div><strong>Registration roster</strong><small>Student and course relationships · changes update both records</small></div><label className="filter-select enrollment-course-filter"><Filter /><select value={enrollmentCourseFilter} onChange={(event) => { setEnrollmentCourseFilter(event.target.value); setPage(1) }} aria-label="Filter by course"><option value="all">Every course</option>{props.data.courses.map((course) => <option key={course.id} value={course.id}>{course.name.split(' · ')[0]}</option>)}</select><ChevronDown /></label></div>{paginatedEnrollments.length ? <div className="table-scroll"><table className={`data-table${props.compactRows ? ' compact' : ''}`}><thead><tr><th>Student</th><th>Student ID</th><th>Course</th><th>Instructor</th><th>Registered</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{paginatedEnrollments.map((enrollment) => { const student = props.data.students.find((item) => item.id === enrollment.studentId); const course = props.data.courses.find((item) => item.id === enrollment.courseId); const faculty = course?.instructorIds.map((id) => props.data.instructors.find((item) => item.id === id)?.name).filter(Boolean).join(', '); if (!student || !course) return null; return <tr key={`${enrollment.studentId}-${enrollment.courseId}`}><td><div className="person-cell"><span className="avatar avatar-student">{initials(student.name)}</span><span><strong>{student.name}</strong><small>{student.department}</small></span></div></td><td><span className="id-chip font-mono">#{student.id}</span></td><td><button type="button" className="course-link" onClick={() => setProfile({ type: 'course', id: course.id })}>{course.name.split(' · ')[0]}<small>{course.name.split(' · ').slice(1).join(' · ')}</small></button></td><td>{faculty || <span className="muted-text">Unassigned</span>}</td><td>{shortDate(enrollment.createdAt)}</td><td><span className="status-badge"><span />Enrolled</span></td><td><div className="row-actions"><IconAction title="View student profile" onClick={() => setProfile({ type: 'student', id: student.id })}><Eye /></IconAction><IconAction title="Remove enrollment" danger onClick={() => setConfirm({ title: `Remove ${student.name} from ${course.name.split(' · ')[0]}?`, description: 'The registration will be removed from both the student record and the course roster.', action: () => props.onRemoveEnrollment(student.id, course.id) })}><X /></IconAction></div></td></tr> })}</tbody></table></div> : <EmptyState title="No registrations found" detail="Change the course filter or create an enrollment to populate this roster." action={<Button onClick={() => openAdd('enrollment')}><CirclePlus data-icon="inline-start" /> Create enrollment</Button>} />}{renderPagination(currentRows, safePage, maxPage, setPage)}</div></>}

    {modal === 'student' && <Modal title={editId === null ? 'Add a student' : 'Edit student'} description="Student identity and academic information." onClose={closeModal}><form className="form-stack" onSubmit={submitStudent}><div className="form-grid"><Field label="Student ID" hint="A unique positive number." error={formError.includes('ID') ? formError : undefined}><input autoFocus type="number" min="1" step="1" value={studentDraft.id || ''} onChange={(event) => setStudentDraft({ ...studentDraft, id: Number(event.target.value) })} placeholder="e.g. 128" required /></Field><Field label="Full name" error={formError.includes('name') ? formError : undefined}><input value={studentDraft.name} onChange={(event) => setStudentDraft({ ...studentDraft, name: event.target.value })} placeholder="Student full name" required /></Field><Field label="Email address" error={formError.includes('email') ? formError : undefined}><input type="email" value={studentDraft.email} onChange={(event) => setStudentDraft({ ...studentDraft, email: event.target.value })} placeholder="name@northstar.edu" required /></Field><Field label="Date of birth" error={formError.includes('Date of birth') ? formError : undefined}><input type="date" value={studentDraft.dob} onChange={(event) => setStudentDraft({ ...studentDraft, dob: event.target.value })} required /></Field><Field label="Department"><select value={studentDraft.department} onChange={(event) => setStudentDraft({ ...studentDraft, department: event.target.value as Department })}>{departments.map((department) => <option key={department}>{department}</option>)}</select></Field><Field label="GPA" hint="Scale: 0.00–4.00" error={formError.includes('GPA') ? formError : undefined}><input type="number" min="0" max="4" step="0.01" value={studentDraft.gpa} onChange={(event) => setStudentDraft({ ...studentDraft, gpa: Number(event.target.value) })} required /></Field></div>{formError && <p className="form-alert" role="alert">{formError}</p>}<div className="form-actions"><Button variant="outline" type="button" onClick={closeModal}>Cancel</Button><Button type="submit"><Check data-icon="inline-start" />{editId === null ? 'Add student' : 'Save student'}</Button></div></form></Modal>}

    {modal === 'course' && <Modal title={editId === null ? 'Create a course' : 'Edit course'} description="Course details, assigned faculty, and seat availability." onClose={closeModal}><form className="form-stack" onSubmit={submitCourse}><div className="form-grid"><Field label="Course ID" error={formError.includes('ID') ? formError : undefined}><input autoFocus type="number" min="1" step="1" value={courseDraft.id || ''} onChange={(event) => setCourseDraft({ ...courseDraft, id: Number(event.target.value) })} placeholder="e.g. 24" required /></Field><Field label="Course name" error={formError.includes('name') ? formError : undefined}><input value={courseDraft.name} onChange={(event) => setCourseDraft({ ...courseDraft, name: event.target.value })} placeholder="Course code · Full name" required /></Field><Field label="Instructor"><select value={courseDraft.instructorId ?? ''} onChange={(event) => setCourseDraft({ ...courseDraft, instructorId: event.target.value ? Number(event.target.value) : null })}><option value="">No instructor yet</option>{props.data.instructors.map((instructor) => <option key={instructor.id} value={instructor.id}>{instructor.name} · {departmentCode[instructor.department]}</option>)}</select></Field><Field label="Maximum capacity" error={formError.includes('Capacity') || formError.includes('capacity') ? formError : undefined}><input type="number" min="1" step="1" value={courseDraft.capacity} onChange={(event) => setCourseDraft({ ...courseDraft, capacity: Number(event.target.value) })} required /></Field></div>{formError && <p className="form-alert" role="alert">{formError}</p>}<div className="form-actions"><Button variant="outline" type="button" onClick={closeModal}>Cancel</Button><Button type="submit"><Check data-icon="inline-start" />{editId === null ? 'Create course' : 'Save changes'}</Button></div></form></Modal>}

    {modal === 'instructor' && <Modal title={editId === null ? 'Add an instructor' : 'Edit instructor'} description="Add a faculty member to the university directory." onClose={closeModal}><form className="form-stack" onSubmit={submitInstructor}><div className="form-grid"><Field label="Instructor ID" error={formError.includes('ID') ? formError : undefined}><input autoFocus type="number" min="1" step="1" value={instructorDraft.id || ''} onChange={(event) => setInstructorDraft({ ...instructorDraft, id: Number(event.target.value) })} placeholder="e.g. 16" required /></Field><Field label="Instructor name" error={formError.includes('name') ? formError : undefined}><input value={instructorDraft.name} onChange={(event) => setInstructorDraft({ ...instructorDraft, name: event.target.value })} placeholder="Full name" required /></Field><Field label="Department"><select value={instructorDraft.department} onChange={(event) => setInstructorDraft({ ...instructorDraft, department: event.target.value as Department })}>{departments.map((department) => <option key={department}>{department}</option>)}</select></Field></div>{formError && <p className="form-alert" role="alert">{formError}</p>}<div className="form-actions"><Button variant="outline" type="button" onClick={closeModal}>Cancel</Button><Button type="submit"><Check data-icon="inline-start" />{editId === null ? 'Add instructor' : 'Save instructor'}</Button></div></form></Modal>}

    {modal === 'enrollment' && <Modal title="Create an enrollment" description="Choose a student and a course. Registration updates both records." onClose={closeModal} wide><form className="form-stack" onSubmit={submitEnrollment}><div className="enrollment-form-grid"><Field label="Student"><select autoFocus value={enrollStudent} onChange={(event) => setEnrollStudent(event.target.value)} required><option value="">Select a student…</option>{props.data.students.map((student) => <option key={student.id} value={student.id}>{student.name} · ID {student.id}</option>)}</select></Field><Field label="Course"><select value={enrollCourse} onChange={(event) => setEnrollCourse(event.target.value)} required><option value="">Select a course…</option>{props.data.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></Field></div><div className="record-previews"><div className="preview-panel"><small>STUDENT PREVIEW</small>{(() => { const student = props.data.students.find((item) => item.id === Number(enrollStudent)); return student ? <div className="preview-content"><span className="avatar avatar-student">{initials(student.name)}</span><span><strong>{student.name}</strong><small>ID {student.id} · {student.department} · GPA {student.gpa.toFixed(2)}</small></span><span className="preview-tag">{student.courseIds.length} courses</span></div> : <p className="preview-empty">Select a student to preview their academic record.</p> })()}</div><span className="preview-connector"><ArrowUpRight /></span><div className="preview-panel"><small>COURSE CAPACITY</small>{(() => { const course = props.data.courses.find((item) => item.id === Number(enrollCourse)); return course ? <div className="course-preview"><div><strong>{course.name}</strong><small>{course.studentIds.length} enrolled · {course.capacity} capacity · {Math.max(0, course.capacity - course.studentIds.length)} seats available</small></div><span className="meter-track"><span style={{ width: `${Math.min(100, (course.studentIds.length / course.capacity) * 100)}%` }} /></span></div> : <p className="preview-empty">Select a course to check seats and faculty.</p> })()}</div></div>{formError && <p className="form-alert" role="alert">{formError}</p>}<div className="form-actions"><Button variant="outline" type="button" onClick={closeModal}>Cancel</Button><Button type="submit"><Check data-icon="inline-start" />Confirm enrollment</Button></div></form></Modal>}

    {modal === 'assignment' && <Modal title="Assign a course" description="Connect an instructor to an available course." onClose={closeModal} wide><form className="form-stack" onSubmit={submitAssignment}><div className="enrollment-form-grid"><Field label="Instructor"><select autoFocus value={assignInstructor} onChange={(event) => setAssignInstructor(event.target.value)} required><option value="">Select an instructor…</option>{props.data.instructors.map((instructor) => <option key={instructor.id} value={instructor.id}>{instructor.name} · {instructor.department}</option>)}</select></Field><Field label="Course"><select value={assignCourse} onChange={(event) => setAssignCourse(event.target.value)} required><option value="">Select a course…</option>{props.data.courses.filter((course) => !course.instructorIds.includes(Number(assignInstructor))).map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></Field></div><div className="record-previews"><div className="preview-panel"><small>INSTRUCTOR</small>{(() => { const instructor = props.data.instructors.find((item) => item.id === Number(assignInstructor)); return instructor ? <div className="preview-content"><span className="avatar avatar-instructor">{initials(instructor.name)}</span><span><strong>{instructor.name}</strong><small>{instructor.department} · {instructor.courseIds.length} courses</small></span></div> : <p className="preview-empty">Choose an instructor to preview their faculty record.</p> })()}</div><span className="preview-connector"><ArrowUpRight /></span><div className="preview-panel"><small>COURSE</small>{(() => { const course = props.data.courses.find((item) => item.id === Number(assignCourse)); return course ? <div className="course-preview"><div><strong>{course.name}</strong><small>{course.studentIds.length} students · capacity {course.capacity}</small></div></div> : <p className="preview-empty">Choose a course not already assigned to this instructor.</p> })()}</div></div>{formError && <p className="form-alert" role="alert">{formError}</p>}<div className="form-actions"><Button variant="outline" type="button" onClick={closeModal}>Cancel</Button><Button type="submit"><Check data-icon="inline-start" />Confirm assignment</Button></div></form></Modal>}

    {profile && <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setProfile(null) }}><aside className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title"><header className="drawer-header"><div><p className="eyebrow">{profile.type === 'student' ? 'STUDENT PROFILE' : profile.type === 'course' ? 'COURSE DETAILS' : 'FACULTY PROFILE'}</p><button type="button" className="icon-button" aria-label="Close profile" onClick={() => setProfile(null)}><X /></button></div><h2 id="drawer-title">{studentRecord?.name ?? courseRecord?.name ?? instructorRecord?.name ?? 'Record details'}</h2><p>{profile.type === 'student' ? `Student ID ${profile.id}` : profile.type === 'course' ? `Course ID ${profile.id}` : `Instructor ID ${profile.id}`}</p></header>
      {studentRecord && <><div className="drawer-hero"><span className="avatar avatar-large avatar-student">{initials(studentRecord.name)}</span><span><DepartmentBadge department={studentRecord.department} /><strong className="drawer-person-name">{studentRecord.name}</strong><small>{studentRecord.email}</small></span></div><div className="drawer-stat-grid"><div><small>CURRENT GPA</small><GpaBadge gpa={studentRecord.gpa} /></div><div><small>REGISTERED</small><strong>{studentRecord.courseIds.length} courses</strong></div></div><div className="drawer-section"><h3>Personal information</h3><dl className="detail-list"><div><dt>Date of birth</dt><dd>{shortDate(studentRecord.dob)} · age {ageFromDob(studentRecord.dob)}</dd></div><div><dt>Department</dt><dd>{studentRecord.department}</dd></div><div><dt>Account created</dt><dd>{shortDate(studentRecord.createdAt)}</dd></div></dl></div><div className="drawer-section"><h3>Registered courses <span>{studentRecord.courseIds.length}</span></h3>{studentRecord.courseIds.length ? studentRecord.courseIds.map((courseId) => { const course = props.data.courses.find((item) => item.id === courseId); return course ? <div className="drawer-course" key={course.id}><span className="course-icon"><BookOpen /></span><span><strong>{course.name.split(' · ')[0]}</strong><small>{course.name.split(' · ').slice(1).join(' · ')}</small></span><button type="button" aria-label={`View ${course.name}`} onClick={() => setProfile({ type: 'course', id: course.id })}><ChevronRight /></button></div> : null }) : <p className="muted-text">No course registrations yet.</p>}</div><div className="drawer-actions"><Button variant="outline" onClick={() => { openStudentEdit(studentRecord); setProfile(null) }}>Edit profile</Button><Button onClick={() => { setEnrollStudent(String(studentRecord.id)); setEnrollCourse(''); setProfile(null); openAdd('enrollment') }}>Enroll in course</Button></div></>}
      {courseRecord && <><div className="drawer-hero"><span className="course-icon course-icon-large"><BookOpen /></span><span><span className="course-code-pill">COURSE {courseRecord.id}</span><strong className="drawer-person-name">{courseRecord.name.split(' · ')[0]}</strong><small>{courseRecord.name.split(' · ').slice(1).join(' · ') || 'Course catalog record'}</small></span></div><div className="drawer-stat-grid"><div><small>ENROLLED</small><strong>{courseRecord.studentIds.length} students</strong></div><div><small>SEATS AVAILABLE</small><strong>{Math.max(0, courseRecord.capacity - courseRecord.studentIds.length)}</strong></div></div><div className="drawer-section"><h3>Course capacity</h3><div className="enrollment-meter drawer-meter"><div className="meter-heading"><strong>{courseRecord.studentIds.length} of {courseRecord.capacity} seats</strong><span>{Math.round(courseRecord.studentIds.length / courseRecord.capacity * 100)}%</span></div><span className="meter-track"><span style={{ width: `${Math.min(100, courseRecord.studentIds.length / courseRecord.capacity * 100)}%` }} /></span></div></div><div className="drawer-section"><h3>Teaching team <span>{courseRecord.instructorIds.length}</span></h3>{courseRecord.instructorIds.length ? courseRecord.instructorIds.map((id) => { const instructor = props.data.instructors.find((item) => item.id === id); return instructor ? <div className="drawer-course" key={id}><span className="avatar avatar-instructor">{initials(instructor.name)}</span><span><strong>{instructor.name}</strong><small>{instructor.department}</small></span><button type="button" aria-label={`View ${instructor.name}`} onClick={() => setProfile({ type: 'instructor', id })}><ChevronRight /></button></div> : null }) : <p className="muted-text">No instructor assigned.</p>}</div><div className="drawer-section"><h3>Enrolled students <span>{courseRecord.studentIds.length}</span></h3>{courseRecord.studentIds.length ? courseRecord.studentIds.map((id) => { const student = props.data.students.find((item) => item.id === id); return student ? <button type="button" className="drawer-course drawer-course-button" key={id} onClick={() => setProfile({ type: 'student', id })}><span className="avatar avatar-student">{initials(student.name)}</span><span><strong>{student.name}</strong><small>ID {student.id} · GPA {student.gpa.toFixed(2)}</small></span><ChevronRight /></button> : null }) : <p className="muted-text">No students are registered yet.</p>}</div><div className="drawer-actions"><Button variant="outline" onClick={() => { openCourseEdit(courseRecord); setProfile(null) }}>Edit course</Button><Button onClick={() => { setEnrollCourse(String(courseRecord.id)); setEnrollStudent(''); setProfile(null); openAdd('enrollment') }}>Enroll student</Button></div></>}
      {instructorRecord && <><div className="drawer-hero"><span className="avatar avatar-large avatar-instructor">{initials(instructorRecord.name)}</span><span><DepartmentBadge department={instructorRecord.department} /><strong className="drawer-person-name">{instructorRecord.name}</strong><small>Faculty member · {instructorRecord.department}</small></span></div><div className="drawer-stat-grid"><div><small>ASSIGNED COURSES</small><strong>{instructorRecord.courseIds.length}</strong></div><div><small>FACULTY SINCE</small><strong>{shortDate(instructorRecord.createdAt)}</strong></div></div><div className="drawer-section"><h3>Teaching assignments <span>{instructorRecord.courseIds.length}</span></h3>{instructorRecord.courseIds.length ? instructorRecord.courseIds.map((id) => { const course = props.data.courses.find((item) => item.id === id); return course ? <button type="button" className="drawer-course drawer-course-button" key={id} onClick={() => setProfile({ type: 'course', id })}><span className="course-icon"><BookOpen /></span><span><strong>{course.name.split(' · ')[0]}</strong><small>{course.name.split(' · ').slice(1).join(' · ')} · {course.studentIds.length} students</small></span><ChevronRight /></button> : null }) : <p className="muted-text">No courses assigned yet.</p>}</div><div className="drawer-actions"><Button variant="outline" onClick={() => { openInstructorEdit(instructorRecord); setProfile(null) }}>Edit profile</Button><Button onClick={() => { setAssignInstructor(String(instructorRecord.id)); setAssignCourse(''); setProfile(null); openAdd('assignment') }}>Assign course</Button></div></>}
      </aside></div>}

    <ConfirmDialog confirm={confirm} onCancel={() => setConfirm(null)} />
  </>
}

function renderPagination(total: number, page: number, maxPage: number, setPage: (page: number) => void) {
  if (total === 0) return null
  const first = (page - 1) * 6 + 1
  const last = Math.min(page * 6, total)
  return <div className="table-pagination"><span>Showing <strong>{first}–{last}</strong> of <strong>{total}</strong> records</span><div><Button variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(Math.max(1, page - 1))}><ChevronLeft /></Button><span className="pagination-page">{page} <small>of</small> {maxPage}</span><Button variant="outline" size="icon" aria-label="Next page" disabled={page >= maxPage} onClick={() => setPage(Math.min(maxPage, page + 1))}><ChevronRight /></Button></div></div>
}
