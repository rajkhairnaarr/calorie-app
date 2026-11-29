import { useState } from 'react'
import { Sheet } from '../Sheet'
import { Stepper } from '../Stepper'

type Props = { initial: number; date: string; onSave: (kg: number) => void; onClose: () => void }

export function WeighSheet({ initial, date, onSave, onClose }: Props) {
  const [kg, setKg] = useState(initial)
  return (
    <Sheet label="log today’s weight" onClose={onClose}>
      <div className="flex flex-col gap-1.5">
        <p className="text-caption text-ink3">today · {date}</p>
        <h2 className="text-title">your weight</h2>
      </div>
      <Stepper label="weight" unit="kg" value={kg} step={0.1} min={30} max={250} onChange={setKg} />
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="h-14 px-4 text-body font-medium text-ink2">cancel</button>
        <button type="button" onClick={() => onSave(kg)} className="btn-primary flex-1">save</button>
      </div>
    </Sheet>
  )
}
