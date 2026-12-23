begin;
-- Admin is an optional, explicitly assigned app_metadata role. The database
-- checks the current record on each operation, including after demotion.
create function campus_private.moderate(p_event text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from auth.users where id=auth.uid() and raw_app_meta_data->>'campus_role'='admin')
 then raise exception 'Admin required'; end if;
 update campus_private.events set cancelled=true where id=p_event and not cancelled;
 if not found then return false; end if;
 delete from campus_private.teammates where event_id=p_event;
 return true;
end;
$$;
create function public.campus_moderate(p_event text) returns boolean language sql security invoker set search_path=''
 as $$ select campus_private.moderate(p_event); $$;
revoke execute on function campus_private.moderate(text),public.campus_moderate(text) from public,anon,authenticated;
grant execute on function campus_private.moderate(text),public.campus_moderate(text) to authenticated;
-- Limit host-provided JSON to the fields used by the event editor.
alter table campus_private.events add constraint allowed_fields check(
 details is null or (details - array['title','club','category','time','location','description','cover'])='{}'::jsonb
);
notify pgrst,'reload schema';
commit;
