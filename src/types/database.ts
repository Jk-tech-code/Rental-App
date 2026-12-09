
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"at": string,"before": Json | null,"entity": string,"entity_id": string | null,"id": string,"landlord_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"entity": string,"entity_id"?: string | null,"id"?: string,"landlord_id": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"entity"?: string,"entity_id"?: string | null,"id"?: string,"landlord_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"buildings": {
                  Row: {
                    "created_at": string,"id": string,"landlord_id": string,"location": string | null,"name": string,"updated_at": string,"water_mode": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"landlord_id": string,"location"?: string | null,"name": string,"updated_at"?: string,"water_mode"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"landlord_id"?: string,"location"?: string | null,"name"?: string,"updated_at"?: string,"water_mode"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "buildings_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"caretaker_buildings": {
                  Row: {
                    "building_id": string,"created_at": string,"id": string,"landlord_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "building_id": string,"created_at"?: string,"id"?: string,"landlord_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "building_id"?: string,"created_at"?: string,"id"?: string,"landlord_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "caretaker_buildings_building_id_fkey"
      columns: ["building_id"]
isOneToOne: false
      referencedRelation: "buildings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "caretaker_buildings_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"charges": {
                  Row: {
                    "amount": number,"created_at": string,"description": string | null,"due_date": string | null,"id": string,"landlord_id": string,"period": string,"tenancy_id": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"description"?: string | null,"due_date"?: string | null,"id"?: string,"landlord_id": string,"period": string,"tenancy_id": string,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"description"?: string | null,"due_date"?: string | null,"id"?: string,"landlord_id"?: string,"period"?: string,"tenancy_id"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "charges_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"checklists": {
                  Row: {
                    "completed_at": string | null,"completed_by": string | null,"created_at": string,"id": string,"items": NonNullable<Json>,"landlord_id": string,"notes": string | null,"tenancy_id": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"completed_by"?: string | null,"created_at"?: string,"id"?: string,"items"?: NonNullable<Json>,"landlord_id": string,"notes"?: string | null,"tenancy_id": string,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"completed_by"?: string | null,"created_at"?: string,"id"?: string,"items"?: NonNullable<Json>,"landlord_id"?: string,"notes"?: string | null,"tenancy_id"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checklists_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "checklists_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "checklists_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "created_at": string,"id": string,"landlord_id": string,"storage_path": string,"tenancy_id": string,"type": string,"updated_at": string,"uploaded_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"landlord_id": string,"storage_path": string,"tenancy_id": string,"type": string,"updated_at"?: string,"uploaded_by": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"landlord_id"?: string,"storage_path"?: string,"tenancy_id"?: string,"type"?: string,"updated_at"?: string,"uploaded_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"building_id": string | null,"category": string,"created_at": string,"description": string,"id": string,"incurred_on": string,"landlord_id": string,"receipt_path": string | null,"recorded_by": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"building_id"?: string | null,"category": string,"created_at"?: string,"description": string,"id"?: string,"incurred_on": string,"landlord_id": string,"receipt_path"?: string | null,"recorded_by": string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"building_id"?: string | null,"category"?: string,"created_at"?: string,"description"?: string,"id"?: string,"incurred_on"?: string,"landlord_id"?: string,"receipt_path"?: string | null,"recorded_by"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_building_id_fkey"
      columns: ["building_id"]
isOneToOne: false
      referencedRelation: "buildings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"landlord_members": {
                  Row: {
                    "created_at": string,"id": string,"landlord_id": string,"role": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"landlord_id": string,"role": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"landlord_id"?: string,"role"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "landlord_members_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"landlords": {
                  Row: {
                    "created_at": string,"email": string | null,"id": string,"name": string,"phone": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"name": string,"phone"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string,"phone"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"maintenance_requests": {
                  Row: {
                    "actual_cost": number | null,"assigned_to": string | null,"completed_at": string | null,"created_at": string,"description": string | null,"estimated_cost": number | null,"id": string,"landlord_id": string,"notes": string | null,"priority": string,"reported_by": string | null,"status": string,"tenancy_id": string | null,"title": string,"unit_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actual_cost"?: number | null,"assigned_to"?: string | null,"completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"estimated_cost"?: number | null,"id"?: string,"landlord_id": string,"notes"?: string | null,"priority"?: string,"reported_by"?: string | null,"status"?: string,"tenancy_id"?: string | null,"title": string,"unit_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "actual_cost"?: number | null,"assigned_to"?: string | null,"completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"estimated_cost"?: number | null,"id"?: string,"landlord_id"?: string,"notes"?: string | null,"priority"?: string,"reported_by"?: string | null,"status"?: string,"tenancy_id"?: string | null,"title"?: string,"unit_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "maintenance_requests_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "maintenance_requests_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "maintenance_requests_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    },{
      foreignKeyName: "maintenance_requests_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"mfa_settings": {
                  Row: {
                    "backup_codes": (string)[],"created_at": string,"id": string,"last_used_at": string | null,"mfa_enabled": boolean,"totp_secret": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "backup_codes"?: (string)[],"created_at"?: string,"id"?: string,"last_used_at"?: string | null,"mfa_enabled"?: boolean,"totp_secret"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "backup_codes"?: (string)[],"created_at"?: string,"id"?: string,"last_used_at"?: string | null,"mfa_enabled"?: boolean,"totp_secret"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_providers": {
                  Row: {
                    "config": NonNullable<Json>,"created_at": string,"id": string,"is_active": boolean,"landlord_id": string,"provider": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "config"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"is_active"?: boolean,"landlord_id": string,"provider": string,"updated_at"?: string
                  }
                  Update: {
                    "config"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"is_active"?: boolean,"landlord_id"?: string,"provider"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_providers_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_configs": {
                  Row: {
                    "callback_url": string | null,"consumer_key": string | null,"consumer_secret": string | null,"created_at": string,"id": string,"is_active": boolean,"landlord_id": string,"passkey": string | null,"provider": string,"shortcode": string | null,"shortcode_type": string | null,"updated_at": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "callback_url"?: string | null,"consumer_key"?: string | null,"consumer_secret"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"landlord_id": string,"passkey"?: string | null,"provider"?: string,"shortcode"?: string | null,"shortcode_type"?: string | null,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Update: {
                    "callback_url"?: string | null,"consumer_key"?: string | null,"consumer_secret"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"landlord_id"?: string,"passkey"?: string | null,"provider"?: string,"shortcode"?: string | null,"shortcode_type"?: string | null,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_configs_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: true
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"created_at": string,"id": string,"landlord_id": string,"method": string,"paid_on": string,"recorded_by": string,"reference": string | null,"tenancy_id": string,"updated_at": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: string,"landlord_id": string,"method": string,"paid_on": string,"recorded_by": string,"reference"?: string | null,"tenancy_id": string,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: string,"landlord_id"?: string,"method"?: string,"paid_on"?: string,"recorded_by"?: string,"reference"?: string | null,"tenancy_id"?: string,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"id": string,"is_super_admin": boolean,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string,"is_super_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string,"is_super_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rent_increases": {
                  Row: {
                    "created_at": string,"created_by": string,"effective_date": string,"id": string,"landlord_id": string,"new_amount": number,"notice_date": string,"old_amount": number,"reason": string | null,"tenancy_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"effective_date": string,"id"?: string,"landlord_id": string,"new_amount": number,"notice_date": string,"old_amount": number,"reason"?: string | null,"tenancy_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"effective_date"?: string,"id"?: string,"landlord_id"?: string,"new_amount"?: number,"notice_date"?: string,"old_amount"?: number,"reason"?: string | null,"tenancy_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rent_increases_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rent_increases_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rent_increases_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"sms_log": {
                  Row: {
                    "id": string,"landlord_id": string,"message": string,"provider_id": string | null,"recipient": string,"reminder_kind": string | null,"sent_at": string,"status": string,"tenancy_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"landlord_id": string,"message": string,"provider_id"?: string | null,"recipient": string,"reminder_kind"?: string | null,"sent_at"?: string,"status": string,"tenancy_id"?: string | null
                  }
                  Update: {
                    "id"?: string,"landlord_id"?: string,"message"?: string,"provider_id"?: string | null,"recipient"?: string,"reminder_kind"?: string | null,"sent_at"?: string,"status"?: string,"tenancy_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sms_log_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sms_log_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sms_log_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"sms_settings": {
                  Row: {
                    "created_at": string,"credit_balance": number,"days_after": number,"days_before": number,"enabled": boolean,"landlord_id": string,"template_after": string,"template_before": string,"template_due": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"credit_balance"?: number,"days_after"?: number,"days_before"?: number,"enabled"?: boolean,"landlord_id": string,"template_after"?: string,"template_before"?: string,"template_due"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"credit_balance"?: number,"days_after"?: number,"days_before"?: number,"enabled"?: boolean,"landlord_id"?: string,"template_after"?: string,"template_before"?: string,"template_due"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sms_settings_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: true
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"statement_import_rows": {
                  Row: {
                    "amount": number | null,"created_at": string,"id": string,"import_id": string,"landlord_id": string,"matched_tenancy_id": string | null,"paid_on": string | null,"raw": NonNullable<Json>,"reference": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"id"?: string,"import_id": string,"landlord_id": string,"matched_tenancy_id"?: string | null,"paid_on"?: string | null,"raw"?: NonNullable<Json>,"reference"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"id"?: string,"import_id"?: string,"landlord_id"?: string,"matched_tenancy_id"?: string | null,"paid_on"?: string | null,"raw"?: NonNullable<Json>,"reference"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "statement_import_rows_import_id_fkey"
      columns: ["import_id"]
isOneToOne: false
      referencedRelation: "statement_imports"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statement_import_rows_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statement_import_rows_matched_tenancy_id_fkey"
      columns: ["matched_tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "statement_import_rows_matched_tenancy_id_fkey"
      columns: ["matched_tenancy_id"]
isOneToOne: false
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"statement_imports": {
                  Row: {
                    "created_at": string,"file_path": string,"id": string,"landlord_id": string,"status": string,"updated_at": string,"uploaded_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"file_path": string,"id"?: string,"landlord_id": string,"status"?: string,"updated_at"?: string,"uploaded_by": string
                  }
                  Update: {
                    "created_at"?: string,"file_path"?: string,"id"?: string,"landlord_id"?: string,"status"?: string,"updated_at"?: string,"uploaded_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "statement_imports_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "created_at": string,"current_period_end": string | null,"current_period_start": string | null,"id": string,"landlord_id": string,"paystack_reference": string | null,"plan_code": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"landlord_id": string,"paystack_reference"?: string | null,"plan_code": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"landlord_id"?: string,"paystack_reference"?: string | null,"plan_code"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"tenancies": {
                  Row: {
                    "created_at": string,"deposit_amount": number,"due_day": number,"end_date": string | null,"id": string,"landlord_id": string,"late_fee_rule": Json | null,"rent_amount": number,"start_date": string,"status": string,"tenant_id": string,"unit_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deposit_amount"?: number,"due_day"?: number,"end_date"?: string | null,"id"?: string,"landlord_id": string,"late_fee_rule"?: Json | null,"rent_amount": number,"start_date": string,"status"?: string,"tenant_id": string,"unit_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deposit_amount"?: number,"due_day"?: number,"end_date"?: string | null,"id"?: string,"landlord_id"?: string,"late_fee_rule"?: Json | null,"rent_amount"?: number,"start_date"?: string,"status"?: string,"tenant_id"?: string,"unit_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenancies_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tenancies_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tenancies_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"tenant_sms_prefs": {
                  Row: {
                    "created_at": string,"id": string,"landlord_id": string,"opted_out_at": string | null,"sms_enabled": boolean,"tenancy_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"landlord_id": string,"opted_out_at"?: string | null,"sms_enabled"?: boolean,"tenancy_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"landlord_id"?: string,"opted_out_at"?: string | null,"sms_enabled"?: boolean,"tenancy_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenant_sms_prefs_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tenant_sms_prefs_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: true
      referencedRelation: "tenancies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tenant_sms_prefs_tenancy_id_fkey"
      columns: ["tenancy_id"]
isOneToOne: true
      referencedRelation: "tenancy_balances"
      referencedColumns: ["tenancy_id"]
    }
                  ]
                },"tenants": {
                  Row: {
                    "alt_phone": string | null,"created_at": string,"full_name": string,"id": string,"landlord_id": string,"notes": string | null,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_phone"?: string | null,"created_at"?: string,"full_name": string,"id"?: string,"landlord_id": string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "alt_phone"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"landlord_id"?: string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenants_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"units": {
                  Row: {
                    "building_id": string,"created_at": string,"default_rent": number,"id": string,"label": string,"landlord_id": string,"status": string,"unit_type": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "building_id": string,"created_at"?: string,"default_rent"?: number,"id"?: string,"label": string,"landlord_id": string,"status"?: string,"unit_type"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "building_id"?: string,"created_at"?: string,"default_rent"?: number,"id"?: string,"label"?: string,"landlord_id"?: string,"status"?: string,"unit_type"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "units_building_id_fkey"
      columns: ["building_id"]
isOneToOne: false
      referencedRelation: "buildings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "units_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                },"water_bills": {
                  Row: {
                    "building_id": string,"created_at": string,"id": string,"landlord_id": string,"period": string,"split_method": string,"total_amount": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "building_id": string,"created_at"?: string,"id"?: string,"landlord_id": string,"period": string,"split_method": string,"total_amount": number,"updated_at"?: string
                  }
                  Update: {
                    "building_id"?: string,"created_at"?: string,"id"?: string,"landlord_id"?: string,"period"?: string,"split_method"?: string,"total_amount"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "water_bills_building_id_fkey"
      columns: ["building_id"]
isOneToOne: false
      referencedRelation: "buildings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "water_bills_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "building_month_summary": {
                  Row: {
                    "arrears": number | null,"building_id": string | null,"collected": number | null,"expected": number | null,"landlord_id": string | null,"period": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"rent_month_summary": {
                  Row: {
                    "arrears": number | null,"building_id": string | null,"collected": number | null,"expected": number | null,"landlord_id": string | null,"period": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"tenancy_balances": {
                  Row: {
                    "balance": number | null,"landlord_id": string,"tenancy_id": string,"total_charges": number | null,"total_paid": number | null
                  }
                  ComputedFields: never
                  Insert: {
                           "balance"?: never,"landlord_id"?: string | null,"tenancy_id"?: string | null,"total_charges"?: never,"total_paid"?: never
                         }
                        Update: {
                           "balance"?: never,"landlord_id"?: string | null,"tenancy_id"?: string | null,"total_charges"?: never,"total_paid"?: never
                         }
                        Relationships: [
                    {
      foreignKeyName: "tenancies_landlord_id_fkey"
      columns: ["landlord_id"]
isOneToOne: false
      referencedRelation: "landlords"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "apply_late_fees":
{ Args: { "p_as_of": string,"p_landlord_id"?: string }; Returns: number
                           },
"bulk_import_tenancies":
{ Args: { "p_landlord_id": string,"p_rows": Json }; Returns: Json
                           },
"generate_monthly_charges":
{ Args: { "p_landlord_id"?: string,"p_period": string }; Returns: number
                           },
"refund_sms_credits":
{ Args: { "p_count": number,"p_landlord_id": string }; Returns: undefined
                           },
"spend_sms_credits":
{ Args: { "p_count": number,"p_landlord_id": string }; Returns: boolean
                           },
"void_payment":
{ Args: { "p_payment_id": string,"p_reason": string }; Returns: {
              "amount": number,
"created_at": string,
"id": string,
"landlord_id": string,
"method": string,
"paid_on": string,
"recorded_by": string,
"reference": string | null,
"tenancy_id": string,
"updated_at": string,
"void_reason": string | null,
"voided_at": string | null,
"voided_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "payments"
        isOneToOne: true
        isSetofReturn: false
      } }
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
  "public": {
          Enums: {
            
          }
        }
} as const
