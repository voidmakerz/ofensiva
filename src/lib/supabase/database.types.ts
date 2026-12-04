
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "checkins": {
                  Row: {
                    "comentario": string | null,"criado_em": string,"data_local": string,"foto_path": string,"group_id": string,"id": string,"minimo": boolean,"modalidade": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comentario"?: string | null,"criado_em"?: string,"data_local": string,"foto_path": string,"group_id": string,"id"?: string,"minimo"?: boolean,"modalidade": string,"user_id": string
                  }
                  Update: {
                    "comentario"?: string | null,"criado_em"?: string,"data_local"?: string,"foto_path"?: string,"group_id"?: string,"id"?: string,"minimo"?: boolean,"modalidade"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checkins_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"group_members": {
                  Row: {
                    "entrou_em": string,"group_id": string,"id": string,"papel": string,"saiu_em": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "entrou_em"?: string,"group_id": string,"id"?: string,"papel": string,"saiu_em"?: string | null,"user_id": string
                  }
                  Update: {
                    "entrou_em"?: string,"group_id"?: string,"id"?: string,"papel"?: string,"saiu_em"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"groups": {
                  Row: {
                    "codigo_convite": string,"criado_em": string,"criado_por": string,"id": string,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo_convite": string,"criado_em"?: string,"criado_por": string,"id"?: string,"nome": string
                  }
                  Update: {
                    "codigo_convite"?: string,"criado_em"?: string,"criado_por"?: string,"id"?: string,"nome"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "criado_em": string,"foto_path": string | null,"id": string,"modalidade": string,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"foto_path"?: string | null,"id": string,"modalidade": string,"nome": string
                  }
                  Update: {
                    "criado_em"?: string,"foto_path"?: string | null,"id"?: string,"modalidade"?: string,"nome"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reacoes": {
                  Row: {
                    "checkin_id": string,"criado_em": string,"emoji": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checkin_id": string,"criado_em"?: string,"emoji": string,"user_id": string
                  }
                  Update: {
                    "checkin_id"?: string,"criado_em"?: string,"emoji"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reacoes_checkin_id_fkey"
      columns: ["checkin_id"]
isOneToOne: false
      referencedRelation: "checkins"
      referencedColumns: ["id"]
    }
                  ]
                },"rotinas": {
                  Row: {
                    "criado_em": string,"dias": (number)[],"id": string,"user_id": string,"vale_a_partir_de": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"dias": (number)[],"id"?: string,"user_id": string,"vale_a_partir_de": string
                  }
                  Update: {
                    "criado_em"?: string,"dias"?: (number)[],"id"?: string,"user_id"?: string,"vale_a_partir_de"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "alternar_reacao":
{ Args: { "p_checkin_id": string,"p_emoji": string }; Returns: boolean
                           },
"criar_grupo":
{ Args: { "p_nome": string }; Returns: {
              "codigo_convite": string,
"criado_em": string,
"criado_por": string,
"id": string,
"nome": string
            }
                          SetofOptions: {
        from: "*"
        to: "groups"
        isOneToOne: true
        isSetofReturn: false
      } },
"definir_rotina":
{ Args: { "p_dias": (number)[] }; Returns: {
              "criado_em": string,
"dias": (number)[],
"id": string,
"user_id": string,
"vale_a_partir_de": string
            }
                          SetofOptions: {
        from: "*"
        to: "rotinas"
        isOneToOne: true
        isSetofReturn: false
      } },
"dias_em_ordem":
{ Args: { "p_dias": (number)[] }; Returns: boolean
                           },
"entrar_no_grupo":
{ Args: { "p_codigo": string }; Returns: {
              "codigo_convite": string,
"criado_em": string,
"criado_por": string,
"id": string,
"nome": string
            }
                          SetofOptions: {
        from: "*"
        to: "groups"
        isOneToOne: true
        isSetofReturn: false
      } },
"exigir_perfil":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"fazer_checkin":
{ Args: { "p_comentario": string,"p_foto_path": string,"p_minimo": boolean,"p_modalidade": string }; Returns: {
              "comentario": string | null,
"criado_em": string,
"data_local": string,
"foto_path": string,
"group_id": string,
"id": string,
"minimo": boolean,
"modalidade": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "checkins"
        isOneToOne: true
        isSetofReturn: false
      } },
"gerar_codigo_convite":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"gerar_novo_codigo":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hoje_sp":
{ Args: { "p_agora"?: string }; Returns: string
                           },
"meu_grupo_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"remover_membro":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"sair_do_grupo":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"transferir_admin":
{ Args: { "p_user_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
