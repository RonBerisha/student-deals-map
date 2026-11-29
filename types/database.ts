export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          is_active: boolean;
          role: Database["public"]["Enums"]["admin_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          full_name: string;
          id: string;
          is_active?: boolean;
          role?: Database["public"]["Enums"]["admin_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          role?: Database["public"]["Enums"]["admin_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          admin_id: string | null;
          changes: Json | null;
          created_at: string;
          entity_id: string;
          entity_table: string;
          id: number;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          admin_id?: string | null;
          changes?: Json | null;
          created_at?: string;
          entity_id: string;
          entity_table: string;
          id?: never;
        };
        Update: {
          action?: string;
          admin_id?: string | null;
          changes?: Json | null;
          created_at?: string;
          entity_id?: string;
          entity_table?: string;
          id?: never;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_admin_id_fkey";
            columns: ["admin_id"];
            isOneToOne: false;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
        ];
      };
      businesses: {
        Row: {
          address: string;
          category_id: string;
          city: string;
          cover_image_path: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          email: string | null;
          gallery_paths: string[];
          id: string;
          instagram_handle: string | null;
          latitude: number;
          logo_path: string | null;
          longitude: number;
          name: string;
          name_search: string | null;
          neighborhood: string | null;
          opening_hours: Json | null;
          phone: string | null;
          published_at: string | null;
          slug: string;
          status: Database["public"]["Enums"]["business_status"];
          updated_at: string;
          website_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          address: string;
          category_id: string;
          city?: string;
          cover_image_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          email?: string | null;
          gallery_paths?: string[];
          id?: string;
          instagram_handle?: string | null;
          latitude: number;
          logo_path?: string | null;
          longitude: number;
          name: string;
          name_search?: never;
          neighborhood?: string | null;
          opening_hours?: Json | null;
          phone?: string | null;
          published_at?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["business_status"];
          updated_at?: string;
          website_url?: string | null;
        };
        Update: {
          address?: string;
          category_id?: string;
          city?: string;
          cover_image_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          email?: string | null;
          gallery_paths?: string[];
          id?: string;
          instagram_handle?: string | null;
          latitude?: number;
          logo_path?: string | null;
          longitude?: number;
          name?: string;
          name_search?: never;
          neighborhood?: string | null;
          opening_hours?: Json | null;
          phone?: string | null;
          published_at?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["business_status"];
          updated_at?: string;
          website_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "businesses_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          description: string | null;
          icon: string;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          icon: string;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          icon?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      deals: {
        Row: {
          business_id: string;
          conditions: string | null;
          created_at: string;
          description: string | null;
          discount_type: Database["public"]["Enums"]["discount_type"];
          discount_value: number | null;
          expires_at: string | null;
          id: string;
          last_verified_at: string | null;
          last_verified_by: string | null;
          requires_student_id: boolean;
          schedule_note: string | null;
          sort_order: number;
          starts_at: string | null;
          status: Database["public"]["Enums"]["deal_status"];
          title: string;
          title_search: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          conditions?: string | null;
          created_at?: string;
          description?: string | null;
          discount_type: Database["public"]["Enums"]["discount_type"];
          discount_value?: number | null;
          expires_at?: string | null;
          id?: string;
          last_verified_at?: string | null;
          last_verified_by?: string | null;
          requires_student_id?: boolean;
          schedule_note?: string | null;
          sort_order?: number;
          starts_at?: string | null;
          status?: Database["public"]["Enums"]["deal_status"];
          title: string;
          title_search?: never;
          updated_at?: string;
        };
        Update: {
          business_id?: string;
          conditions?: string | null;
          created_at?: string;
          description?: string | null;
          discount_type?: Database["public"]["Enums"]["discount_type"];
          discount_value?: number | null;
          expires_at?: string | null;
          id?: string;
          last_verified_at?: string | null;
          last_verified_by?: string | null;
          requires_student_id?: boolean;
          schedule_note?: string | null;
          sort_order?: number;
          starts_at?: string | null;
          status?: Database["public"]["Enums"]["deal_status"];
          title?: string;
          title_search?: never;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deals_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deals_last_verified_by_fkey";
            columns: ["last_verified_by"];
            isOneToOne: false;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          business_id: string;
          created_at: string;
          deal_id: string | null;
          id: string;
          message: string | null;
          reason: Database["public"]["Enums"]["report_reason"];
          reporter_email: string | null;
          reporter_ip_hash: string;
          resolution_note: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: Database["public"]["Enums"]["report_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          created_at?: string;
          deal_id?: string | null;
          id?: string;
          message?: string | null;
          reason: Database["public"]["Enums"]["report_reason"];
          reporter_email?: string | null;
          reporter_ip_hash: string;
          resolution_note?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          updated_at?: string;
        };
        Update: {
          business_id?: string;
          created_at?: string;
          deal_id?: string | null;
          id?: string;
          message?: string | null;
          reason?: Database["public"]["Enums"]["report_reason"];
          reporter_email?: string | null;
          reporter_ip_hash?: string;
          resolution_note?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_deal_id_fkey";
            columns: ["deal_id"];
            isOneToOne: false;
            referencedRelation: "deals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          business_name: string;
          category_id: string | null;
          consent_at: string;
          contact_email: string | null;
          contact_name: string;
          contact_phone: string | null;
          created_at: string;
          id: string;
          image_paths: string[];
          payload: NonNullable<Json>;
          payload_version: number;
          rejection_reason: string | null;
          resulting_business_id: string | null;
          review_notes: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["submission_status"];
          submitter_ip_hash: string;
          target_business_id: string | null;
          type: Database["public"]["Enums"]["submission_type"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          business_name: string;
          category_id?: string | null;
          consent_at: string;
          contact_email?: string | null;
          contact_name: string;
          contact_phone?: string | null;
          created_at?: string;
          id?: string;
          image_paths?: string[];
          payload: NonNullable<Json>;
          payload_version?: number;
          rejection_reason?: string | null;
          resulting_business_id?: string | null;
          review_notes?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["submission_status"];
          submitter_ip_hash: string;
          target_business_id?: string | null;
          type?: Database["public"]["Enums"]["submission_type"];
          updated_at?: string;
        };
        Update: {
          business_name?: string;
          category_id?: string | null;
          consent_at?: string;
          contact_email?: string | null;
          contact_name?: string;
          contact_phone?: string | null;
          created_at?: string;
          id?: string;
          image_paths?: string[];
          payload?: NonNullable<Json>;
          payload_version?: number;
          rejection_reason?: string | null;
          resulting_business_id?: string | null;
          review_notes?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["submission_status"];
          submitter_ip_hash?: string;
          target_business_id?: string | null;
          type?: Database["public"]["Enums"]["submission_type"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_resulting_business_id_fkey";
            columns: ["resulting_business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_target_business_id_fkey";
            columns: ["target_business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      deal_is_public: {
        Args: {
          deal_business_id: string;
          deal_expires_at: string;
          deal_starts_at: string;
          deal_status: Database["public"]["Enums"]["deal_status"];
        };
        Returns: boolean;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      normalize_search: { Args: { value: string }; Returns: string };
      search_deals: {
        Args: { category?: string; max_results?: number; q?: string; skip?: number };
        Returns: {
          address: string;
          business_description: string;
          business_id: string;
          business_name: string;
          business_slug: string;
          category_description: string;
          category_icon: string;
          category_id: string;
          category_name: string;
          category_slug: string;
          category_sort_order: number;
          city: string;
          conditions: string;
          deal_description: string;
          deal_id: string;
          deal_sort_order: number;
          deal_title: string;
          discount_type: Database["public"]["Enums"]["discount_type"];
          discount_value: number;
          email: string;
          expires_at: string;
          instagram_handle: string;
          last_verified_at: string;
          latitude: number;
          longitude: number;
          neighborhood: string;
          opening_hours: Json;
          phone: string;
          requires_student_id: boolean;
          schedule_note: string;
          starts_at: string;
          website_url: string;
        }[];
      };
      today_local: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      admin_role: "owner" | "editor";
      business_status: "draft" | "published" | "hidden";
      deal_status: "draft" | "published" | "hidden";
      discount_type: "percentage" | "fixed_amount" | "special_price" | "free_item" | "other";
      report_reason: "expired" | "incorrect_info" | "business_closed" | "not_honored" | "other";
      report_status: "open" | "in_review" | "resolved" | "dismissed";
      submission_status: "pending" | "approved" | "rejected" | "spam";
      submission_type: "new_business" | "update_business";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      admin_role: ["owner", "editor"],
      business_status: ["draft", "published", "hidden"],
      deal_status: ["draft", "published", "hidden"],
      discount_type: ["percentage", "fixed_amount", "special_price", "free_item", "other"],
      report_reason: ["expired", "incorrect_info", "business_closed", "not_honored", "other"],
      report_status: ["open", "in_review", "resolved", "dismissed"],
      submission_status: ["pending", "approved", "rejected", "spam"],
      submission_type: ["new_business", "update_business"],
    },
  },
} as const;
