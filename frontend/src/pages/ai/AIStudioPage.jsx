import { useState } from 'react'
import { Bookmark, Bot, Dumbbell, Info, Utensils } from 'lucide-react'
import AIChatTab from './AIChatTab'
import WorkoutGeneratorTab from './WorkoutGeneratorTab'
import NutritionGeneratorTab from './NutritionGeneratorTab'
import SavedAIPlansTab from './SavedAIPlansTab'

const TABS = [
  { id: 'chat', label: 'AI Chat Coach', icon: Bot },
  { id: 'workout', label: 'Workout Generator', icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrition Assistant', icon: Utensils },
  { id: 'saved', label: 'Saved Plans', icon: Bookmark },
]

export default function AIStudioPage() {
  const [activeTab, setActiveTab] = useState('chat')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          FitGenius <span className="text-emerald-400">AI Studio</span>
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Powered server-side by the official Google Gemini API SDK. Your API key stays strictly on the backend.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-xs text-zinc-400">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <span>
          AI-generated workout and nutrition suggestions are for informational purposes only and are{' '}
          <strong className="text-zinc-200">not medical advice</strong>. Consult a qualified professional for medical conditions or injuries.
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === id
                ? 'bg-emerald-500 text-zinc-950'
                : 'border border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-emerald-500/40 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'chat' && <AIChatTab />}
      {activeTab === 'workout' && <WorkoutGeneratorTab />}
      {activeTab === 'nutrition' && <NutritionGeneratorTab />}
      {activeTab === 'saved' && <SavedAIPlansTab />}
    </div>
  )
}
