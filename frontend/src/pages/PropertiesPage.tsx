import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Filter, Building2 } from 'lucide-react'
import { getProperties } from '../services/api'
import type { PropertySummary } from '../types'

export default function PropertiesPage() {
  const [properties, setProperties] = useState<PropertySummary[]>([])
  const [filter, setFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const navigate = useNavigate()

  useEffect(() => {
    getProperties().then(setProperties).catch(console.error)
  }, [])

  const filtered = properties.filter(p => {
    const matchSearch = !filter || [p.property_id, p.address, p.city, p.state, p.msa]
      .some(f => f?.toLowerCase().includes(filter.toLowerCase()))
    const matchPriority = priorityFilter === 'all' || p.review_priority === priorityFilter
    return matchSearch && matchPriority
  })

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="text-fannie-blue" />
            Properties Under Review
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">{filtered.length} of {properties.length} properties</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search properties..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-fannie-lightblue"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-gray-400" />
          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-fannie-lightblue"
          >
            <option value="all">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Normal">Normal</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map(p => (
          <div
            key={p.property_id}
            onClick={() => navigate(`/properties/${p.property_id}`)}
            className="card p-4 cursor-pointer hover:shadow-md hover:border-fannie-lightblue transition-all"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-bold text-fannie-blue text-sm">{p.property_id}</span>
                  <PriorityBadge priority={p.review_priority} />
                  {p.critical_anomaly_count > 0 && (
                    <span className="badge-critical">{p.critical_anomaly_count} Critical</span>
                  )}
                </div>
                <div className="text-gray-900 font-medium">{p.address}</div>
                <div className="text-gray-500 text-sm">{p.city}, {p.state} {p.zip_code} · {p.msa}</div>
              </div>

              <div className="grid grid-cols-3 gap-6 text-right ml-8">
                <ValueCell label="Appraisal" value={p.appraisal_value} prefix="$" />
                <ValueCell label="BPO" value={p.bpo_value} prefix="$" />
                <ValueCell label="AVM" value={p.avm_consensus} prefix="$" />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-6 text-xs text-gray-500">
              <span>Loan: <strong className="text-gray-700">${p.loan_amount.toLocaleString()}</strong></span>
              <span>LTV: <strong className={p.ltv > 0.8 ? 'text-orange-600' : 'text-gray-700'}>{(p.ltv * 100).toFixed(1)}%</strong></span>
              <span>Anomalies: <strong className="text-gray-700">{p.anomaly_count}</strong></span>
              <span className="ml-auto flex items-center gap-1.5">
                Risk Score: <RiskBadge score={p.overall_risk_score} />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ValueCell({ label, value, prefix }: { label: string; value?: number; prefix?: string }) {
  return (
    <div>
      <div className="text-xs text-gray-400">{label}</div>
      <div className="font-semibold text-gray-900 text-sm">
        {value ? `${prefix || ''}${value.toLocaleString()}` : '—'}
      </div>
    </div>
  )
}

function PriorityBadge({ priority }: { priority: string }) {
  const classes: Record<string, string> = {
    Urgent: 'badge-critical',
    High: 'badge-high',
    Normal: 'bg-gray-100 text-gray-600 text-xs font-semibold px-2.5 py-0.5 rounded-full',
  }
  return <span className={classes[priority] ?? 'badge-low'}>{priority}</span>
}

function RiskBadge({ score }: { score: number }) {
  const color = score >= 75 ? 'bg-red-100 text-red-700' : score >= 50 ? 'bg-orange-100 text-orange-700'
    : score >= 25 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
  return (
    <span className={`font-bold text-xs px-2 py-0.5 rounded-full ${color}`}>
      {score.toFixed(0)}/100
    </span>
  )
}
