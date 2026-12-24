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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          created_at: string
          id: string
          post_id: string | null
          user_id: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id?: string | null
          user_id: string
          video_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string | null
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookmarks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookmarks_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      call_blocks: {
        Row: {
          blocked_id: string
          created_at: string
          creator_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          created_at?: string
          creator_id: string
        }
        Update: {
          blocked_id?: string
          created_at?: string
          creator_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_blocks_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      call_sessions: {
        Row: {
          answered_at: string | null
          billed_minutes: number
          caller_id: string
          coins_charged: number
          connected_at: string | null
          created_at: string
          creator_earned: number
          creator_id: string
          creator_share_pct: number
          end_reason: string | null
          ended_at: string | null
          ended_by: string | null
          grace_seconds: number
          id: string
          kind: string
          last_seen_at: string | null
          rate_per_minute: number
          refunded: boolean
          room_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          billed_minutes?: number
          caller_id: string
          coins_charged?: number
          connected_at?: string | null
          created_at?: string
          creator_earned?: number
          creator_id: string
          creator_share_pct: number
          end_reason?: string | null
          ended_at?: string | null
          ended_by?: string | null
          grace_seconds?: number
          id?: string
          kind: string
          last_seen_at?: string | null
          rate_per_minute: number
          refunded?: boolean
          room_name: string
          status?: string
        }
        Update: {
          answered_at?: string | null
          billed_minutes?: number
          caller_id?: string
          coins_charged?: number
          connected_at?: string | null
          created_at?: string
          creator_earned?: number
          creator_id?: string
          creator_share_pct?: number
          end_reason?: string | null
          ended_at?: string | null
          ended_by?: string | null
          grace_seconds?: number
          id?: string
          kind?: string
          last_seen_at?: string | null
          rate_per_minute?: number
          refunded?: boolean
          room_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_sessions_caller_id_fkey"
            columns: ["caller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_sessions_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transactions: {
        Row: {
          call_id: string
          coins: number
          created_at: string
          creator_earning: number
          creator_id: string
          from_bonus: number
          from_coins: number
          id: string
          kind: string
          minute_no: number
          payer_id: string
        }
        ComputedFields: never
        Insert: {
          call_id: string
          coins: number
          created_at?: string
          creator_earning: number
          creator_id: string
          from_bonus: number
          from_coins: number
          id?: string
          kind?: string
          minute_no: number
          payer_id: string
        }
        Update: {
          call_id?: string
          coins?: number
          created_at?: string
          creator_earning?: number
          creator_id?: string
          from_bonus?: number
          from_coins?: number
          id?: string
          kind?: string
          minute_no?: number
          payer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_transactions_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transactions_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transactions_payer_id_fkey"
            columns: ["payer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      calling_packages: {
        Row: {
          coins: number
          created_at: string
          id: string
          is_active: boolean
          name: string
          price_paise: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          coins: number
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          price_paise: number
          sort_order?: number
        }
        Update: {
          coins?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price_paise?: number
          sort_order?: number
        }
        Relationships: []
      }
      coin_packages: {
        Row: {
          bonus_coins: number
          coins: number
          created_at: string
          id: string
          is_active: boolean
          name: string
          price_paise: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          bonus_coins?: number
          coins: number
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          price_paise: number
          sort_order?: number
        }
        Update: {
          bonus_coins?: number
          coins?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price_paise?: number
          sort_order?: number
        }
        Relationships: []
      }
      comments: {
        Row: {
          body: string
          created_at: string
          id: string
          parent_id: string | null
          post_id: string | null
          status: string
          user_id: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id?: string | null
          status?: string
          user_id: string
          video_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id?: string | null
          status?: string
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_call_settings: {
        Row: {
          audio_enabled: boolean
          availability: string
          min_balance_coins: number
          updated_at: string
          user_id: string
          video_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          audio_enabled?: boolean
          availability?: string
          min_balance_coins?: number
          updated_at?: string
          user_id: string
          video_enabled?: boolean
        }
        Update: {
          audio_enabled?: boolean
          availability?: string
          min_balance_coins?: number
          updated_at?: string
          user_id?: string
          video_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "creator_call_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_memberships: {
        Row: {
          created_at: string
          ends_at: string
          granted_by: string | null
          id: string
          payment_id: string | null
          plan_id: string
          starts_at: string
          status: string
          tier: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          granted_by?: string | null
          id?: string
          payment_id?: string | null
          plan_id: string
          starts_at: string
          status?: string
          tier: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          granted_by?: string | null
          id?: string
          payment_id?: string | null
          plan_id?: string
          starts_at?: string
          status?: string
          tier?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_memberships_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payment_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_memberships_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_withdrawals: {
        Row: {
          admin_note: string
          amount_paise: number
          coins: number
          created_at: string
          creator_id: string
          id: string
          payout_details: string
          payout_method: string
          payout_reference: string | null
          processed_at: string | null
          processed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          amount_paise: number
          coins: number
          created_at?: string
          creator_id: string
          id?: string
          payout_details: string
          payout_method: string
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: string
        }
        Update: {
          admin_note?: string
          amount_paise?: number
          coins?: number
          created_at?: string
          creator_id?: string
          id?: string
          payout_details?: string
          payout_method?: string
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_withdrawals_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      earnings: {
        Row: {
          amount: number
          call_session_id: string | null
          created_at: string
          creator_id: string
          gift_transaction_id: string | null
          id: string
          note: string
          period_date: string | null
          qualified_views: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          status: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          call_session_id?: string | null
          created_at?: string
          creator_id: string
          gift_transaction_id?: string | null
          id?: string
          note?: string
          period_date?: string | null
          qualified_views?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source: string
          status?: string
          video_id?: string | null
        }
        Update: {
          amount?: number
          call_session_id?: string | null
          created_at?: string
          creator_id?: string
          gift_transaction_id?: string | null
          id?: string
          note?: string
          period_date?: string | null
          qualified_views?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "earnings_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "earnings_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "earnings_gift_transaction_id_fkey"
            columns: ["gift_transaction_id"]
            isOneToOne: false
            referencedRelation: "gift_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "earnings_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_transactions: {
        Row: {
          coins: number
          created_at: string
          creator_earning: number
          creator_id: string
          gift_emoji: string
          gift_id: string
          gift_name: string
          id: string
          idempotency_key: string
          sender_id: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          coins: number
          created_at?: string
          creator_earning: number
          creator_id: string
          gift_emoji: string
          gift_id: string
          gift_name: string
          id?: string
          idempotency_key: string
          sender_id: string
          video_id?: string | null
        }
        Update: {
          coins?: number
          created_at?: string
          creator_earning?: number
          creator_id?: string
          gift_emoji?: string
          gift_id?: string
          gift_name?: string
          id?: string
          idempotency_key?: string
          sender_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gift_transactions_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_transactions_gift_id_fkey"
            columns: ["gift_id"]
            isOneToOne: false
            referencedRelation: "gifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_transactions_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_transactions_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      gifts: {
        Row: {
          category: string
          coin_price: number
          created_at: string
          emoji: string
          id: string
          is_active: boolean
          is_animated: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          coin_price: number
          created_at?: string
          emoji: string
          id?: string
          is_active?: boolean
          is_animated?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          category?: string
          coin_price?: number
          created_at?: string
          emoji?: string
          id?: string
          is_active?: boolean
          is_animated?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      hashtags: {
        Row: {
          created_at: string
          id: string
          tag: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tag: string
        }
        Update: {
          created_at?: string
          id?: string
          tag?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          post_id: string | null
          user_id: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id?: string | null
          user_id: string
          video_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string | null
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_plans: {
        Row: {
          benefits: string[]
          bonus_coins: number
          created_at: string
          duration_days: number
          extra_uploads: number
          id: string
          is_active: boolean
          name: string
          price_paise: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          benefits?: string[]
          bonus_coins?: number
          created_at?: string
          duration_days: number
          extra_uploads?: number
          id?: string
          is_active?: boolean
          name: string
          price_paise: number
          tier: string
        }
        Update: {
          benefits?: string[]
          bonus_coins?: number
          created_at?: string
          duration_days?: number
          extra_uploads?: number
          id?: string
          is_active?: boolean
          name?: string
          price_paise?: number
          tier?: string
        }
        Relationships: []
      }
      moderation_actions: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          note: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          note?: string
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          note?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount_paise: number
          bonus_coins: number
          calling_package_id: string | null
          coin_package_id: string | null
          coins: number
          created_at: string
          currency: string
          duration_days: number | null
          failure_reason: string | null
          id: string
          item_name: string
          membership_plan_id: string | null
          paid_at: string | null
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          purpose: string
          receipt_number: number
          refunded_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          bonus_coins?: number
          calling_package_id?: string | null
          coin_package_id?: string | null
          coins?: number
          created_at?: string
          currency?: string
          duration_days?: number | null
          failure_reason?: string | null
          id?: string
          item_name: string
          membership_plan_id?: string | null
          paid_at?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          purpose: string
          receipt_number?: number
          refunded_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_paise?: number
          bonus_coins?: number
          calling_package_id?: string | null
          coin_package_id?: string | null
          coins?: number
          created_at?: string
          currency?: string
          duration_days?: number | null
          failure_reason?: string | null
          id?: string
          item_name?: string
          membership_plan_id?: string | null
          paid_at?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          purpose?: string
          receipt_number?: number
          refunded_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_calling_package_id_fkey"
            columns: ["calling_package_id"]
            isOneToOne: false
            referencedRelation: "calling_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_coin_package_id_fkey"
            columns: ["coin_package_id"]
            isOneToOne: false
            referencedRelation: "coin_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_membership_plan_id_fkey"
            columns: ["membership_plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_hashtags: {
        Row: {
          hashtag_id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          hashtag_id: string
          post_id: string
        }
        Update: {
          hashtag_id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_hashtags_hashtag_id_fkey"
            columns: ["hashtag_id"]
            isOneToOne: false
            referencedRelation: "hashtags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_hashtags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_media: {
        Row: {
          id: string
          position: number
          post_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          position?: number
          post_id: string
          url: string
        }
        Update: {
          id?: string
          position?: number
          post_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_media_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          body: string
          comments_count: number
          created_at: string
          id: string
          is_sample: boolean
          kind: string
          likes_count: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          comments_count?: number
          created_at?: string
          id?: string
          is_sample?: boolean
          kind?: string
          likes_count?: number
          status?: string
          user_id: string
        }
        Update: {
          body?: string
          comments_count?: number
          created_at?: string
          id?: string
          is_sample?: boolean
          kind?: string
          likes_count?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          date_of_birth: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          date_of_birth: string
          updated_at?: string
          user_id: string
        }
        Update: {
          date_of_birth?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_visits: {
        Row: {
          profile_id: string
          visit_date: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          profile_id: string
          visit_date?: string
          visitor_id: string
        }
        Update: {
          profile_id?: string
          visit_date?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_visits_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_visits_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string
          cover_url: string | null
          created_at: string
          creator_category: string | null
          creator_status: string
          display_name: string
          followers_count: number
          following_count: number
          id: string
          interests: string[]
          is_creator: boolean
          is_sample: boolean
          is_verified: boolean
          membership_tier: string | null
          membership_until: string | null
          monetization_status: string
          onboarded: boolean
          status: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string
          cover_url?: string | null
          created_at?: string
          creator_category?: string | null
          creator_status?: string
          display_name?: string
          followers_count?: number
          following_count?: number
          id: string
          interests?: string[]
          is_creator?: boolean
          is_sample?: boolean
          is_verified?: boolean
          membership_tier?: string | null
          membership_until?: string | null
          monetization_status?: string
          onboarded?: boolean
          status?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string
          cover_url?: string | null
          created_at?: string
          creator_category?: string | null
          creator_status?: string
          display_name?: string
          followers_count?: number
          following_count?: number
          id?: string
          interests?: string[]
          is_creator?: boolean
          is_sample?: boolean
          is_verified?: boolean
          membership_tier?: string | null
          membership_until?: string | null
          monetization_status?: string
          onboarded?: boolean
          status?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          reason: string
          reporter_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_hashtags: {
        Row: {
          hashtag_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          hashtag_id: string
          video_id: string
        }
        Update: {
          hashtag_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_hashtags_hashtag_id_fkey"
            columns: ["hashtag_id"]
            isOneToOne: false
            referencedRelation: "hashtags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_hashtags_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_views: {
        Row: {
          completed: boolean
          created_at: string
          id: string
          video_id: string
          view_date: string
          viewer_id: string
          watch_seconds: number
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          created_at?: string
          id?: string
          video_id: string
          view_date?: string
          viewer_id: string
          watch_seconds?: number
        }
        Update: {
          completed?: boolean
          created_at?: string
          id?: string
          video_id?: string
          view_date?: string
          viewer_id?: string
          watch_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "video_views_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          caption: string
          comments_count: number
          created_at: string
          duration_seconds: number | null
          id: string
          is_sample: boolean
          likes_count: number
          music_title: string | null
          status: string
          thumbnail_url: string | null
          user_id: string
          video_url: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          caption?: string
          comments_count?: number
          created_at?: string
          duration_seconds?: number | null
          id?: string
          is_sample?: boolean
          likes_count?: number
          music_title?: string | null
          status?: string
          thumbnail_url?: string | null
          user_id: string
          video_url: string
          views_count?: number
        }
        Update: {
          caption?: string
          comments_count?: number
          created_at?: string
          duration_seconds?: number | null
          id?: string
          is_sample?: boolean
          likes_count?: number
          music_title?: string | null
          status?: string
          thumbnail_url?: string | null
          user_id?: string
          video_url?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "videos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          bucket: string
          category: string
          created_at: string
          description: string
          id: string
          idempotency_key: string
          kind: string
          reference_id: string | null
          reference_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          bucket: string
          category: string
          created_at?: string
          description?: string
          id?: string
          idempotency_key: string
          kind: string
          reference_id?: string | null
          reference_type?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          bucket?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          idempotency_key?: string
          kind?: string
          reference_id?: string | null
          reference_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          bonus_coins: number
          coins: number
          earnings_available: number
          earnings_locked: number
          earnings_pending: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonus_coins?: number
          coins?: number
          earnings_available?: number
          earnings_locked?: number
          earnings_pending?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          bonus_coins?: number
          coins?: number
          earnings_available?: number
          earnings_locked?: number
          earnings_pending?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _begin_refund: {
        Args: { _attempt: string; _payment_id: string }
        Returns: {
          amount_paise: number
          bonus_coins: number
          calling_package_id: string | null
          coin_package_id: string | null
          coins: number
          created_at: string
          currency: string
          duration_days: number | null
          failure_reason: string | null
          id: string
          item_name: string
          membership_plan_id: string | null
          paid_at: string | null
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          purpose: string
          receipt_number: number
          refunded_at: string | null
          status: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "payment_transactions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _calculate_video_earnings: { Args: { _day: string }; Returns: number }
      _call_age_ok: { Args: { _user: string }; Returns: boolean }
      _call_bill: {
        Args: { _at: string; _final: boolean; _id: string }
        Returns: boolean
      }
      _call_expire: { Args: { _user: string }; Returns: undefined }
      _call_finish: {
        Args: {
          _at: string
          _by: string
          _id: string
          _reason: string
          _status: string
        }
        Returns: undefined
      }
      _call_sync: {
        Args: {
          _caller_present: boolean
          _creator_present: boolean
          _id: string
        }
        Returns: Json
      }
      _finish_refund: {
        Args: { _attempt: string; _ok: boolean; _payment_id: string }
        Returns: undefined
      }
      _fulfil_payment: {
        Args: { _payment_id: string; _provider_payment_id: string }
        Returns: boolean
      }
      _grant_membership: {
        Args: {
          _days: number
          _granted_by: string
          _payment_id: string
          _plan_id: string
          _user: string
        }
        Returns: string
      }
      _ledger: {
        Args: {
          _amount: number
          _bucket: string
          _category: string
          _description: string
          _key: string
          _kind: string
          _ref_id: string
          _ref_type: string
          _user: string
        }
        Returns: boolean
      }
      _mark_payment_failed: {
        Args: { _payment_id: string; _reason: string }
        Returns: undefined
      }
      _refresh_membership: { Args: { _user: string }; Returns: undefined }
      admin_adjust_coins: {
        Args: { _amount: number; _note: string; _user_id: string }
        Returns: undefined
      }
      admin_calculate_video_earnings: {
        Args: { _days?: number }
        Returns: number
      }
      admin_call_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_end_call: {
        Args: { _id: string; _note?: string }
        Returns: undefined
      }
      admin_finance_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_grant_membership: {
        Args: { _note?: string; _plan_id: string; _user_id: string }
        Returns: undefined
      }
      admin_pending_earnings: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          creator_id: string
          display_name: string
          gift: number
          items: number
          oldest: string
          pending: number
          username: string
          video: number
        }[]
      }
      admin_process_withdrawal: {
        Args: {
          _action: string
          _id: string
          _note?: string
          _reference?: string
        }
        Returns: undefined
      }
      admin_resolve_report: {
        Args: { _report_id: string; _status: string }
        Returns: undefined
      }
      admin_review_creator: {
        Args: { _approve: boolean; _user_id: string }
        Returns: undefined
      }
      admin_review_earnings: {
        Args: { _approve: boolean; _creator_id: string; _note?: string }
        Returns: number
      }
      admin_review_monetization: {
        Args: { _approve: boolean; _user_id: string }
        Returns: undefined
      }
      admin_set_content_status: {
        Args: {
          _note?: string
          _removed: boolean
          _target_id: string
          _target_type: string
        }
        Returns: undefined
      }
      admin_set_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      admin_set_setting: {
        Args: { _key: string; _value: Json }
        Returns: undefined
      }
      admin_set_user_status: {
        Args: { _note?: string; _status: string; _user_id: string }
        Returns: undefined
      }
      admin_set_verified: {
        Args: { _user_id: string; _verified: boolean }
        Returns: undefined
      }
      apply_for_monetization: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      complete_onboarding: {
        Args: {
          _avatar_url?: string
          _bio: string
          _date_of_birth: string
          _display_name: string
          _interests: string[]
          _username: string
        }
        Returns: undefined
      }
      creator_call_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      creator_studio_stats: { Args: { _days?: number }; Returns: Json }
      creator_video_report: {
        Args: Record<PropertyKey, never>
        Returns: {
          caption: string
          comments_count: number
          created_at: string
          earned: number
          gifts: number
          likes_count: number
          pending: number
          thumbnail_url: string
          video_id: string
          views_count: number
        }[]
      }
      end_call: { Args: { _id: string }; Returns: string }
      feed_for_you: {
        Args: { _limit?: number; _offset?: number }
        Returns: {
          caption: string
          comments_count: number
          created_at: string
          duration_seconds: number | null
          id: string
          is_sample: boolean
          likes_count: number
          music_title: string | null
          status: string
          thumbnail_url: string | null
          user_id: string
          video_url: string
          views_count: number
        }[]
        SetofOptions: {
          from: "*"
          to: "videos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      profile_total_views: { Args: { _user_id: string }; Returns: number }
      record_profile_visit: {
        Args: { _profile_id: string }
        Returns: undefined
      }
      record_video_view: {
        Args: { _completed: boolean; _video_id: string; _watch_seconds: number }
        Returns: undefined
      }
      request_creator: { Args: { _category: string }; Returns: undefined }
      request_withdrawal: {
        Args: { _coins: number; _details: string; _method: string }
        Returns: string
      }
      respond_call: { Args: { _accept: boolean; _id: string }; Returns: string }
      sample_content_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      send_gift: {
        Args: {
          _creator_id: string
          _gift_id: string
          _key: string
          _video_id: string
        }
        Returns: Json
      }
      set_call_settings: {
        Args: {
          _audio: boolean
          _availability: string
          _min_balance: number
          _video: boolean
        }
        Returns: undefined
      }
      setting_number: {
        Args: { _default: number; _key: string }
        Returns: number
      }
      start_call: {
        Args: { _creator_id: string; _kind: string }
        Returns: string
      }
      trending_hashtags: {
        Args: { _limit?: number }
        Returns: {
          tag: string
          uses: number
        }[]
      }
    }
    Enums: {
      app_role: "user" | "creator" | "moderator" | "admin" | "super_admin"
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
      app_role: ["user", "creator", "moderator", "admin", "super_admin"],
    },
  },
} as const
