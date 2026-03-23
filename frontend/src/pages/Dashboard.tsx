import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle, Clock, XCircle, TrendingUp, Building2, Activity } from 'lucide-react'
import { getAnomalySummary, getProperties } from '../services/api'
import type { AnomalySummary, PropertySummary } from '../types'

export default function Dashboard() {
  const [summary, setSummary] = useState<AnomalySummary | null>(null)
  const [properties, setProperties] = useState<PropertySummary[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    getAnomalySummary().then(setSummary).catch(console.error)
    getProperties().then(setProperties).catch(console.error)
  }, [])

  const urgentProps = properties.filter(p => p.review_priority === 'Urgent')
  const highProps = properties.filter(p => p.review_priority === 'High')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Collateral Risk Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Real-time anomaly monitoring and valuation review</p>
        </div>
        <div className="text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-full">
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <KPICard
          label="Total Anomalies"
          value={summary?.total ?? '—'}
          icon={<AlertTriangle size={20} />}
          color="text-orange-500"
          bg="bg-orange-50"
        />
        <KPICard
          label="Critical Flags"
          value={summary?.by_severity.Critical ?? '—'}
          icon={<XCircle size={20} />}
          color="text-red-600"
          bg="bg-red-50"
          highlight
        />
        <KPICard
          label="Pending Review"
          value={summary?.by_status.Pending ?? '—'}
          icon={<Clock size={20} />}
          color="text-yellow-600"
          bg="bg-yellow-50"
        />
        <KPICard
          label="Resolved"
          value={summary?.by_status.Resolved ?? '—'}
          icon={<CheckCircle size={20} />}
          color="text-green-600"
          bg="bg-green-50"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Anomaly Breakdown */}
        <div className="card p-5 col-span-1">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Activity size={15} className="text-fannie-blue" />
            Anomalies by Severity
          </h2>
          {summary ? (
            <div className="space-y-3">
              {Object.entries(summary.by_severity).map(([sev, count]) => (
                <SeverityBar key={sev} severity={sev} count={count} total={summary.total} />
              ))}
            </div>
          ) : (
            <LoadingState />
          )}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <h3 className="text-xs font-semibold text-gray-500 mb-2">Top Anomaly Types</h3>
            {summary && Object.entries(summary.by_type).slice(0, 4).map(([type, count]) => (
              <div key={type} className="flex justify-between text-xs text-gray-600 py-1">
                <span className="truncate mr-2">{type}</span>
                <span className="font-semibold shrink-0">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Properties Requiring Action */}
        <div className="card p-5 col-span-2">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Building2 size={15} className="text-fannie-blue" />
            Properties Requiring Action
          </h2>
          {urgentProps.length === 0 && highProps.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <CheckCircle size={32} className="mx-auto mb-2 text-green-400" />
              <p className="text-sm">No urgent properties at this time</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...urgentProps, ...highProps].map(p => (
                <PropertyActionRow key={p.property_id} property={p} navigate={navigate} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* All Properties Table */}
      <div className="card">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <TrendingUp size={15} className="text-fannie-blue" />
            All Properties Under Review
          </h2>
          <button onClick={() => navigate('/properties')} className="text-xs text-fannie-lightblue hover:underline">
            View all →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 text-left">Property</th>
                <th className="px-4 py-3 text-right">Appraisal</th>
                <th className="px-4 py-3 text-right">AVM Consensus</th>
                <th className="px-4 py-3 text-right">LTV</th>
                <th className="px-4 py-3 text-center">Anomalies</th>
                <th className="px-4 py-3 text-center">Risk Score</th>
                <th className="px-4 py-3 text-center">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {properties.map(p => (
                <tr
                  key={p.property_id}
                  onClick={() => navigate(`/properties/${p.property_id}`)}
                  className="hover:bg-blue-50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-fannie-blue text-xs">{p.property_id}</div>
                    <div className="text-gray-600">{p.address}</div>
                    <div className="text-xs text-gray-400">{p.city}, {p.state}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {p.appraisal_value ? `$${p.appraisal_value.toLocaleString()}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    {p.avm_consensus ? `$${p.avm_consensus.toLocaleString()}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={p.ltv > 0.8 ? 'text-orange-600 font-semibold' : 'text-gray-600'}>
                      {(p.ltv * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {p.critical_anomaly_count > 0 && (
                      <span className="badge-critical mr-1">{p.critical_anomaly_count} Critical</span>
                    )}
                    {p.anomaly_count > p.critical_anomaly_count && (
                      <span className="text-xs text-gray-500">+{p.anomaly_count - p.critical_anomaly_count}</span>
                    )}
                    {p.anomaly_count === 0 && <span className="text-green-500 text-xs">✓ Clean</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <RiskScore score={p.overall_risk_score} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <PriorityBadge priority={p.review_priority} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function KPICard({ label, value, icon, color, bg, highlight }: {
  label: string; value: number | string; icon: React.ReactNode
  color: string; bg: string; highlight?: boolean
}) {
  return (
    <div className={`card p-4 ${highlight ? 'ring-1 ring-red-200' : ''}`}>
      <div className="flex items-center justify-between mb-3">
        <span className={`p-2 rounded-lg ${bg}`}>
          <span className={color}>{icon}</span>
        </span>
      </div>
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  )
}

function SeverityBar({ severity, count, total }: { severity: string; count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0
  const colors: Record<string, string> = {
    Critical: 'bg-red-500', High: 'bg-orange-400', Medium: 'bg-yellow-400', Low: 'bg-green-400'
  }
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-600 font-medium">{severity}</span>
        <span className="text-gray-500">{count}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${colors[severity] || 'bg-gray-400'} rounded-full transition-all`}
          style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function PropertyActionRow({ property: p, navigate }: { property: PropertySummary; navigate: (to: string) => void }) {
  return (
    <div
      onClick={() => navigate(`/properties/${p.property_id}`)}
      className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-fannie-lightblue hover:bg-blue-50 cursor-pointer transition-colors"
    >
      <div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm text-fannie-blue">{p.property_id}</span>
          <PriorityBadge priority={p.review_priority} />
        </div>
        <div className="text-xs text-gray-500 mt-0.5">{p.address}, {p.city}, {p.state}</div>
      </div>
      <div className="text-right">
        <RiskScore score={p.overall_risk_score} />
        <div className="text-xs text-gray-400 mt-1">{p.anomaly_count} anomalies</div>
      </div>
    </div>
  )
}

function RiskScore({ score }: { score: number }) {
  const color = score >= 75 ? 'text-red-600' : score >= 50 ? 'text-orange-500' : score >= 25 ? 'text-yellow-600' : 'text-green-600'
  return <span className={`font-bold text-sm ${color}`}>{score.toFixed(0)}</span>
}

function PriorityBadge({ priority }: { priority: string }) {
  const classes: Record<string, string> = {
    Urgent: 'badge-critical',
    High: 'badge-high',
    Normal: 'bg-gray-100 text-gray-600 text-xs font-semibold px-2.5 py-0.5 rounded-full',
  }
  return <span className={classes[priority] ?? 'badge-low'}>{priority}</span>
}

function LoadingState() {
  return <div className="animate-pulse space-y-3">{[1,2,3,4].map(i => (
    <div key={i} className="h-4 bg-gray-100 rounded" />
  ))}</div>
}
