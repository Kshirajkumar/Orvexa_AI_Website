-- Validation survey for Orvexa AI website
-- Run this in the same Supabase project as website_waitlist
-- Links to website_waitlist via email for cohort analysis

begin;

create table if not exists public.validation_survey (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  research_consent boolean not null default false check (research_consent is true),
  -- P0: Core firmographics & pricing drivers
  firm_size text not null check (firm_size in ('solo', '2-5', '6-15', '15_plus')),
  monthly_clients int not null check (monthly_clients >= 0),
  monthly_pages int not null check (monthly_pages >= 0),
  current_tools text[] not null default '{}',
  current_tools_other text,
  current_monthly_spend int not null check (current_monthly_spend >= 0),
  pain_points jsonb not null default '[]'::jsonb, -- array of {id, severity, hours}
  decision_authority text not null check (decision_authority in ('sole', 'influence', 'none')),
  pilot_interest text not null check (pilot_interest in ('yes_paid', 'yes_free', 'maybe', 'no')),
  -- P1: Segmentation & roadmap
  peak_multiplier numeric(3,1) check (peak_multiplier >= 1.0),
  doc_type_mix jsonb, -- {gst_invoice: %, bank_stmt: %, form16: %, ais_26as: %, notices: %}
  whatsapp_usage boolean,
  whatsapp_messages_month int check (whatsapp_messages_month >= 0),
  team_roles jsonb, -- {partner: n, senior: n, junior: n, articles: n}
  filing_method text check (filing_method in ('manual_portal', 'eri', 'gsp', 'ca_assisted', 'other', 'not_applicable')),
  max_monthly_budget int check (max_monthly_budget >= 0),
  preferred_billing text check (preferred_billing in ('annual', 'monthly')),
  -- P2: Enrichment
  module_interest text[],
  data_residency text check (data_residency in ('local_vault', 'cloud', 'hybrid', 'no_preference')),
  migration_pain int check (migration_pain between 1 and 5),
  referral_source text,
  interview_email text,
  nps_score int check (nps_score between 0 and 10),
  -- Persona-specific (optional)
  years_in_practice int check (years_in_practice >= 0),
  service_mix text[],
  current_practice_tool text,
  biggest_time_sink text,
  num_partners int check (num_partners >= 0),
  staff_breakdown jsonb, -- {senior: n, junior: n, articles: n}
  multi_location boolean,
  review_process text,
  onboarding_flow text,
  user_role text check (user_role in ('senior_accountant', 'junior_accountant', 'article_clerk', 'admin')),
  daily_tasks text[],
  hours_manual_entry_week int check (hours_manual_entry_week >= 0),
  daily_tools text,
  recommend_to_partner int check (recommend_to_partner between 1 and 5),
  -- Metadata
  source text not null default 'website',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.validation_survey add column if not exists research_consent boolean;
alter table public.validation_survey drop constraint if exists validation_survey_research_consent_check;
alter table public.validation_survey
  add constraint validation_survey_research_consent_check
  check (research_consent is true) not valid;

alter table public.validation_survey enable row level security;

drop policy if exists "Public can insert validation survey" on public.validation_survey;
create policy "Public can insert validation survey"
  on public.validation_survey
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Public cannot read validation survey" on public.validation_survey;
create policy "Public cannot read validation survey"
  on public.validation_survey
  for select
  to anon, authenticated
  using (false);

revoke all on table public.validation_survey from public, anon, authenticated;
grant insert on table public.validation_survey to anon, authenticated;

create unique index if not exists validation_survey_email_lower_uidx
  on public.validation_survey (lower(email));

create index if not exists validation_survey_created_at_idx
  on public.validation_survey (created_at desc);

create index if not exists validation_survey_firm_size_idx
  on public.validation_survey (firm_size);

create index if not exists validation_survey_pilot_interest_idx
  on public.validation_survey (pilot_interest);

comment on table public.validation_survey is
  'Consented product validation survey responses linked to waitlist by email. Public insert only, no public read.';

create or replace function public.update_validation_survey_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists validation_survey_updated_at on public.validation_survey;
create trigger validation_survey_updated_at
  before update on public.validation_survey
  for each row execute function public.update_validation_survey_updated_at();

commit;