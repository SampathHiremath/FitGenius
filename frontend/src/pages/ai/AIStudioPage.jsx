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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Fitness Assistant</h1>
        <p className="mt-1 text-sm text-slate-500">
          Powered server-side by Google Gemini. Your API key stays strictly on the backend.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <span>
          AI-generated workout and nutrition suggestions are informational only and are{' '}
          <strong className="text-slate-800">not medical advice</strong>. Consult a qualified professional for medical conditions or injuries.
        </span>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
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
