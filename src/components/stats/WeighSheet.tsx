import { useState } from 'react'
import { Sheet } from '../Sheet'
import { Stepper } from '../Stepper'
import { Button } from '@/components/ui/button'
import { SheetClose } from '@/components/ui/sheet'

type Props = { initial: number; date: string; onSave: (kg: number) => void; onClose: () => void }

export function WeighSheet({ initial, date, onSave, onClose }: Props) {
  const [kg, setKg] = useState(initial)
  return (
    <Sheet label="log today’s weight" onClose={onClose}>
      <div className="flex flex-col gap-1.5">
        <p className="label">Today · {date}</p>
        <h2 className="font-serif text-title">Your weight</h2>
      </div>
      <Stepper label="weight" unit="kg" value={kg} step={0.1} min={30} max={250} onChange={setKg} />
      <div className="flex items-center gap-3">
        <SheetClose asChild><button type="button" className="h-14 px-4 text-body font-medium text-ink2">Cancel</button></SheetClose>
        <Button type="button" onClick={() => onSave(kg)} className="flex-1">Save</Button>
      </div>
    </Sheet>
  )
}
