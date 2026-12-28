export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type EmploymentStatus = 'active' | 'inactive' | 'resigned' | 'repeat_batch';
export type BatchStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
export type TrainingStatus = 'registered' | 'in_training' | 'tandem' | 'evaluation' | 'completed' | 'withdrawn';
export type FinalResult =
  | 'pending'
  | 'passed'
  | 'failed'
  | 'resigned'
  | 'repeat_batch'
  | 'tandem'
  | 'tandem_recommended'
  | 'tandem_not_recommended';
export type AssignmentStatus = 'active' | 'ended';
export type AssignmentType = 'tandem' | 'transfer' | 'reassignment' | 'backup_bayangan';
export type AttendanceStatus =
  | 'present'
  | 'late'
  | 'absent'
  | 'sick'
  | 'leave'
  | 'permission'
  | 'off_day'
  | 'holiday';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: 'admin';
          avatar_url: string | null;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role?: 'admin';
          avatar_url?: string | null;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: 'admin';
          avatar_url?: string | null;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      training_batches: {
        Row: {
          id: string;
          batch_code: string;
          batch_name: string;
          start_date: string;
          duration_days: number;
          end_date: string;
          trainer_name: string | null;
          target_agents: number;
          notes: string | null;
          status: BatchStatus;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          batch_code: string;
          batch_name: string;
          start_date: string;
          duration_days: number;
          trainer_name?: string | null;
          target_agents?: number;
          notes?: string | null;
          status?: BatchStatus;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          batch_code?: string;
          batch_name?: string;
          start_date?: string;
          duration_days?: number;
          trainer_name?: string | null;
          target_agents?: number;
          notes?: string | null;
          status?: BatchStatus;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      agents: {
        Row: {
          id: string;
          employee_id: string | null;
          full_name: string;
          phone: string | null;
          email: string | null;
          employment_status: EmploymentStatus;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id?: string | null;
          full_name: string;
          phone?: string | null;
          email?: string | null;
          employment_status?: EmploymentStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string | null;
          full_name?: string;
          phone?: string | null;
          email?: string | null;
          employment_status?: EmploymentStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      agent_training_history: {
        Row: {
          id: string;
          agent_id: string;
          batch_id: string;
          start_date: string;
          end_date: string;
          training_status: TrainingStatus;
          final_result: FinalResult;
          final_score: number | null;
          evaluation_date: string | null;
          outcome_notes: string | null;
          repeat_of_history_id: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          agent_id: string;
          batch_id: string;
          start_date: string;
          end_date: string;
          training_status?: TrainingStatus;
          final_result?: FinalResult;
          final_score?: number | null;
          evaluation_date?: string | null;
          outcome_notes?: string | null;
          repeat_of_history_id?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          agent_id?: string;
          batch_id?: string;
          start_date?: string;
          end_date?: string;
          training_status?: TrainingStatus;
          final_result?: FinalResult;
          final_score?: number | null;
          evaluation_date?: string | null;
          outcome_notes?: string | null;
          repeat_of_history_id?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      teams: {
        Row: {
          id: string;
          team_code: string;
          team_name: string;
          team_leader_name: string | null;
          description: string | null;
          target_hc: number;
          actual_hc: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_code: string;
          team_name: string;
          team_leader_name?: string | null;
          description?: string | null;
          target_hc?: number;
          actual_hc?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_code?: string;
          team_name?: string;
          team_leader_name?: string | null;
          description?: string | null;
          target_hc?: number;
          actual_hc?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      agent_team_assignments: {
        Row: {
          id: string;
          agent_id: string;
          team_id: string;
          source_training_history_id: string | null;
          start_date: string;
          end_date: string | null;
          assignment_status: AssignmentStatus;
          assignment_type: AssignmentType;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          agent_id: string;
          team_id: string;
          source_training_history_id?: string | null;
          start_date: string;
          end_date?: string | null;
          assignment_status?: AssignmentStatus;
          assignment_type?: AssignmentType;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          agent_id?: string;
          team_id?: string;
          source_training_history_id?: string | null;
          start_date?: string;
          end_date?: string | null;
          assignment_status?: AssignmentStatus;
          assignment_type?: AssignmentType;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      attendance: {
        Row: {
          id: string;
          agent_id: string;
          team_id: string;
          attendance_date: string;
          status: AttendanceStatus;
          check_in_time: string | null;
          notes: string | null;
          recorded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          agent_id: string;
          team_id: string;
          attendance_date: string;
          status: AttendanceStatus;
          check_in_time?: string | null;
          notes?: string | null;
          recorded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          agent_id?: string;
          team_id?: string;
          attendance_date?: string;
          status?: AttendanceStatus;
          check_in_time?: string | null;
          notes?: string | null;
          recorded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      manpower_targets: {
        Row: {
          id: string;
          team_id: string;
          target_hc: number;
          effective_from: string;
          effective_to: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          target_hc: number;
          effective_from: string;
          effective_to?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          target_hc?: number;
          effective_from?: string;
          effective_to?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          type: string;
          title: string;
          message: string;
          entity_type: string | null;
          entity_id: string | null;
          is_read: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          type: string;
          title: string;
          message: string;
          entity_type?: string | null;
          entity_id?: string | null;
          is_read?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          type?: string;
          title?: string;
          message?: string;
          entity_type?: string | null;
          entity_id?: string | null;
          is_read?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
      };
      activity_logs: {
        Row: {
          id: string;
          actor_admin_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          old_values: Json | null;
          new_values: Json | null;
          correlation_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_admin_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          old_values?: Json | null;
          new_values?: Json | null;
          correlation_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_admin_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          old_values?: Json | null;
          new_values?: Json | null;
          correlation_id?: string | null;
          created_at?: string;
        };
      };
    };
    Functions: {
      get_manpower_summary: {
        Args: { as_of_date?: string };
        Returns: {
          team_id: string;
          team_code: string;
          team_name: string;
          target_hc: number;
          actual_hc: number;
          minus_hc: number;
          over_capacity_hc: number;
          fulfillment_rate: number | null;
        }[];
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
  };
}
