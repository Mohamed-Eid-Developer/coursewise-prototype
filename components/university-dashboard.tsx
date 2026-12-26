'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity as ActivityIcon, ArrowRight, BarChart3, Bell, BookOpen, BookOpenCheck, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsUpDown, CircleHelp, ClipboardList, Command,
  GraduationCap, LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck,
  SlidersHorizontal, Sparkles, Users, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { departments, initialData, type Activity, type Course, type Department, type Instructor, type Student, type UniversityData } from '@/lib/university'
import type { ImportableStudent } from '@/lib/student-csv'
import { ManagementPage } from '@/components/management-pages'
import { OverviewPage, ReportsPage, ActivityPage, SettingsPage } from '@/components/insights-pages'

type Section = 'Overview' | 'Students' | 'Courses' | 'Instructors' | 'Enrollments' | 'Reports & Analytics' | 'Activity Logs' | 'Settings'
type ToastState = { message: string; tone: 'success' | 'error' } | null
type Preferences = { compactRows: boolean; emailAlerts: boolean; assignmentAlerts: boolean; enrollmentAlerts: boolean }
const STORAGE_KEY = 'northstar-course-admin-v1'
const PREFS_KEY = 'northstar-course-admin-preferences-v1'
const defaultPreferences: Preferences = { compactRows: false, emailAlerts: true, assignmentAlerts: true, enrollmentAlerts: true }

const navigation: { label: Section; icon: typeof LayoutDashboard; group: 'workspace' | 'operations' | 'system' }[] = [
  { label: 'Overview', icon: LayoutDashboard, group: 'workspace' },
  { label: 'Students', icon: Users, group: 'workspace' },
  { label: 'Courses', icon: BookOpen, group: 'workspace' },
  { label: 'Instructors', icon: GraduationCap, group: 'workspace' },
  { label: 'Enrollments', icon: ClipboardList, group: 'operations' },
  { label: 'Reports & Analytics', icon: BarChart3, group: 'operations' },
  { label: 'Activity Logs', icon: ActivityIcon, group: 'system' },
  { label: 'Settings', icon: Settings, group: 'system' },
]

function makeActivity(operation: string, entity: string, type: Activity['type'], details: string, status: Activity['status'] = 'success'): Activity {
  return { id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, operation, entity, type, timestamp: new Date().toISOString(), status, details }
}

function mergeInitialRelations(data: UniversityData): UniversityData {
  const enrollments = data.enrollments ?? []
  const students = data.students.map((student) => ({ ...student, courseIds: enrollments.filter((item) => item.studentId === student.id).map((item) => item.courseId) }))
  const courses = data.courses.map((course) => ({ ...course, studentIds: enrollments.filter((item) => item.courseId === course.id).map((item) => item.studentId) }))
  const instructors = data.instructors.map((instructor) => ({ ...instructor, courseIds: data.courses.filter((course) => course.instructorIds.includes(instructor.id)).map((course) => course.id) }))
  return { ...data, students, courses, instructors, enrollments }
}

