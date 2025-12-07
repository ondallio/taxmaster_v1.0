export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string
          password: string
          role: 'admin' | 'staff'
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          password: string
          role?: 'admin' | 'staff'
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          password?: string
          role?: 'admin' | 'staff'
          created_at?: string
        }
      }
      companies: {
        Row: {
          id: string
          name: string
          business_number: string
          ceo_name: string
          industry: string
          size: 'small' | 'medium' | 'large'
          location: 'capital' | 'non_capital'
          is_excluded: boolean
          is_foreign_ceo: boolean
          owner_id: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          business_number: string
          ceo_name: string
          industry: string
          size: 'small' | 'medium' | 'large'
          location: 'capital' | 'non_capital'
          is_excluded?: boolean
          is_foreign_ceo?: boolean
          owner_id: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          business_number?: string
          ceo_name?: string
          industry?: string
          size?: 'small' | 'medium' | 'large'
          location?: 'capital' | 'non_capital'
          is_excluded?: boolean
          is_foreign_ceo?: boolean
          owner_id?: string
          created_at?: string
        }
      }
      monthly_data: {
        Row: {
          id: string
          company_id: string
          year: number
          month: number
          total: number
          youth: number
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          year: number
          month: number
          total: number
          youth: number
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          year?: number
          month?: number
          total?: number
          youth?: number
          created_at?: string
        }
      }
    }
  }
}
