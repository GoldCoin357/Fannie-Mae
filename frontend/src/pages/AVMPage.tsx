import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, AlertCircle } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell
} from 'recharts'
import { getAllAVM } from '../services/api'

interface AVMEntry {
  property_id: string
  address: string
  consensus_value: number
  consensus_floor: number
  consensus_ceiling: number
  variance_pct: number
  appraisal_value?: number
  appraisal_above_ceiling: boolean
}

export default function AVMPage() {
  const [avmData, setAvmData] = useState<AVMEntry[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    getAllAVM().then(setAvmData).catch(console.error)
  }, [])

  const chartData = avmData.map(d => ({
    name: d.property_id,
    floor: d.consensus_floor,
    range: d.consensus_ceiling - d.consensus_floor,
    appraisal: d.appraisal_value,
    consensus: d.consensus_value,
    above_ceiling: d.appraisal_above_ceiling,
  }))

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <TrendingUp className="text-fannie-blue" />
          AVM Analysis
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Automated Valuation Model consensus, floor, ceiling, and appraisal alignment</p>
      </div>

      {/* Flags */}
      {avmData.some(d => d.appraisal_above_ceiling) && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-red-500 mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-red-800">Appraisal Above AVM Ceiling Detected</div>
            <div className="text-xs text-red-600 mt-0.5">
              {avmData.filter(d => d.appraisal_above_ceiling).map(d => d.property_id).join(', ')} — appraisal value(s) exceed AVM consensus ceiling. Review required.
            </div>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="card p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-5">
          AVM Floor–Ceiling Range vs Appraisal Value by Property
        </h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v: number, name: string) => {
                if (name === 'floor') return [`$${v.toLocaleString()}`, 'AVM Floor']
                if (name === 'range') return [`$${v.toLocaleString()}`, 'Floor-to-Ceiling Range']
                return [`$${v.toLocaleString()}`, name]
              }}
            />
            <Bar dataKey="floor" stackId="a" fill="#e5e7eb" name="floor" />
            <Bar dataKey="range" stackId="a" name="range">
              {chartData.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.above_ceiling ? '#fee2e2' : '#bfdbfe'}
                  stroke={entry.above_ceiling ? '#ef4444' : '#3b82f6'}
                  strokeWidth={1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-3 text-xs text-gray-500 justify-center">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-blue-200 border border-blue-400 rounded-sm inline-block" /> Normal Range</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-red-100 border border-red-400 rounded-sm inline-block" /> Above Ceiling</span>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 text-left">Property</th>
              <th className="px-4 py-3 text-right">AVM Floor</th>
              <th className="px-4 py-3 text-right">AVM Consensus</th>
              <th className="px-4 py-3 text-right">AVM Ceiling</th>
              <th className="px-4 py-3 text-right">AVM Range</th>
              <th className="px-4 py-3 text-right">Appraisal</th>
              <th className="px-4 py-3 text-right">Variance</th>
              <th className="px-4 py-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {avmData.map(d => {
              const appraisalVsConsensus = d.appraisal_value
                ? ((d.appraisal_value - d.consensus_value) / d.consensus_value * 100)
                : null
              return (
                <tr
                  key={d.property_id}
                  onClick={() => navigate(`/properties/${d.property_id}`)}
                  className={`hover:bg-blue-50 cursor-pointer ${d.appraisal_above_ceiling ? 'bg-red-50' : ''}`}
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-fannie-blue text-xs">{d.property_id}</div>
                    <div className="text-gray-600 truncate max-w-xs">{d.address}</div>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">${d.consensus_floor.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-semibold">${d.consensus_value.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-600">${d.consensus_ceiling.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-400">${(d.consensus_ceiling - d.consensus_floor).toLocaleString()}</td>
                  <td className={`px-4 py-3 text-right font-medium ${d.appraisal_above_ceiling ? 'text-red-600' : 'text-gray-900'}`}>
                    {d.appraisal_value ? `$${d.appraisal_value.toLocaleString()}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {appraisalVsConsensus !== null ? (
                      <span className={`text-xs font-semibold ${appraisalVsConsensus > 5 ? 'text-red-600' : appraisalVsConsensus > 2 ? 'text-orange-500' : 'text-green-600'}`}>
                        {appraisalVsConsensus > 0 ? '+' : ''}{appraisalVsConsensus.toFixed(1)}%
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {d.appraisal_above_ceiling ? (
                      <span className="badge-critical">Above Ceiling</span>
                    ) : (
                      <span className="badge-low">In Range</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
