import axios from 'axios'
import type {
  Property, PropertySummary, AnomalySummary, MarketData,
  ChatMessage, ChatResponse, Anomaly, AnomalyStatus
} from '../types'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Properties
export const getProperties = (params?: { priority?: string; min_risk?: number }) =>
  api.get<PropertySummary[]>('/properties', { params }).then(r => r.data)

export const getProperty = (id: string) =>
  api.get<Property>(`/properties/${id}`).then(r => r.data)

export const getAnomalySummary = () =>
  api.get<AnomalySummary>('/properties/anomaly-summary').then(r => r.data)

export const getPropertyMarket = (id: string) =>
  api.get<MarketData>(`/properties/${id}/market`).then(r => r.data)

export const updateAnomaly = (
  propertyId: string,
  anomalyId: string,
  status: AnomalyStatus,
  notes: string,
  analystId: string = 'ANALYST-001'
) =>
  api.patch(`/properties/${propertyId}/anomalies/${anomalyId}`, {
    anomaly_id: anomalyId,
    status,
    analyst_notes: notes,
    analyst_id: analystId,
  }).then(r => r.data)

// AVM
export const getAllAVM = () =>
  api.get('/avm').then(r => r.data)

export const getPropertyAVM = (id: string) =>
  api.get(`/avm/${id}`).then(r => r.data)

// Chat
export const sendChatMessage = (
  message: string,
  history: ChatMessage[],
  propertyId?: string,
  sessionId?: string
) =>
  api.post<ChatResponse>('/chat', {
    message,
    conversation_history: history,
    property_id: propertyId,
    session_id: sessionId,
  }).then(r => r.data)

export const getChatSuggestions = () =>
  api.get<{ suggestions: string[] }>('/chat/suggestions').then(r => r.data)
