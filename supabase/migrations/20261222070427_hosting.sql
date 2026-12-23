begin;

alter table campus_private.events
 add column host uuid references auth.users on delete cascade,
 add column details jsonb,
 add column cancelled boolean not null default false;
create index events_host on campus_private.events(host);

alter table campus_private.activity drop constraint activity_kind_check,
 add constraint activity_kind_check check(kind in ('saved','registered','waiting')),
 add column ticket uuid unique default gen_random_uuid(),
 add column joined timestamptz default clock_timestamp(),
 add column checked_at timestamptz;

create table campus_private.teammates(
 event_id text references campus_private.events on delete cascade,
 student uuid references auth.users on delete cascade,
 display_name text not null check(length(btrim(display_name)) between 1 and 60),
 skills text not null check(length(btrim(skills)) between 1 and 120),
 contact text not null check(length(btrim(contact)) between 1 and 80),
 primary key(event_id,student)
);
create index teammates_user on campus_private.teammates(student);
alter table campus_private.teammates enable row level security;
revoke all on campus_private.teammates from public,anon,authenticated;

-- Keep privileged routines out of the exposed schema. Only invoker wrappers
-- below are visible via PostgREST. No client role has table access.
alter function public.campus_events() set schema campus_private;
drop function public.campus_change(text,text,boolean);
create function campus_private.feed() returns setof jsonb
language sql stable security definer set search_path='' as $$
 select to_jsonb(f)||jsonb_build_object(
 'details',e.details,'cancelled',e.cancelled,'hosting',coalesce(e.host=auth.uid(),false),
 'closed',e.event_date < (now() at time zone 'Asia/Kolkata')::date,
 'ticket',a.ticket,'attended',a.checked_at is not null,
 'checked',case when e.host=auth.uid() then (select count(*) from campus_private.activity where event_id=e.id and checked_at is not null) end,
 'waiting',exists(select from campus_private.activity where event_id=e.id and student_id=auth.uid() and kind='waiting'),
 'queue',(select count(*) from campus_private.activity where event_id=e.id and kind='waiting')
 )
 from campus_private.campus_events() f join campus_private.events e on f.id=e.id
 left join campus_private.activity a on a.event_id=e.id and a.student_id=auth.uid() and a.kind='registered'
 order by e.event_date,e.id;
$$;

create function campus_private.change(p_event text,p_kind text,p_active boolean) returns text
language plpgsql security definer set search_path='' as $$
declare
 student uuid := auth.uid();
 ev campus_private.events;
 next_student uuid;
begin
 if student is null or p_kind is null or p_kind not in ('registered','saved','waiting') or p_active is null
 then raise exception 'Invalid request'; end if;
 select * into strict ev from campus_private.events where id=p_event for update;
 if p_kind='saved' then
  if p_active then
   insert into campus_private.activity(event_id,student_id,kind) values(p_event,student,'saved') on conflict do nothing;
  else
   delete from campus_private.activity where event_id=p_event and student_id=student and kind='saved';
  end if;
  return 'ok';
 end if;
 if ev.cancelled or ev.event_date < (now() at time zone 'Asia/Kolkata')::date then return 'closed'; end if;
 if not p_active then
  delete from campus_private.activity where event_id=p_event and student_id=student and kind=p_kind and checked_at is null;
  if found and p_kind='registered' then
   select student_id into next_student from campus_private.activity where event_id=p_event and kind='waiting' order by joined,student_id limit 1;
   update campus_private.activity set kind='registered' where event_id=p_event and student_id=next_student and kind='waiting';
   delete from campus_private.teammates where event_id=p_event and teammates.student=auth.uid();
  end if;
  return 'ok';
 end if;
 if exists(select from campus_private.activity where event_id=p_event and student_id=student and kind='registered') then return 'ok'; end if;
 if (select count(*) from campus_private.activity where event_id=p_event and kind='registered') + ev.initial_guests >= ev.capacity then
  if p_kind='registered' then return 'full'; end if;
  insert into campus_private.activity(event_id,student_id,kind) values(p_event,student,'waiting') on conflict do nothing;
  return 'waiting';
 end if;
 delete from campus_private.activity where event_id=p_event and student_id=student and kind='waiting';
 insert into campus_private.activity(event_id,student_id,kind) values(p_event,student,'registered');
 return 'ok';
end;
$$;