export function UniversityDashboard() {
  const [data, setData] = useState<UniversityData>(initialData)
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences)
  const [ready, setReady] = useState(false)
  const [section, setSection] = useState<Section>('Overview')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [search, setSearch] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const globalSearchRef = useRef<HTMLInputElement>(null)
  const [toast, setToast] = useState<ToastState>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) setData(mergeInitialRelations(JSON.parse(saved) as UniversityData))
      const savedPreferences = localStorage.getItem(PREFS_KEY)
      if (savedPreferences) setPreferences({ ...defaultPreferences, ...JSON.parse(savedPreferences) as Partial<Preferences> })
    } catch {
      setData(initialData)
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data, ready])

  useEffect(() => {
    if (ready) localStorage.setItem(PREFS_KEY, JSON.stringify(preferences))
  }, [preferences, ready])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        globalSearchRef.current?.focus()
        setGlobalSearchOpen(true)
      }
      if (event.key === 'Escape') setGlobalSearchOpen(false)
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const announce = useCallback((message: string, tone: 'success' | 'error' = 'success') => setToast({ message, tone }), [])
  const log = useCallback((activity: Activity) => setData((current) => ({ ...current, activities: [activity, ...current.activities].slice(0, 250) })), [])
  const fail = useCallback((operation: string, entity: string, type: Activity['type'], details: string) => {
    log(makeActivity(operation, entity, type, details, 'error'))
    announce(details, 'error')
    return false
  }, [announce, log])

  const stats = useMemo(() => {
    const averageGpa = data.students.length ? data.students.reduce((sum, student) => sum + student.gpa, 0) / data.students.length : 0
    const rankedCourses = [...data.courses].sort((a, b) => b.studentIds.length - a.studentIds.length)
    return {
      students: data.students.length,
      courses: data.courses.length,
      instructors: data.instructors.length,
      enrollments: data.enrollments.length,
      averageGpa,
      mostPopular: rankedCourses[0] ?? null,
      leastPopular: rankedCourses.at(-1) ?? null,
      averagePerCourse: data.courses.length ? data.enrollments.length / data.courses.length : 0,
    }
  }, [data])

  const addStudent = (values: Omit<Student, 'courseIds' | 'createdAt'>) => {
    const duplicate = data.students.some((student) => student.id === values.id)
    if (duplicate) return fail('Student not added', `Student #${values.id}`, 'Validation', 'That student ID is already in use.')
    if (!Number.isInteger(values.id) || values.id <= 0 || !values.name.trim() || !/^\S+@\S+\.\S+$/.test(values.email) || values.gpa < 0 || values.gpa > 4) return fail('Student not added', `Student #${values.id}`, 'Validation', 'Check the ID, name, email, and GPA range (0.00–4.00).')
    setData((current) => ({ ...current, students: [{ ...values, name: values.name.trim(), courseIds: [], createdAt: new Date().toISOString() }, ...current.students] }))
    log(makeActivity('Student created', values.name, 'Create', `${values.department} · GPA ${values.gpa.toFixed(2)}`))
    announce(`${values.name} was added to the student directory.`)
    return true
  }

  const importStudents = (values: ImportableStudent[]) => {
    if (!values.length) return 0
    const ids = new Set(data.students.map((student) => student.id))
    const emails = new Set(data.students.map((student) => student.email.trim().toLowerCase()))
    for (const student of values) {
      const birthDate = new Date(`${student.dob}T00:00:00Z`)
      if (!Number.isSafeInteger(student.id) || student.id < 1 || student.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(student.email) || !Number.isFinite(birthDate.getTime()) || birthDate >= new Date() || !departments.includes(student.department) || !Number.isFinite(student.gpa) || student.gpa < 0 || student.gpa > 4) {
        fail('Student import rejected', 'Student CSV', 'Validation', 'The selected CSV includes student details that failed validation. Review the flagged rows and try again.')
        return 0
      }
      const email = student.email.trim().toLowerCase()
      if (ids.has(student.id) || emails.has(email)) {
        fail('Student import rejected', 'Student CSV', 'Validation', `Student ID ${student.id} or email ${email} is already in use. Review the flagged rows and try again.`)
        return 0
      }
      ids.add(student.id)
      emails.add(email)
    }

    const createdAt = new Date().toISOString()
    const imported = values.map((student) => ({ ...student, name: student.name.trim(), email: student.email.trim().toLowerCase(), courseIds: [], createdAt }))
    setData((current) => ({ ...current, students: [...imported, ...current.students] }))
    log(makeActivity('Students imported', 'Student directory', 'Create', `${imported.length} student records imported from CSV.`))
    announce(`${imported.length} ${imported.length === 1 ? 'student was' : 'students were'} added to the directory.`)
    return imported.length
  }

  const updateStudent = (originalId: number, values: Omit<Student, 'courseIds' | 'createdAt'>) => {
    if (data.students.some((student) => student.id === values.id && student.id !== originalId)) return fail('Student not updated', `Student #${values.id}`, 'Validation', 'That student ID is already in use.')
    if (!Number.isInteger(values.id) || values.id <= 0 || !values.name.trim() || !/^\S+@\S+\.\S+$/.test(values.email) || values.gpa < 0 || values.gpa > 4) return fail('Student not updated', `Student #${originalId}`, 'Validation', 'Check the ID, name, email, and GPA range (0.00–4.00).')
    setData((current) => ({
      ...current,
      students: current.students.map((student) => student.id === originalId ? { ...student, ...values, name: values.name.trim() } : student),
      courses: originalId === values.id ? current.courses : current.courses.map((course) => ({ ...course, studentIds: course.studentIds.map((id) => id === originalId ? values.id : id) })),
      enrollments: originalId === values.id ? current.enrollments : current.enrollments.map((item) => item.studentId === originalId ? { ...item, studentId: values.id } : item),
    }))
    log(makeActivity('Student updated', values.name, 'Update', `Student record #${originalId} updated.`))
    announce('Student details saved.')
    return true
  }

  const deleteStudent = (id: number) => {
    const student = data.students.find((item) => item.id === id)
    if (!student) return fail('Student not removed', `Student #${id}`, 'Validation', 'That student record could not be found.')
    setData((current) => ({
      ...current,
      students: current.students.filter((item) => item.id !== id),
      courses: current.courses.map((course) => ({ ...course, studentIds: course.studentIds.filter((studentId) => studentId !== id) })),
      enrollments: current.enrollments.filter((item) => item.studentId !== id),
    }))
    log(makeActivity('Student deleted', student.name, 'Delete', `Removed student #${id} and ${student.courseIds.length} course enrollment(s).`))
    announce(`${student.name} was removed.`)
  }

  const addCourse = (values: { id: number; name: string; instructorId: number | null; capacity: number }) => {
    if (data.courses.some((course) => course.id === values.id)) return fail('Course not added', `Course #${values.id}`, 'Validation', 'That course ID is already in use.')
    if (!Number.isInteger(values.id) || values.id <= 0 || !values.name.trim() || !Number.isInteger(values.capacity) || values.capacity < 1) return fail('Course not added', `Course #${values.id}`, 'Validation', 'Enter a valid course ID, name, and capacity above zero.')
    if (values.instructorId !== null && !data.instructors.some((item) => item.id === values.instructorId)) return fail('Course not added', values.name, 'Validation', 'Choose an instructor that exists in the directory.')
    const instructorIds = values.instructorId === null ? [] : [values.instructorId]
    setData((current) => ({
      ...current,
      courses: [{ id: values.id, name: values.name.trim(), instructorIds, capacity: values.capacity, studentIds: [], createdAt: new Date().toISOString() }, ...current.courses],
      instructors: current.instructors.map((instructor) => instructorIds.includes(instructor.id) ? { ...instructor, courseIds: [...new Set([...instructor.courseIds, values.id])] } : instructor),
    }))
    log(makeActivity('Course created', values.name, 'Create', `Capacity ${values.capacity}${instructorIds.length ? ` · assigned to ${data.instructors.find((item) => item.id === values.instructorId)?.name}` : ''}.`))
    announce(`${values.name} was added to the course catalog.`)
    return true
  }

  const updateCourse = (originalId: number, values: { id: number; name: string; instructorId: number | null; capacity: number }) => {
    const course = data.courses.find((item) => item.id === originalId)
    if (!course) return fail('Course not updated', `Course #${originalId}`, 'Validation', 'That course could not be found.')
    if (data.courses.some((item) => item.id === values.id && item.id !== originalId)) return fail('Course not updated', `Course #${values.id}`, 'Validation', 'That course ID is already in use.')
    if (!Number.isInteger(values.id) || values.id <= 0 || !values.name.trim() || !Number.isInteger(values.capacity) || values.capacity < course.studentIds.length) return fail('Course not updated', values.name, 'Validation', `Capacity must be at least the current enrollment of ${course.studentIds.length}.`)
    if (values.instructorId !== null && !data.instructors.some((item) => item.id === values.instructorId)) return fail('Course not updated', values.name, 'Validation', 'Choose an instructor that exists in the directory.')
    const nextInstructorIds = values.instructorId === null ? [] : [values.instructorId]
    setData((current) => ({
      ...current,
      courses: current.courses.map((item) => item.id === originalId ? { ...item, id: values.id, name: values.name.trim(), capacity: values.capacity, instructorIds: nextInstructorIds } : item),
      instructors: current.instructors.map((instructor) => {
        const withoutOld = instructor.courseIds.filter((courseId) => courseId !== originalId)
        return nextInstructorIds.includes(instructor.id) ? { ...instructor, courseIds: [...new Set([...withoutOld, values.id])] } : { ...instructor, courseIds: originalId === values.id ? withoutOld : withoutOld.map((courseId) => courseId === originalId ? values.id : courseId) }
      }),
      students: originalId === values.id ? current.students : current.students.map((student) => ({ ...student, courseIds: student.courseIds.map((courseId) => courseId === originalId ? values.id : courseId) })),
      enrollments: originalId === values.id ? current.enrollments : current.enrollments.map((item) => item.courseId === originalId ? { ...item, courseId: values.id } : item),
    }))
    log(makeActivity('Course updated', values.name, 'Update', `Course #${originalId} updated · capacity ${values.capacity}.`))
    announce('Course details saved.')
    return true
  }

  const deleteCourse = (id: number) => {
    const course = data.courses.find((item) => item.id === id)
    if (!course) return fail('Course not removed', `Course #${id}`, 'Validation', 'That course could not be found.')
    setData((current) => ({
      ...current,
      courses: current.courses.filter((item) => item.id !== id),
      instructors: current.instructors.map((instructor) => ({ ...instructor, courseIds: instructor.courseIds.filter((courseId) => courseId !== id) })),
      students: current.students.map((student) => ({ ...student, courseIds: student.courseIds.filter((courseId) => courseId !== id) })),
      enrollments: current.enrollments.filter((item) => item.courseId !== id),
    }))
    log(makeActivity('Course deleted', course.name, 'Delete', `Removed course #${id}, its assignments, and ${course.studentIds.length} enrollment(s).`))
    announce(`${course.name} was removed.`)
  }

  const addInstructor = (values: { id: number; name: string; department: Department }) => {
    if (data.instructors.some((instructor) => instructor.id === values.id)) return fail('Instructor not added', `Instructor #${values.id}`, 'Validation', 'That instructor ID is already in use.')
    if (!Number.isInteger(values.id) || values.id <= 0 || !values.name.trim()) return fail('Instructor not added', `Instructor #${values.id}`, 'Validation', 'Enter a valid positive ID and instructor name.')
    setData((current) => ({ ...current, instructors: [{ ...values, name: values.name.trim(), courseIds: [], createdAt: new Date().toISOString() }, ...current.instructors] }))
    log(makeActivity('Instructor created', values.name, 'Create', `${values.department} department.`))
    announce(`${values.name} was added to the faculty directory.`)
    return true
  }

  const updateInstructor = (originalId: number, values: { id: number; name: string; department: Department }) => {
    if (data.instructors.some((instructor) => instructor.id === values.id && instructor.id !== originalId)) return fail('Instructor not updated', `Instructor #${values.id}`, 'Validation', 'That instructor ID is already in use.')
    if (!Number.isInteger(values.id) || values.id <= 0 || !values.name.trim()) return fail('Instructor not updated', `Instructor #${originalId}`, 'Validation', 'Enter a valid positive ID and instructor name.')
    setData((current) => ({
      ...current,
      instructors: current.instructors.map((item) => item.id === originalId ? { ...item, ...values, name: values.name.trim() } : item),
      courses: originalId === values.id ? current.courses : current.courses.map((course) => ({ ...course, instructorIds: course.instructorIds.map((id) => id === originalId ? values.id : id) })),
    }))
    log(makeActivity('Instructor updated', values.name, 'Update', `Instructor record #${originalId} updated.`))
    announce('Instructor details saved.')
    return true
  }

  const deleteInstructor = (id: number) => {
    const instructor = data.instructors.find((item) => item.id === id)
    if (!instructor) return fail('Instructor not removed', `Instructor #${id}`, 'Validation', 'That instructor could not be found.')
    setData((current) => ({
      ...current,
      instructors: current.instructors.filter((item) => item.id !== id),
      courses: current.courses.map((course) => ({ ...course, instructorIds: course.instructorIds.filter((instructorId) => instructorId !== id) })),
    }))
    log(makeActivity('Instructor deleted', instructor.name, 'Delete', `Removed instructor #${id} and ${instructor.courseIds.length} course assignment(s).`))
    announce(`${instructor.name} was removed.`)
  }

  const enroll = (studentId: number, courseId: number) => {
    const student = data.students.find((item) => item.id === studentId)
    const course = data.courses.find((item) => item.id === courseId)
    if (!student) return fail('Enrollment rejected', `Student #${studentId}`, 'Enrollment', 'Select a student that exists in the directory.')
    if (!course) return fail('Enrollment rejected', `Course #${courseId}`, 'Enrollment', 'Select a course that exists in the catalog.')
    if (data.enrollments.some((item) => item.studentId === studentId && item.courseId === courseId)) return fail('Enrollment rejected', student.name, 'Enrollment', 'This student is already enrolled in that course.')
    if (course.studentIds.length >= course.capacity) return fail('Enrollment rejected', course.name, 'Enrollment', 'This course has reached its maximum capacity.')
    setData((current) => ({
      ...current,
      enrollments: [{ studentId, courseId, createdAt: new Date().toISOString() }, ...current.enrollments],
      students: current.students.map((item) => item.id === studentId ? { ...item, courseIds: [...new Set([...item.courseIds, courseId])] } : item),
      courses: current.courses.map((item) => item.id === courseId ? { ...item, studentIds: [...new Set([...item.studentIds, studentId])] } : item),
    }))
    log(makeActivity('Enrollment recorded', student.name, 'Enrollment', `Enrolled in ${course.name} · ${course.studentIds.length + 1}/${course.capacity} seats.`))
    announce(`${student.name} is enrolled in ${course.name}.`)
    return true
  }

  const removeEnrollment = (studentId: number, courseId: number) => {
    const student = data.students.find((item) => item.id === studentId)
    const course = data.courses.find((item) => item.id === courseId)
    if (!data.enrollments.some((item) => item.studentId === studentId && item.courseId === courseId)) return fail('Enrollment not removed', student?.name ?? `Student #${studentId}`, 'Validation', 'That enrollment could not be found.')
    setData((current) => ({
      ...current,
      enrollments: current.enrollments.filter((item) => !(item.studentId === studentId && item.courseId === courseId)),
      students: current.students.map((item) => item.id === studentId ? { ...item, courseIds: item.courseIds.filter((id) => id !== courseId) } : item),
      courses: current.courses.map((item) => item.id === courseId ? { ...item, studentIds: item.studentIds.filter((id) => id !== studentId) } : item),
    }))
    log(makeActivity('Enrollment removed', student?.name ?? `Student #${studentId}`, 'Delete', `Removed from ${course?.name ?? `Course #${courseId}`}.`))
    announce('Student removed from the course.')
  }

  const assignCourse = (instructorId: number, courseId: number) => {
    const instructor = data.instructors.find((item) => item.id === instructorId)
    const course = data.courses.find((item) => item.id === courseId)
    if (!instructor) return fail('Assignment rejected', `Instructor #${instructorId}`, 'Assignment', 'Select an instructor that exists in the directory.')
    if (!course) return fail('Assignment rejected', `Course #${courseId}`, 'Assignment', 'Select a course that exists in the catalog.')
    if (course.instructorIds.includes(instructorId)) return fail('Assignment rejected', instructor.name, 'Assignment', 'This instructor is already assigned to that course.')
    setData((current) => ({
      ...current,
      courses: current.courses.map((item) => item.id === courseId ? { ...item, instructorIds: [...item.instructorIds, instructorId] } : item),
      instructors: current.instructors.map((item) => item.id === instructorId ? { ...item, courseIds: [...new Set([...item.courseIds, courseId])] } : item),
    }))
    log(makeActivity('Course assigned', instructor.name, 'Assignment', `Assigned ${course.name} to ${instructor.name}.`))
    announce(`${course.name} assigned to ${instructor.name}.`)
    return true
  }

  const resetDemo = () => {
    setData(initialData)
    setPreferences(defaultPreferences)
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(PREFS_KEY)
    log(makeActivity('Demo data reset', 'University workspace', 'System', 'Restored original sample records and demonstration data.'))
    announce('Demo data has been restored to its starting state.')
  }

  const updatePreferences = (next: Partial<Preferences>) => setPreferences((current) => ({ ...current, ...next }))
  const globalMatches: { section: Section; id: number; name: string; detail: string }[] = search.trim() ? [
    ...data.students.filter((item) => `${item.id} ${item.name} ${item.email}`.toLowerCase().includes(search.toLowerCase())).map((item) => ({ section: 'Students' as const, id: item.id, name: item.name, detail: `Student · ID ${item.id} · ${item.department}` })),
    ...data.courses.filter((item) => `${item.id} ${item.name}`.toLowerCase().includes(search.toLowerCase())).map((item) => ({ section: 'Courses' as const, id: item.id, name: item.name, detail: `Course · ID ${item.id} · ${item.studentIds.length} enrolled` })),
    ...data.instructors.filter((item) => `${item.id} ${item.name} ${item.department}`.toLowerCase().includes(search.toLowerCase())).map((item) => ({ section: 'Instructors' as const, id: item.id, name: item.name, detail: `Instructor · ID ${item.id} · ${item.department}` })),
  ].slice(0, 6) : []
  const unreadCount = Math.min(data.activities.filter((item) => item.status === 'error').length + data.activities.filter((item) => item.type !== 'System').length, 9)
  const pageTitle = section === 'Reports & Analytics' ? 'Reports & analytics' : section === 'Activity Logs' ? 'Activity log' : section

  return (
    <div className={`app-frame${collapsed ? ' sidebar-collapsed' : ''}`}>
      <aside className={`sidebar${mobileNav ? ' mobile-open' : ''}`} aria-label="Main navigation">
        <div className="brand-lockup">
          <span className="brand-mark"><BookOpenCheck /></span>
          {!collapsed && <span className="brand-copy"><strong>Northstar</strong><small>UNIVERSITY</small></span>}
          <button className="mobile-close" type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X /></button>
        </div>
        <div className="workspace-switcher">
          <span className="workspace-avatar">N</span>
          {!collapsed && <span className="workspace-label"><strong>Northstar University</strong><small>Administration</small></span>}
          {!collapsed && <ChevronsUpDown className="workspace-chevron" />}
        </div>
        <nav className="nav-list">
          {(['workspace', 'operations', 'system'] as const).map((group) => (
            <div className="nav-group" key={group}>
              {!collapsed && <p className="nav-caption">{group === 'workspace' ? 'Workspace' : group === 'operations' ? 'Operations' : 'System'}</p>}
              {navigation.filter((item) => item.group === group).map(({ label, icon: Icon }) => (
                <button key={label} type="button" className={`nav-item${section === label ? ' active' : ''}`} onClick={() => { setSection(label); setMobileNav(false); setSearch('') }} title={collapsed ? label : undefined} aria-current={section === label ? 'page' : undefined}>
                  <Icon aria-hidden="true" />
                  {!collapsed && <span>{label}</span>}
                  {!collapsed && label === 'Activity Logs' && <span className="nav-live-dot" />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="term-card"><span className="term-dot" />{!collapsed && <span><strong>Fall 2026</strong><small>Academic term</small></span>}</div>
          <div className="admin-profile">
            <span className="avatar avatar-admin">AD</span>
            {!collapsed && <span className="admin-name"><strong>Admin Director</strong><small>Administrator</small></span>}
            {!collapsed && <><button className="profile-more" type="button" aria-label="Open settings" title="Settings" onClick={() => setSection('Settings')}><Settings /></button><button className="profile-more profile-logout" type="button" aria-label="Sign out" title="Sign out" onClick={() => announce('Authentication is not connected in this local prototype; no account session was ended.')}><LogOut /></button></>}
          </div>
        </div>
        <button type="button" className="collapse-button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <ChevronRight /> : <ChevronLeft />}{!collapsed && <span>Collapse sidebar</span>}
        </button>
      </aside>

      {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="mobile-menu" aria-label="Open navigation" onClick={() => { setCollapsed(false); setMobileNav(true) }}><Menu /></button>
            <div className="breadcrumbs"><span>Administration</span><ChevronRight /><strong>{pageTitle}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="global-search-wrap"><label className="global-search"><Search aria-hidden="true" /><input ref={globalSearchRef} value={search} onFocus={() => setGlobalSearchOpen(true)} onChange={(event) => { setSearch(event.target.value); setGlobalSearchOpen(true) }} onKeyDown={(event) => { if (event.key === 'Enter' && globalMatches[0]) { setSection(globalMatches[0].section); setGlobalSearchOpen(false) } }} placeholder="Search records…" aria-label="Search records" aria-autocomplete="list" aria-expanded={globalSearchOpen && Boolean(search.trim())} /><kbd><Command /> K</kbd></label>{search && <button type="button" className="global-search-clear" aria-label="Clear global search" onClick={() => { setSearch(''); setGlobalSearchOpen(false); globalSearchRef.current?.focus() }}><X /></button>}{globalSearchOpen && search.trim() && <div className="global-results" role="listbox" aria-label="Matching university records">{globalMatches.length ? globalMatches.map((match) => <button type="button" role="option" aria-selected="false" key={`${match.section}-${match.id}`} onClick={() => { setSection(match.section); setGlobalSearchOpen(false) }}><span className="search-result-icon">{match.section === 'Students' ? <Users /> : match.section === 'Courses' ? <BookOpen /> : <GraduationCap />}</span><span><strong>{match.name}</strong><small>{match.detail}</small></span><ArrowRight /></button>) : <p>No matching students, courses, or instructors.</p>}</div>}</div>
            <div className="topbar-divider" />
            <span className="term-pill"><span className="term-dot" /> Fall 2026 <ChevronDown /></span>
            <div className="notification-wrap">
              <Button variant="ghost" size="icon" className="notification-button" aria-label="Notifications" aria-expanded={showNotifications} onClick={() => setShowNotifications((value) => !value)}><Bell />{unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}</Button>
              {showNotifications && <div className="notification-popover"><div className="popover-heading"><div><strong>Notifications</strong><small>Recent system activity</small></div><button type="button" onClick={() => { setShowNotifications(false); setSection('Activity Logs') }}>View all</button></div>{data.activities.slice(0, 4).map((item) => <div className="notification-row" key={item.id}><span className={`activity-indicator ${item.status}`} /><span><strong>{item.operation}</strong><small>{item.entity}</small></span></div>)}</div>}
            </div>
            <div className="profile-menu-wrap"><button type="button" className="top-profile" onClick={() => setShowProfileMenu((value) => !value)} aria-label="Open administrator menu" aria-expanded={showProfileMenu}><span className="avatar avatar-admin">AD</span><span className="top-profile-name"><strong>Admin Director</strong><small>Administrator</small></span><ChevronDown /></button>{showProfileMenu && <div className="profile-popover"><button type="button" onClick={() => { setSection('Settings'); setShowProfileMenu(false) }}><Settings />Settings</button><button type="button" onClick={() => { setShowProfileMenu(false); announce('Authentication is not connected in this local prototype; no account session was ended.') }}><LogOut />Sign out</button><p>Account access is not connected in this prototype.</p></div>}</div>
          </div>
        </header>

        <main className="page-content">
          {section === 'Overview' ? (
            <OverviewPage data={data} stats={stats} onNavigate={setSection} />
          ) : section === 'Reports & Analytics' ? (
            <ReportsPage data={data} stats={stats} search={search} />
          ) : section === 'Activity Logs' ? (
            <ActivityPage data={data} search={search} />
          ) : section === 'Settings' ? (
            <SettingsPage preferences={preferences} onPreferencesChange={updatePreferences} onReset={resetDemo} />
          ) : (
            <ManagementPage section={section} data={data} search={search} compactRows={preferences.compactRows} onCompactRowsChange={(value) => updatePreferences({ compactRows: value })} onAddStudent={addStudent} onImportStudents={importStudents} onUpdateStudent={updateStudent} onDeleteStudent={deleteStudent} onAddCourse={addCourse} onUpdateCourse={updateCourse} onDeleteCourse={deleteCourse} onAddInstructor={addInstructor} onUpdateInstructor={updateInstructor} onDeleteInstructor={deleteInstructor} onEnroll={enroll} onRemoveEnrollment={removeEnrollment} onAssignCourse={assignCourse} />
          )}
        </main>
        <footer className="app-footer"><span><ShieldCheck /> University administration</span><span>Prototype data · Stored in this browser</span><button type="button" onClick={() => announce('This prototype simulates the course system locally. No backend is connected.', 'success')}><CircleHelp /> Help</button></footer>
      </div>

      {toast && <div className={`toast ${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'}><span className="toast-indicator" /><span>{toast.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X /></button></div>}
      {!ready && <div className="hydration-shield" aria-hidden="true"><Sparkles /></div>}
    </div>
  )
}
