export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      academic_terms: {
        Row: {
          grade_id: number
          id: string
          is_published: boolean
          name: string
          sort_order: number
          term_number: number
        }
        ComputedFields: never
        Insert: {
          grade_id: number
          id?: string
          is_published?: boolean
          name: string
          sort_order?: number
          term_number: number
        }
        Update: {
          grade_id?: number
          id?: string
          is_published?: boolean
          name?: string
          sort_order?: number
          term_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "academic_terms_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
        ]
      }
      access_codes: {
        Row: {
          code_hash: string
          code_hint: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          last_used_at: string | null
          redeemed_at: string | null
          revoked: boolean
          student_id: string
          use_count: number
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          code_hint: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          last_used_at?: string | null
          redeemed_at?: string | null
          revoked?: boolean
          student_id: string
          use_count?: number
        }
        Update: {
          code_hash?: string
          code_hint?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          last_used_at?: string | null
          redeemed_at?: string | null
          revoked?: boolean
          student_id?: string
          use_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "access_codes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          grade_id: number | null
          id: string
          is_published: boolean
          title: string
          visible_from: string | null
          visible_until: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          grade_id?: number | null
          id?: string
          is_published?: boolean
          title: string
          visible_from?: string | null
          visible_until?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          grade_id?: number | null
          id?: string
          is_published?: boolean
          title?: string
          visible_from?: string | null
          visible_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "announcements_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_attempts: {
        Row: {
          assessment_id: string
          grading_status: string
          id: string
          max_score: number | null
          score: number | null
          started_at: string
          status: string
          student_id: string
          submitted_at: string | null
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          grading_status?: string
          id?: string
          max_score?: number | null
          score?: number | null
          started_at?: string
          status?: string
          student_id: string
          submitted_at?: string | null
        }
        Update: {
          assessment_id?: string
          grading_status?: string
          id?: string
          max_score?: number | null
          score?: number | null
          started_at?: string
          status?: string
          student_id?: string
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessment_attempts_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          assessment_type: string
          available_from: string | null
          available_until: string | null
          created_at: string
          grade_id: number
          id: string
          instructions: string | null
          is_published: boolean
          lesson_id: string | null
          max_attempts: number
          passing_score: number
          show_explanations: boolean
          show_results: string
          term_id: string | null
          time_limit_minutes: number | null
          title: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          assessment_type?: string
          available_from?: string | null
          available_until?: string | null
          created_at?: string
          grade_id: number
          id?: string
          instructions?: string | null
          is_published?: boolean
          lesson_id?: string | null
          max_attempts?: number
          passing_score?: number
          show_explanations?: boolean
          show_results?: string
          term_id?: string | null
          time_limit_minutes?: number | null
          title: string
          unit_id?: string | null
        }
        Update: {
          assessment_type?: string
          available_from?: string | null
          available_until?: string | null
          created_at?: string
          grade_id?: number
          id?: string
          instructions?: string | null
          is_published?: boolean
          lesson_id?: string | null
          max_attempts?: number
          passing_score?: number
          show_explanations?: boolean
          show_results?: string
          term_id?: string | null
          time_limit_minutes?: number | null
          title?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessments_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "academic_terms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      attempt_answers: {
        Row: {
          attempt_id: string
          awarded_marks: number | null
          grading_status: string
          id: string
          question_id: string
          response: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          awarded_marks?: number | null
          grading_status?: string
          id?: string
          question_id: string
          response?: string | null
        }
        Update: {
          attempt_id?: string
          awarded_marks?: number | null
          grading_status?: string
          id?: string
          question_id?: string
          response?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attempt_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "assessment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempt_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      books: {
        Row: {
          created_at: string
          file_path: string | null
          file_url: string | null
          grade: string
          id: string
          subtitle: string | null
          term: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_path?: string | null
          file_url?: string | null
          grade: string
          id?: string
          subtitle?: string | null
          term: string
          title: string
        }
        Update: {
          created_at?: string
          file_path?: string | null
          file_url?: string | null
          grade?: string
          id?: string
          subtitle?: string | null
          term?: string
          title?: string
        }
        Relationships: []
      }
      grades: {
        Row: {
          description: string | null
          id: number
          is_published: boolean
          name: string
          slug: string
          sort_order: number
          stage: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id: number
          is_published?: boolean
          name: string
          slug: string
          sort_order?: number
          stage: string
        }
        Update: {
          description?: string | null
          id?: number
          is_published?: boolean
          name?: string
          slug?: string
          sort_order?: number
          stage?: string
        }
        Relationships: []
      }
      learning_resources: {
        Row: {
          allow_download: boolean
          created_at: string
          description: string | null
          file_path: string
          file_size: number
          id: string
          is_published: boolean
          lesson_id: string
          mime_type: string
          resource_type: string
          title: string
        }
        ComputedFields: never
        Insert: {
          allow_download?: boolean
          created_at?: string
          description?: string | null
          file_path: string
          file_size?: number
          id?: string
          is_published?: boolean
          lesson_id: string
          mime_type?: string
          resource_type?: string
          title: string
        }
        Update: {
          allow_download?: boolean
          created_at?: string
          description?: string | null
          file_path?: string
          file_size?: number
          id?: string
          is_published?: boolean
          lesson_id?: string
          mime_type?: string
          resource_type?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_resources_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          objectives: string | null
          sort_order: number
          title: string
          unit_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          objectives?: string | null
          sort_order?: number
          title: string
          unit_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          objectives?: string | null
          sort_order?: number
          title?: string
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          grade_id: number | null
          group_name: string | null
          id: string
          parent_phone: string | null
          phone: string | null
          status: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          grade_id?: number | null
          group_name?: string | null
          id: string
          parent_phone?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          username: string
        }
        Update: {
          created_at?: string
          full_name?: string
          grade_id?: number | null
          group_name?: string | null
          id?: string
          parent_phone?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          assessment_id: string
          correct_answer: string | null
          explanation: string | null
          id: string
          max_marks: number
          options: NonNullable<Json>
          question_text: string
          question_type: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          correct_answer?: string | null
          explanation?: string | null
          id?: string
          max_marks?: number
          options?: NonNullable<Json>
          question_text: string
          question_type: string
          sort_order?: number
        }
        Update: {
          assessment_id?: string
          correct_answer?: string | null
          explanation?: string | null
          id?: string
          max_marks?: number
          options?: NonNullable<Json>
          question_text?: string
          question_type?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      student_progress: {
        Row: {
          completed_at: string | null
          id: string
          last_activity_at: string
          lesson_id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          id?: string
          last_activity_at?: string
          lesson_id: string
          status?: string
          student_id: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          last_activity_at?: string
          lesson_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          sort_order: number
          term_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          sort_order?: number
          term_id: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          sort_order?: number
          term_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "academic_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_view_assessment: { Args: { _a: string }; Returns: boolean }
      can_view_lesson: { Args: { _lesson: string }; Returns: boolean }
      can_view_term: { Args: { _term: string }; Returns: boolean }
      can_view_unit: { Args: { _unit: string }; Returns: boolean }
      get_assessment_questions: {
        Args: { _assessment: string }
        Returns: {
          id: string
          max_marks: number
          options: Json
          question_text: string
          question_type: string
          sort_order: number
        }[]
      }
      get_attempt_review: {
        Args: { _attempt: string }
        Returns: {
          awarded_marks: number
          correct_answer: string
          explanation: string
          grading_status: string
          max_marks: number
          options: Json
          question_id: string
          question_text: string
          question_type: string
          response: string
        }[]
      }
      grade_answer: {
        Args: { _answer: string; _marks: number }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      my_grade: { Args: Record<PropertyKey, never>; Returns: number }
      normalize_answer: { Args: { _s: string }; Returns: string }
      save_answer: {
        Args: { _attempt: string; _question: string; _response: string }
        Returns: undefined
      }
      start_attempt: { Args: { _assessment: string }; Returns: string }
      submit_attempt: { Args: { _attempt: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "teacher" | "student"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "teacher", "student"],
    },
  },
} as const

