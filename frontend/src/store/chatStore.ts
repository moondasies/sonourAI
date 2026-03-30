import { create } from 'zustand';
import type { Message, BookingPanel, ChatResponse, Slot } from '../types';

interface ChatState {
  conversationId: string | null;
  messages: Message[];
  isLoading: boolean;
  symptoms: string[];
  possibleDepartments: string[];
  urgency: 'low' | 'medium' | 'high';
  currentStep: string;
  bookingPanel: BookingPanel | null;
  selectedSlot: Slot | null;
  selectedDoctorId: string | null;
  bookingConfirmed: boolean;
  patientName: string;
  patientPhone: string;

  setConversationId: (id: string) => void;
  addMessage: (msg: Message) => void;
  setLoading: (v: boolean) => void;
  applyResponse: (res: ChatResponse) => void;
  setSelectedSlot: (slot: Slot | null, doctorId: string | null) => void;
  setBookingConfirmed: (v: boolean) => void;
  setPatientName: (v: string) => void;
  setPatientPhone: (v: string) => void;
  reset: () => void;
}

const initialState = {
  conversationId: null,
  messages: [],
  isLoading: false,
  symptoms: [],
  possibleDepartments: [],
  urgency: 'low' as const,
  currentStep: 'ask_question',
  bookingPanel: null,
  selectedSlot: null,
  selectedDoctorId: null,
  bookingConfirmed: false,
  patientName: '',
  patientPhone: '',
};

export const useChatStore = create<ChatState>((set) => ({
  ...initialState,

  setConversationId: (id) => set({ conversationId: id }),

  addMessage: (msg) =>
    set((state) => ({ messages: [...state.messages, msg] })),

  setLoading: (v) => set({ isLoading: v }),

  applyResponse: (res) =>
    set((state) => ({
      conversationId: res.conversation_id,
      symptoms: Array.from(new Set([...state.symptoms, ...res.symptoms])),
      possibleDepartments: res.possible_departments,
      urgency: res.urgency,
      currentStep: res.next_step,
      bookingPanel: res.booking_panel || state.bookingPanel,
    })),

  setSelectedSlot: (slot, doctorId) =>
    set({ selectedSlot: slot, selectedDoctorId: doctorId }),

  setBookingConfirmed: (v) => set({ bookingConfirmed: v }),
  setPatientName: (v) => set({ patientName: v }),
  setPatientPhone: (v) => set({ patientPhone: v }),

  reset: () => set(initialState),
}));
