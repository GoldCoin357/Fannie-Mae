import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, AlertTriangle, CheckCircle, Building2,
  TrendingUp, MapPin, Home, MessageSquare
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend
} from 'recharts'
import { getProperty, getPropertyMarket, updateAnomaly } from '../services/api'
import type { Property, MarketData, AnomalyStatus } from '../types'

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [property, setProperty] = useState<Property | null>(null)
  const [market, setMarket] = useState<MarketData | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'anomalies' | 'avm' | 'comps' | 'market'>('overview')
  const [reviewModal, setReviewModal] = useState<{ anomalyId: string } | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [reviewStatus, setReviewStatus] = useState<AnomalyStatus>('Under Review')

  useEffect(() => {
    if (!id) return
    getProperty(id).then(setProperty).catch(console.error)
    getPropertyMarket(id).then(setMarket).catch(console.error)
  }, [id])

  const handleAnomalyReview = async () => {
    if (!reviewModal || !property || !id) return
    try {
      await updateAnomaly(id, reviewModal.anomalyId, reviewStatus, reviewNotes)
      const updated = await getProperty(id)
      setProperty(updated)
      setReviewModal(null)
      setReviewNotes('')
    } catch (e) {
      console.error(e)
    }
  }

  if (!property) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-fannie-blue"></div>
      </div>
    )
  }

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'anomalies', label: `Anomalies (${property.anomalies.length})` },
    { id: 'avm', label: 'AVM Analysis' },
    { id: 'comps', label: 'Comparables' },
    { id: 'market', label: 'Market Data' },
  ]

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg mt-0.5">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl font-bold text-fannie-blue">{property.property_id}</h1>
            <PriorityBadge priority={property.review_priority} />
            <RiskBadge score={property.overall_risk_score} />
          </div>
          <div className="flex items-center gap-1.5 text-gray-600">
            <MapPin size={14} />
            <span>{property.address}, {property.city}, {property.state} {property.zip_code}</span>
          </div>
          <div className="text-xs text-gray-400 mt-0.5">{property.msa} · {property.county} County</div>
        </div>
        <button
          onClick={() => navigate(`/chat?property=${property.property_id}`)}
          className="btn-primary flex items-center gap-2"
        >
          <MessageSquare size={15} />
          Ask AI About This Property
        </button>
      </div>

      {/* Quick stats bar */}
      <div className="grid grid-cols-6 gap-3">
        <StatCard label="Appraisal" value={`$${property.appraisal?.appraisal_value.toLocaleString() ?? '—'}`} />
        <StatCard label="BPO" value={`$${property.bpo?.bpo_value.toLocaleString() ?? '—'}`} />
        <StatCard label="AVM Consensus" value={`$${property.avm_summary?.consensus_value.toLocaleString() ?? '—'}`} />
        <StatCard label="Loan Amount" value={`$${property.loan_amount.toLocaleString()}`} />
        <StatCard label="LTV" value={`${(property.ltv * 100).toFixed(1)}%`} warn={property.ltv > 0.8} />
        <StatCard label="GLA" value={`${property.gla.toLocaleString()} sqft`} />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-1">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'border-fannie-blue text-fannie-blue'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-2 gap-5">
          {/* Appraisal */}
          {property.appraisal && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Home size={15} className="text-fannie-blue" /> Appraisal
              </h3>
              <div className="space-y-2 text-sm">
                <InfoRow label="Appraiser" value={property.appraisal.appraiser_name} />
                <InfoRow label="Value" value={`$${property.appraisal.appraisal_value.toLocaleString()}`} bold />
                <InfoRow label="Effective Date" value={property.appraisal.effective_date} />
                <InfoRow label="Condition" value={property.appraisal.condition_rating} />
                <InfoRow label="Neighborhood" value={property.appraisal.neighborhood_rating} />
                <InfoRow label="Market Conditions" value={property.appraisal.market_conditions} />
                {property.appraisal.notes && (
                  <div className="mt-2 p-2 bg-blue-50 rounded text-xs text-gray-600 italic">
                    "{property.appraisal.notes}"
                  </div>
                )}
              </div>
            </div>
          )}
          {/* BPO */}
          {property.bpo && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Building2 size={15} className="text-fannie-blue" /> Broker Price Opinion
              </h3>
              <div className="space-y-2 text-sm">
                <InfoRow label="Broker" value={property.bpo.broker_name} />
                <InfoRow label="BPO Value" value={`$${property.bpo.bpo_value.toLocaleString()}`} bold />
                <InfoRow label="As-Repaired" value={`$${property.bpo.as_repaired_value.toLocaleString()}`} />
                <InfoRow label="Repair Cost" value={`$${property.bpo.estimated_repair_cost.toLocaleString()}`} />
                <InfoRow label="Condition" value={property.bpo.condition} />
                <InfoRow label="Est. Days on Market" value={`${property.bpo.days_on_market_estimate} days`} />
                {property.bpo.notes && (
                  <div className="mt-2 p-2 bg-blue-50 rounded text-xs text-gray-600 italic">
                    "{property.bpo.notes}"
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Vendor Conditions */}
          <div className="card p-5 col-span-2">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Vendor Condition Data</h3>
            <div className="grid grid-cols-4 gap-3">
              {property.vendor_conditions.map(v => (
                <div key={v.vendor} className="border border-gray-200 rounded-lg p-3 text-center">
                  <div className="font-semibold text-fannie-blue text-sm mb-1">{v.vendor}</div>
                  <div className={`text-lg font-bold ${conditionColor(v.condition)}`}>{v.condition}</div>
                  <div className="text-2xl font-bold text-gray-800 mt-1">{v.score}</div>
                  <div className="text-xs text-gray-400">/ 100</div>
                  <div className="mt-2 text-xs text-gray-500">
                    Confidence: {(v.confidence * 100).toFixed(0)}%
                  </div>
                  {v.notes && (
                    <div className="mt-1.5 text-xs text-orange-600 bg-orange-50 rounded p-1">{v.notes}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'anomalies' && (
        <div className="space-y-4">
          {property.anomalies.length === 0 ? (
            <div className="card p-8 text-center">
              <CheckCircle size={40} className="mx-auto mb-3 text-green-400" />
              <p className="font-medium text-gray-700">No anomalies flagged for this property</p>
            </div>
          ) : (
            property.anomalies.map(anomaly => (
              <div key={anomaly.anomaly_id} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle size={16} className={anomaly.severity === 'Critical' || anomaly.severity === 'High' ? 'text-red-500' : 'text-orange-400'} />
                      <span className="font-semibold text-gray-900">{anomaly.anomaly_type}</span>
                      <SeverityBadge severity={anomaly.severity} />
                      <StatusBadge status={anomaly.status} />
                    </div>
                    <p className="text-sm text-gray-600 mb-3">{anomaly.description}</p>
                    <div className="flex gap-4 text-xs text-gray-500">
                      <span>Flagged: {anomaly.flagged_date}</span>
                      {anomaly.resolution_date && <span>Resolved: {anomaly.resolution_date}</span>}
                    </div>
                    {anomaly.analyst_notes && (
                      <div className="mt-3 p-2 bg-green-50 rounded text-xs text-gray-600 border-l-2 border-green-400">
                        <strong>Analyst Notes:</strong> {anomaly.analyst_notes}
                      </div>
                    )}
                    {anomaly.expected_range && (
                      <div className="mt-2 p-2 bg-gray-50 rounded text-xs font-mono text-gray-500">
                        Expected: {JSON.stringify(anomaly.expected_range)} | Detected: {JSON.stringify(anomaly.detected_value)}
                      </div>
                    )}
                  </div>
                  {anomaly.status !== 'Resolved' && anomaly.status !== 'Dismissed' && (
                    <button
                      onClick={() => setReviewModal({ anomalyId: anomaly.anomaly_id })}
                      className="btn-secondary shrink-0"
                    >
                      Review
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'avm' && property.avm_summary && (
        <div className="space-y-5">
          {/* Chart */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <TrendingUp size={15} className="text-fannie-blue" />
              AVM Model Values — Floor / Value / Ceiling
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={property.avm_summary.avm_results.map(r => ({
                name: r.vendor,
                floor: r.floor_value,
                value: r.value - r.floor_value,
                ceiling: r.ceiling_value - r.value,
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={v => `$${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number, name: string) => {
                  if (name === 'floor') return [`$${v.toLocaleString()}`, 'Floor']
                  if (name === 'value') return [`$${v.toLocaleString()}`, 'Above Floor']
                  return [`$${v.toLocaleString()}`, 'Above Value']
                }} />
                <Legend />
                <Bar dataKey="floor" stackId="a" fill="#e0e0e0" name="Floor" />
                <Bar dataKey="value" stackId="a" fill="#0077B6" name="Value (above floor)" />
                <Bar dataKey="ceiling" stackId="a" fill="#90cdf4" name="Ceiling (above value)" />
                {property.appraisal && (
                  <ReferenceLine
                    y={property.appraisal.appraisal_value}
                    stroke="#C8102E"
                    strokeDasharray="5 5"
                    label={{ value: 'Appraisal', fill: '#C8102E', fontSize: 11, position: 'right' }}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Summary table */}
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Vendor</th>
                  <th className="px-4 py-3 text-right">Floor</th>
                  <th className="px-4 py-3 text-right">Value</th>
                  <th className="px-4 py-3 text-right">Ceiling</th>
                  <th className="px-4 py-3 text-right">Range</th>
                  <th className="px-4 py-3 text-right">Confidence</th>
                  <th className="px-4 py-3 text-right">FSD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {property.avm_summary.avm_results.map(r => (
                  <tr key={r.vendor} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-fannie-blue">{r.vendor}</td>
                    <td className="px-4 py-3 text-right text-gray-600">${r.floor_value.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-semibold">${r.value.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-gray-600">${r.ceiling_value.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-gray-500">${(r.ceiling_value - r.floor_value).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${r.confidence_score > 0.85 ? 'text-green-600' : r.confidence_score > 0.75 ? 'text-yellow-600' : 'text-red-500'}`}>
                        {(r.confidence_score * 100).toFixed(0)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-500">{(r.fsd * 100).toFixed(1)}%</td>
                  </tr>
                ))}
                <tr className="bg-blue-50 font-semibold">
                  <td className="px-4 py-3">Consensus</td>
                  <td className="px-4 py-3 text-right">${property.avm_summary.consensus_floor.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-fannie-blue">${property.avm_summary.consensus_value.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">${property.avm_summary.consensus_ceiling.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">${property.avm_summary.consensus_range.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-500" colSpan={2}>Variance: {property.avm_summary.variance_pct}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'comps' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Address</th>
                <th className="px-4 py-3 text-right">Sale Price</th>
                <th className="px-4 py-3 text-right">Sale Date</th>
                <th className="px-4 py-3 text-right">GLA</th>
                <th className="px-4 py-3 text-right">$/sqft</th>
                <th className="px-4 py-3 text-center">Condition</th>
                <th className="px-4 py-3 text-right">Distance</th>
                <th className="px-4 py-3 text-right">Adjusted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {property.comparables.map(c => (
                <tr key={c.comp_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{c.address}</div>
                    <div className="text-xs text-gray-400">{c.city}, {c.state}</div>
                  </td>
                  <td className="px-4 py-3 text-right">${c.sale_price.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-500">{c.sale_date}</td>
                  <td className="px-4 py-3 text-right">{c.gla.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-500">${c.price_per_sqft.toFixed(0)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs font-medium ${conditionColor(c.condition)}`}>{c.condition}</span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">{c.distance_miles} mi</td>
                  <td className="px-4 py-3 text-right font-semibold text-fannie-blue">
                    ${c.adjusted_price.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'market' && market && (
        <div className="grid grid-cols-3 gap-4">
          <MarketCard label="Median Home Price" value={`$${market.median_home_price.toLocaleString()}`} />
          <MarketCard label="YoY Appreciation" value={`${market.yoy_appreciation > 0 ? '+' : ''}${market.yoy_appreciation}%`}
            color={market.yoy_appreciation > 0 ? 'text-green-600' : 'text-red-500'} />
          <MarketCard label="Avg Days on Market" value={`${market.avg_dom} days`} />
          <MarketCard label="List-to-Sale Ratio" value={market.list_to_sale_ratio.toFixed(2)} />
          <MarketCard label="Inventory" value={`${market.inventory_months} months`} />
          <MarketCard label="12-Month Forecast" value={`${market.forecast_12m > 0 ? '+' : ''}${market.forecast_12m}%`}
            color={market.forecast_12m > 0 ? 'text-green-600' : 'text-red-500'} />
          <div className="col-span-3 card p-5">
            <div className="text-sm text-gray-500 mb-1">Market Risk Index</div>
            <div className="flex items-center gap-4">
              <div className="text-3xl font-bold text-gray-800">{market.risk_index.toFixed(1)}</div>
              <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${market.risk_index >= 40 ? 'bg-orange-400' : 'bg-green-400'}`}
                  style={{ width: `${market.risk_index}%` }}
                />
              </div>
              <div className="text-sm text-gray-400">/ 100</div>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="font-bold text-gray-900 mb-4">Review Anomaly</h3>
            <div className="mb-3">
              <label className="text-sm text-gray-600 mb-1 block">Update Status</label>
              <select
                value={reviewStatus}
                onChange={e => setReviewStatus(e.target.value as AnomalyStatus)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Under Review">Under Review</option>
                <option value="Resolved">Resolved</option>
                <option value="Dismissed">Dismissed</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="text-sm text-gray-600 mb-1 block">Analyst Notes</label>
              <textarea
                rows={4}
                value={reviewNotes}
                onChange={e => setReviewNotes(e.target.value)}
                placeholder="Enter review notes..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-fannie-lightblue"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setReviewModal(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleAnomalyReview} className="btn-primary">Save Review</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="card p-3">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-base font-bold ${warn ? 'text-orange-600' : 'text-gray-900'}`}>{value}</div>
    </div>
  )
}

function InfoRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-400 text-xs">{label}</span>
      <span className={`text-xs ${bold ? 'font-bold text-fannie-blue' : 'text-gray-700'}`}>{value}</span>
    </div>
  )
}

function MarketCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-xl font-bold ${color ?? 'text-gray-900'}`}>{value}</div>
    </div>
  )
}

function SeverityBadge({ severity }: { severity: string }) {
  const cls: Record<string, string> = {
    Critical: 'badge-critical', High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low'
  }
  return <span className={cls[severity] ?? 'badge-low'}>{severity}</span>
}

function StatusBadge({ status }: { status: string }) {
  const cls: Record<string, string> = {
    Pending: 'bg-gray-100 text-gray-600',
    'Under Review': 'bg-blue-100 text-blue-700',
    Resolved: 'bg-green-100 text-green-700',
    Dismissed: 'bg-gray-100 text-gray-400',
  }
  return (
    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${cls[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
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
    <span className={`font-bold text-xs px-2 py-1 rounded-full ${color}`}>
      Risk: {score.toFixed(0)}/100
    </span>
  )
}

function conditionColor(condition: string) {
  const colors: Record<string, string> = {
    Excellent: 'text-green-600', Good: 'text-emerald-500',
    Average: 'text-yellow-600', Fair: 'text-orange-500', Poor: 'text-red-600'
  }
  return colors[condition] ?? 'text-gray-600'
}
