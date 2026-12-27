-- Who can see and change what. Two locks have to open for anything to get through:
-- a grant (may this kind of user do this at all?) and a policy (on which rows?).
-- People who are not signed in (`anon`) get nothing.

-- Everyone who blocked you or whom you blocked. It reads past the rules on `blocks`, because
-- nobody may find out directly that they were blocked.
create function private.hidden_people() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select blocked_id from public.blocks where blocker_id = (select auth.uid())
  union
  select blocker_id from public.blocks where blocked_id = (select auth.uid())
$$;

-- Blocking ends any following, both ways.
create function private.end_follows() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.follows
  where (follower_id, followee_id) in (
    (new.blocker_id, new.blocked_id), (new.blocked_id, new.blocker_id)
  );
  return null;
end $$;
create trigger end_follows after insert on public.blocks
  for each row execute function private.end_follows();

-- Copies what was reported into the report. Works after blocking someone too.
create function private.fill_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select jsonb_build_object('name', name, 'handle', handle, 'bio', bio)
    into new.seen from public.profiles where id = new.person_id;
  if new.climb_id is not null then
    select new.seen || jsonb_build_object(
        'caption', climb.caption, 'grade', climb.grade_label, 'place', place.name
      ) into new.seen
    from public.climbs climb join public.places place on place.id = climb.place_id
    where climb.id = new.climb_id and climb.person_id = new.person_id and climb.shared;
    if not found then
      raise exception 'There is no such shared climb' using errcode = 'foreign_key_violation';
    end if;
  end if;
  new.seen := coalesce(new.seen, '{}');
  return new;
end $$;
create trigger fill_report before insert on public.reports
  for each row execute function private.fill_report();

-- Your own block list with names, so you can unblock someone whose profile is hidden from you.
create function private.blocked_people() returns table (id uuid, name text, handle text)
language sql stable security definer set search_path = '' as $$
  select person.id, person.name, person.handle
  from public.blocks block join public.profiles person on person.id = block.blocked_id
  where block.blocker_id = (select auth.uid())
  order by block.created_at desc
$$;
create function public.blocked_people() returns table (id uuid, name text, handle text)
language sql stable set search_path = '' as $$
  select id, name, handle from private.blocked_people()
$$;

-- Grants. Wiped first, so nothing is left over from a project's own defaults.
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on schema private from public, anon, authenticated;

grant usage on schema private to authenticated, service_role;
grant execute on function private.valid_steps(jsonb) to authenticated, service_role;
grant execute on function private.hidden_people() to authenticated;
grant execute on function private.blocked_people() to authenticated;
grant execute on function public.blocked_people() to authenticated;

-- Profiles are created, and names, usernames and bios changed, only by the server function
-- that checks them for offensive words. The app may change how your hold looks.
grant select, update (color, family) on public.profiles to authenticated;
grant select, insert, update, delete on public.places to authenticated;
grant select, insert, update, delete on public.climbs to authenticated;
grant select, delete, insert (follower_id, followee_id) on public.follows to authenticated;
grant select, delete, insert (climb_id, person_id, kind) on public.cheers to authenticated;
grant select, delete, insert (blocker_id, blocked_id) on public.blocks to authenticated;
-- Reports can be sent but not read back, not even your own.
grant insert (reporter_id, person_id, climb_id, reason, note) on public.reports to authenticated;

-- The server key, which never goes in the app.
grant select, insert, update, delete on all tables in schema public to service_role;

-- Profiles
create policy "See anyone, unless one of you blocked the other" on public.profiles
  for select to authenticated
  using (id not in (select private.hidden_people()));
create policy "Change your own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Climbs
create policy "See your own, and shared ones from people you follow" on public.climbs
  for select to authenticated
  using (
    person_id = (select auth.uid())
    or (
      shared
      and person_id in (
        select followee_id from public.follows where follower_id = (select auth.uid())
      )
      and person_id not in (select private.hidden_people())
    )
  );
create policy "Log your own" on public.climbs
  for insert to authenticated with check (person_id = (select auth.uid()));
create policy "Change your own" on public.climbs
  for update to authenticated
  using (person_id = (select auth.uid())) with check (person_id = (select auth.uid()));
create policy "Delete your own" on public.climbs
  for delete to authenticated using (person_id = (select auth.uid()));

-- Places. The inner select follows the climb rules above, so a place only shows once you can
-- see a climb there. Names are typed by people: "Mika's garage" is not for strangers.
create policy "See your own, and where climbs you can see were" on public.places
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (select 1 from public.climbs where climbs.place_id = places.id)
  );
create policy "Add your own" on public.places
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Change your own" on public.places
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Delete your own" on public.places
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Follows
create policy "See who you follow and who follows you" on public.follows
  for select to authenticated
  using ((select auth.uid()) in (follower_id, followee_id));
create policy "Follow people, unless one of you blocked the other" on public.follows
  for insert to authenticated
  with check (
    follower_id = (select auth.uid())
    and followee_id not in (select private.hidden_people())
  );
create policy "Unfollow, or remove a follower" on public.follows
  for delete to authenticated
  using ((select auth.uid()) in (follower_id, followee_id));

-- Cheers. Again, the inner select follows the climb rules.
create policy "See your own, and those on climbs you can see" on public.cheers
  for select to authenticated
  using (
    person_id = (select auth.uid())
    or (
      person_id not in (select private.hidden_people())
      and exists (select 1 from public.climbs where climbs.id = cheers.climb_id)
    )
  );
create policy "Cheer climbs you can see" on public.cheers
  for insert to authenticated
  with check (
    person_id = (select auth.uid())
    and exists (select 1 from public.climbs where climbs.id = cheers.climb_id)
  );
create policy "Take back your own" on public.cheers
  for delete to authenticated using (person_id = (select auth.uid()));

-- Blocks
create policy "See who you blocked" on public.blocks
  for select to authenticated using (blocker_id = (select auth.uid()));
create policy "Block someone" on public.blocks
  for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "Unblock" on public.blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));

-- Reports
create policy "Send a report" on public.reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
