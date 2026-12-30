drop policy if exists "workspace members can read jobs" on public.jobs;

create policy "workspace members can read jobs"
on public.jobs
for select
to authenticated
using (user_id = (select public.current_workspace_owner_id()));

drop policy if exists "workspace members can read links" on public.links;

create policy "workspace members can read links"
on public.links
for select
to authenticated
using (user_id = (select public.current_workspace_owner_id()));
