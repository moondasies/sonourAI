export interface TimeRange {
  start: string;
  end: string;
}

export interface Doctor {
  id: string;
  name: string;
  department: string;
  working_days: string[];
  time_range: TimeRange;
  slot_duration: number;
  is_active: boolean;
  created_at: string;
}

export interface Slot {
  date: string;
  time_slot: string;
  doctor_id: string;
  doctor_name: string;
  department: string;
}

export interface Appointment {
  id: string;
  patient_name: string;
  patient_phone: string;
  doctor_id: string;
  doctor_name: string;
  department: string;
  date: string;
  time_slot: string;
  symptoms: string[];
  conversation_id?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at: string;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  messages: Message[];
  extracted_symptoms: string[];
  assigned_department?: string;
  suggested_doctor?: string;
  booking_status: 'pending' | 'booked' | 'abandoned';
  appointment_id?: string;
  urgency: 'low' | 'medium' | 'high';
  created_at: string;
  updated_at: string;
}

export interface BookingPanelDoctor {
  id: string;
  name: string;
  department: string;
  slots: Slot[];
}

export interface BookingPanel {
  department: string;
  doctors: BookingPanelDoctor[];
}

export interface ChatResponse {
  conversation_id: string;
  reply: string;
  next_step: 'ask_question' | 'suggest_doctor' | 'show_slots' | 'confirm_booking';
  symptoms: string[];
  possible_departments: string[];
  urgency: 'low' | 'medium' | 'high';
  confidence: number;
  booking_panel?: BookingPanel;
}

export interface KnowledgeBaseEntry {
  id: string;
  type: 'prompt' | 'text' | 'url' | 'file';
  title: string;
  content: string;
  url?: string;
  file_path?: string;
  active: boolean;
  created_at: string;
}

export interface HospitalConfig {
  name: string;
  type: string;
  address: string;
  phone: string;
  emergency_number: string;
  departments: string[];
  system_prompt: string;
  ai_provider: 'groq' | 'openai';
  ai_api_key: string;
  ai_model: string;
  confidence_threshold: number;
  slot_duration: number;
  
  // Voice Config
  elevenlabs_active: boolean;
  elevenlabs_api_key: string;
  voice_settings: Record<string, string>;
  
  setup_complete: boolean;
  setup_step: number;
}

export interface SystemStats {
  total_doctors: number;
  total_appointments: number;
  today_appointments: number;
  total_conversations: number;
  booked_conversations: number;
  total_kb_entries: number;
  urgency_stats?: any[];
  trend_stats?: any[];
  hourly_stats?: any[];
}
