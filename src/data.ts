import { ChefHat, Coffee, ConciergeBell } from 'lucide-react'
import scenarios from './scenarios.json'

export const data = scenarios
export type Person = (typeof data.staff)[number]
export type Phase = 'normal' | 'gap' | 'cover' | 'noCover'
export const skills = {
  barista: { icon: Coffee, en: 'Barista', zh: '咖啡师' },
  floor: { icon: ConciergeBell, en: 'Floor', zh: '前厅' },
  kitchen: { icon: ChefHat, en: 'Kitchen', zh: '后厨' },
}
export const people: Record<string, Person> = Object.fromEntries(data.staff.map((p) => [p.id, p]))
export const sick = people[data.sickId]
export const sub = people[data.cover.changes.additions[0].id]
export const delta = data.cover.wages - data.normal.wages
export const affectedDay = Math.floor(data.sickSlot / 2)
export const days = Array.from({ length: 7 }, (_, i) => {
  const date = new Date(data.weekStart)
  date.setUTCDate(date.getUTCDate() + i)
  return {
    date: date.getUTCDate(),
    en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
    zh: '周' + '一二三四五六日'[i],
  }
})
export const money = (cents: number) => 'A$' + (cents / 100).toLocaleString('en-AU')
export function skillFor(person: Person) {
  return skills[person.skills[0] as keyof typeof skills]
}