-- A signed-in student becomes the organizer of their own event.
create function campus_private.host_event(p_id text,p_date date,p_capacity integer,p_details jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare
 ev campus_private.events;
 event_key text := gen_random_uuid()::text;
 field text;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if p_id is not null then
  select * into strict ev from campus_private.events where host=auth.uid() and id=p_id and not cancelled for update;
  if p_details is null then
   update campus_private.events set cancelled=true where id=p_id;
   delete from campus_private.teammates where event_id=p_id;
   return p_id;
  end if;
 end if;
 if p_details is null or jsonb_typeof(p_details)<>'object' or length(p_details::text)>3200
 or p_date is null or p_date < (now() at time zone 'Asia/Kolkata')::date
 or p_capacity is null or p_capacity not between 1 and 10000 then raise exception 'Invalid event'; end if;
 foreach field in array array['title','club','location','description','time','category'] loop
  if jsonb_typeof(p_details->field) is distinct from 'string' or length(btrim(p_details->>field)) not between 1 and (case when field='description' then 1400 else 90 end)
  then raise exception 'Invalid field'; end if;
 end loop;
 if p_details->>'category' not in ('Technology','Sports','Music','Arts & Culture','Workshops','Outdoors')
 or p_details->>'time' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Invalid category or time'; end if;
 if p_id is null then
  insert into campus_private.events(id,event_date,capacity,initial_guests,host,details)
  values(event_key,p_date,p_capacity,0,auth.uid(),p_details);
  return event_key;
 end if;
 if p_capacity<>ev.capacity then raise exception 'Capacity is fixed after publishing'; end if;
 update campus_private.events set details=p_details,event_date=p_date where id=p_id;
 return p_id;
end;
$$;

create function campus_private.check_in(p_event text,p_ticket uuid) returns text
language plpgsql security definer set search_path='' as $$
begin
 perform from campus_private.events where id=p_event and host=auth.uid() and not cancelled for update;
 if not found then raise exception 'Organizer required'; end if;
 update campus_private.activity set checked_at=now() where event_id=p_event and kind='registered' and ticket=p_ticket and checked_at is null;
 if found then return 'Checked in'; end if;
 if exists(select from campus_private.activity where event_id=p_event and kind='registered' and ticket=p_ticket)
 then return 'Already checked in'; end if;
 return 'Ticket not valid for this event';
end;
$$;

create function campus_private.team_board(p_event text,p_action text,p_name text,p_skills text,p_contact text) returns setof jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform from campus_private.events e join campus_private.activity a on a.event_id=e.id
 where e.id=p_event and not e.cancelled and a.kind='registered' and a.student_id=auth.uid() for update of e;
 if not found then raise exception 'Registration required'; end if;
 if p_action='post' then
  insert into campus_private.teammates values(p_event,auth.uid(),p_name,p_skills,p_contact)
  on conflict(event_id,student) do update set display_name=p_name,skills=p_skills,contact=p_contact;
 elsif p_action='remove' then
  delete from campus_private.teammates where event_id=p_event and student=auth.uid();
 end if;
 return query select jsonb_build_object('name',display_name,'skills',skills,'contact',contact,'mine',student=auth.uid())
 from campus_private.teammates where event_id=p_event order by display_name;
end;
$$;

grant usage on schema campus_private to authenticated,anon;
revoke execute on all functions in schema campus_private from public,anon,authenticated;
grant execute on function campus_private.feed() to anon,authenticated;
grant execute on function campus_private.change(text,text,boolean),campus_private.host_event(text,date,integer,jsonb),
 campus_private.check_in(text,uuid),campus_private.team_board(text,text,text,text,text) to authenticated;

create function public.campus_events() returns setof jsonb language sql stable security invoker set search_path=''
 as $$ select * from campus_private.feed(); $$;
create function public.campus_change(p_event text,p_kind text,p_active boolean) returns text language sql security invoker set search_path=''
 as $$ select campus_private.change(p_event,p_kind,p_active); $$;
create function public.campus_host(p_id text,p_date date,p_capacity integer,p_details jsonb) returns text language sql security invoker set search_path=''
 as $$ select campus_private.host_event(p_id,p_date,p_capacity,p_details); $$;
create function public.campus_check(p_event text,p_ticket uuid) returns text language sql security invoker set search_path=''
 as $$ select campus_private.check_in(p_event,p_ticket); $$;
create function public.campus_team(p_event text,p_action text,p_name text,p_skills text,p_contact text) returns setof jsonb language sql security invoker set search_path=''
 as $$ select * from campus_private.team_board(p_event,p_action,p_name,p_skills,p_contact); $$;
revoke execute on function public.campus_events(),public.campus_change(text,text,boolean),public.campus_host(text,date,integer,jsonb),
 public.campus_check(text,uuid),public.campus_team(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.campus_events() to anon,authenticated;
grant execute on function public.campus_change(text,text,boolean),public.campus_host(text,date,integer,jsonb),
 public.campus_check(text,uuid),public.campus_team(text,text,text,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
