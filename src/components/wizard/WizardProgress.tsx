import { Check } from 'lucide-react'

type WizardProgressProps = {
  steps: readonly string[]
  current: number
}

export default function WizardProgress({ steps, current }: WizardProgressProps) {
  return (
    <div className="wizard-progress" aria-label="مراحل برآورد">
      {steps.map((label, index) => (
        <div
          key={label}
          className={`wizard-progress-step ${current === index ? 'active' : ''} ${current > index ? 'done' : ''}`}
        >
          <span>{current > index ? <Check size={14} /> : (index + 1).toLocaleString('fa-IR')}</span>
          <small>{label}</small>
        </div>
      ))}
    </div>
  )
}
