export type Department = 'Computer Science' | 'Artificial Intelligence' | 'Information Technology' | 'Information Systems'

export type Student = {
  id: number
  name: string
  email: string
  dob: string
  department: Department
  gpa: number
  courseIds: number[]
  createdAt: string
}

export type Course = {
  id: number
  name: string
  instructorIds: number[]
  capacity: number
  studentIds: number[]
  createdAt: string
}

export type Instructor = {
  id: number
  name: string
  department: Department
  courseIds: number[]
  createdAt: string
}

export type Enrollment = {
  studentId: number
  courseId: number
  createdAt: string
}

export type Activity = {
  id: string
  operation: string
  entity: string
  type: 'Create' | 'Update' | 'Delete' | 'Enrollment' | 'Assignment' | 'Validation' | 'System'
  timestamp: string
  status: 'success' | 'error'
  details: string
}

export type UniversityData = {
  students: Student[]
  courses: Course[]
  instructors: Instructor[]
  enrollments: Enrollment[]
  activities: Activity[]
}

const seedReferenceDate = new Date('2026-12-26T12:00:00.000Z')
const recent = (daysAgo: number) => new Date(seedReferenceDate.getTime() - daysAgo * 86400000).toISOString()

export const departments: Department[] = [
  'Computer Science',
  'Artificial Intelligence',
  'Information Technology',
  'Information Systems',
]

export const departmentCode: Record<Department, string> = {
  'Computer Science': 'CS',
  'Artificial Intelligence': 'AI',
  'Information Technology': 'IT',
  'Information Systems': 'IS',
}

export const initialData: UniversityData = {
  students: [
    { id: 2, name: 'Ali', email: 'ali.hassan@northstar.edu', dob: '2004-03-14', department: 'Artificial Intelligence', gpa: 4.0, courseIds: [3], createdAt: recent(24) },
    { id: 3, name: 'Adel', email: 'adel.mansour@northstar.edu', dob: '2003-11-02', department: 'Computer Science', gpa: 4.0, courseIds: [2, 3], createdAt: recent(21) },
    { id: 4, name: 'Maged', email: 'maged.nabil@northstar.edu', dob: '2004-07-19', department: 'Computer Science', gpa: 3.0, courseIds: [1, 3], createdAt: recent(18) },
    { id: 5, name: 'Lina Farouk', email: 'lina.farouk@northstar.edu', dob: '2003-06-08', department: 'Information Technology', gpa: 3.8, courseIds: [1, 2], createdAt: recent(16) },
    { id: 6, name: 'Omar Khalil', email: 'omar.khalil@northstar.edu', dob: '2004-01-25', department: 'Information Systems', gpa: 3.5, courseIds: [2], createdAt: recent(14) },
    { id: 7, name: 'Maya Saleh', email: 'maya.saleh@northstar.edu', dob: '2003-09-30', department: 'Artificial Intelligence', gpa: 3.9, courseIds: [1, 3], createdAt: recent(11) },
    { id: 8, name: 'Youssef Amin', email: 'youssef.amin@northstar.edu', dob: '2004-05-11', department: 'Computer Science', gpa: 3.2, courseIds: [1, 2], createdAt: recent(8) },
    { id: 9, name: 'Nour Hassan', email: 'nour.hassan@northstar.edu', dob: '2003-12-17', department: 'Information Systems', gpa: 3.7, courseIds: [2, 3], createdAt: recent(5) },
  ],
  courses: [
    { id: 1, name: 'MOT · Modern Operating Theory', instructorIds: [2], capacity: 100, studentIds: [4, 5, 7, 8], createdAt: recent(30) },
    { id: 2, name: 'OOP · Object-Oriented Programming', instructorIds: [3], capacity: 150, studentIds: [3, 5, 6, 8, 9], createdAt: recent(28) },
    { id: 3, name: 'SQL · Database Systems', instructorIds: [1, 4], capacity: 70, studentIds: [2, 3, 4, 7, 9], createdAt: recent(26) },
  ],
  instructors: [
    { id: 1, name: 'Moamen', department: 'Information Systems', courseIds: [3], createdAt: recent(48) },
    { id: 2, name: 'Shady', department: 'Computer Science', courseIds: [1], createdAt: recent(44) },
    { id: 3, name: 'Saad', department: 'Computer Science', courseIds: [2], createdAt: recent(39) },
    { id: 4, name: 'Emad', department: 'Information Technology', courseIds: [3], createdAt: recent(36) },
  ],
  enrollments: [
    { studentId: 2, courseId: 3, createdAt: recent(12) },
    { studentId: 3, courseId: 2, createdAt: recent(13) },
    { studentId: 3, courseId: 3, createdAt: recent(12) },
    { studentId: 4, courseId: 1, createdAt: recent(14) },
    { studentId: 4, courseId: 3, createdAt: recent(12) },
    { studentId: 5, courseId: 1, createdAt: recent(16) },
    { studentId: 5, courseId: 2, createdAt: recent(13) },
    { studentId: 6, courseId: 2, createdAt: recent(13) },
    { studentId: 7, courseId: 1, createdAt: recent(16) },
    { studentId: 7, courseId: 3, createdAt: recent(12) },
    { studentId: 8, courseId: 1, createdAt: recent(16) },
    { studentId: 8, courseId: 2, createdAt: recent(13) },
    { studentId: 9, courseId: 2, createdAt: recent(13) },
    { studentId: 9, courseId: 3, createdAt: recent(12) },
  ],
  activities: [
    { id: 'seed-1', operation: 'Course roster synced', entity: 'SQL · Database Systems', type: 'System', timestamp: recent(0), status: 'success', details: 'Enrollment records reconciled with the course roster.' },
    { id: 'seed-2', operation: 'Student profile created', entity: 'Nour Hassan', type: 'Create', timestamp: recent(1), status: 'success', details: 'Student record added to Information Systems.' },
    { id: 'seed-3', operation: 'Course assignment', entity: 'Moamen', type: 'Assignment', timestamp: recent(2), status: 'success', details: 'Assigned SQL · Database Systems.' },
    { id: 'seed-4', operation: 'Enrollment recorded', entity: 'Lina Farouk', type: 'Enrollment', timestamp: recent(3), status: 'success', details: 'Added to OOP · Object-Oriented Programming.' },
    { id: 'seed-5', operation: 'Course capacity updated', entity: 'MOT · Modern Operating Theory', type: 'Update', timestamp: recent(5), status: 'success', details: 'Capacity set to 100 seats.' },
  ],
}

export function ageFromDob(dob: string) {
  if (!dob) return '—'
  const born = new Date(`${dob}T00:00:00`)
  if (Number.isNaN(born.getTime())) return '—'
  const today = new Date()
  let age = today.getFullYear() - born.getFullYear()
  const beforeBirthday = today.getMonth() < born.getMonth() || (today.getMonth() === born.getMonth() && today.getDate() < born.getDate())
  if (beforeBirthday) age -= 1
  return `${age}`
}

export function shortDate(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(value))
}

export function fullDateTime(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(value))
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}
