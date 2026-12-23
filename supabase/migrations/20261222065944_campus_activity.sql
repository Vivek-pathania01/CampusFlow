-- Apply once to a dedicated Supabase project. Only these two functions
-- expose the private tables to the Data API.
begin;
create schema campus_private;
revoke all on schema campus_private from public, anon, authenticated;

create table campus_private.events (
 id text primary key,
 event_date date not null,
 capacity integer not null check (capacity > 0),
 initial_guests integer not null check (initial_guests between 0 and capacity)
);
insert into campus_private.events values
 ('hack',current_date+2,150,128),('ball',current_date+4,48,42),
 ('music',current_date+5,300,216),('art',current_date+7,30,29),
 ('design',current_date+9,32,32),('hike',current_date+11,40,24),
 ('fest',current_date+16,1200,842);

create table campus_private.activity (
 event_id text references campus_private.events on delete cascade,
 student_id uuid references auth.users on delete cascade,
 kind text check (kind in ('saved','registered')),
 primary key(event_id,student_id,kind)
);
create index activity_student on campus_private.activity(student_id);
alter table campus_private.events enable row level security;
alter table campus_private.activity enable row level security;
revoke all on all tables in schema campus_private from public, anon, authenticated;

-- The owner can read the tables. Callers see totals and only their own flags.
create function public.campus_events()
returns table(id text, event_date date, capacity integer, guests integer, saved boolean, registered boolean)
language sql stable security definer set search_path = '' as $$
 select e.id,e.event_date,e.capacity,
  e.initial_guests + (count(*) filter(where a.kind='registered'))::integer,
  coalesce(bool_or(a.student_id=auth.uid() and a.kind='saved'),false),
  coalesce(bool_or(a.student_id=auth.uid() and a.kind='registered'),false)
 from campus_private.events e left join campus_private.activity a on a.event_id=e.id
 group by e.id order by e.event_date,e.id;
$$;

-- Every reservation for an event takes the same row lock before counting.
create function public.campus_change(p_event text,p_kind text,p_active boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
 student uuid := auth.uid();
 remaining integer;
begin
 if student is null then raise exception 'Sign in required'; end if;
 if p_kind is null or p_kind not in ('registered','saved') or p_active is null
 then raise exception 'Invalid request'; end if;
 select capacity-initial_guests into strict remaining
 from campus_private.events where id=p_event for update;
 if not p_active then
   delete from campus_private.activity where event_id=p_event and student_id=student and kind=p_kind;
   return true;
 end if;
 if exists(select from campus_private.activity where event_id=p_event and student_id=student and kind=p_kind)
 then return true; end if;
 if p_kind='registered' and (select count(*) from campus_private.activity where event_id=p_event and kind='registered') >= remaining
 then return false; end if;
 insert into campus_private.activity values(p_event,student,p_kind);
 return true;
end;
$$;

revoke all on function public.campus_events(),public.campus_change(text,text,boolean) from public,anon,authenticated;
grant execute on function public.campus_events() to anon,authenticated;
grant execute on function public.campus_change(text,text,boolean) to authenticated;
commit;
