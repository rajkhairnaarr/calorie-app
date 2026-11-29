// Field names match the database columns, so rows need no mapping.
export type Sex = 'male' | 'female'
export type Goal = 'lose' | 'maintain' | 'gain'
export type Pattern = 'steady' | 'cycling'
export type DayType = 'steady' | 'high' | 'low'
export type Meal = 'breakfast' | 'lunch' | 'snack' | 'dinner'
export type Macros = { kcal: number; protein: number; carbs: number; fat: number }

export type Profile = {
  id: string
  name: string
  sex: Sex
  age: number
  height_cm: number
  weight_kg: number
  goal_weight_kg: number
  goal: Goal
  speed: number
  activity: number
  protein_per_kg: number
  pattern: Pattern
  high_days: number[] // 0 = Monday
}

export type TargetRow = {
  id: string
  effective_from: string
  pattern: Pattern
  high_days: number[]
  steady: Macros
  high: Macros
  low: Macros
}

export type LogEntry = { id: string; local_date: string; meal: Meal; raw_text: string; created_at: string }

export type LogItem = Macros & {
  id: string
  entry_id: string
  food_id: string | null
  name: string
  qty: number
  unit: string
  grams: number
  source: 'parsed' | 'edited' | 'manual'
  guessed: boolean
  position: number
}

export type EditEvent = { id: string; entry_id: string; before: LogItem[]; after: LogItem[]; created_at: string }
export type WeightLog = { id: string; local_date: string; kg: number }
export type ParseMiss = { id: string; phrase: string; created_at: string }

export type Food = {
  id: string
  name: string
  /** per 100 g */
  kcal: number
  protein: number
  carbs: number
  fat: number
  default_g: number
  /** unit name to grams, e.g. { roti: 40, katori: 150 } */
  units: Record<string, number>
  source: 'indb' | 'ifct' | 'usda' | 'estimate' | 'user'
}

export type FoodAlias = { id: string; food_id: string; alias: string }

export type Tables = {
  profiles: Profile
  targets: TargetRow
  log_entries: LogEntry
  log_items: LogItem
  edit_events: EditEvent
  weight_logs: WeightLog
  parse_misses: ParseMiss
  foods: Food
  food_aliases: FoodAlias
}
