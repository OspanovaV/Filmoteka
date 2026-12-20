import { supabase, run } from '../account/supabase';
import { getUserId } from '../library/store';
import { getMediaType } from '../mediaType';

export async function fetchGroups() {
  const [groups, members, people] = await Promise.all([
    run(supabase.from('groups').select('id,name,created_by').order('created_at')),
    run(supabase.from('group_members').select('group_id,user_id')),
    run(supabase.from('profiles').select('id,name').order('name')),
  ]);
  const withMembers = groups.map(group => ({
    ...group,
    memberIds: members.filter(row => row.group_id === group.id).map(row => row.user_id),
  }));
  return {
    people,
    // Той, хто створив групу й вийшов, досі має доступ до її назви. Не показуємо її
    groups: withMembers.filter(({ memberIds }) => memberIds.includes(getUserId())),
  };
}

export async function createGroup(name) {
  const { id } = await run(supabase.from('groups').insert({ name }).select('id').single());
  return id;
}

export function renameGroup(id, name) {
  return run(supabase.from('groups').update({ name }).eq('id', id));
}

export function deleteGroup(id) {
  return run(supabase.from('groups').delete().eq('id', id));
}

export function addMember(groupId, userId) {
  return run(supabase.from('group_members').insert({ group_id: groupId, user_id: userId }));
}

export function removeMember(groupId, userId) {
  return run(
    supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId)
  );
}

export function fetchGroupFilms(groupId) {
  return run(
    supabase
      .from('group_films')
      .select('media_type,tmdb_id,film,note,added_by')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
  );
}

export function recommendFilm(groupId, film, note) {
  return run(
    supabase.from('group_films').insert({
      group_id: groupId,
      media_type: getMediaType(film),
      tmdb_id: film.id,
      film,
      note: note || null,
    })
  );
}

export function removeRecommendation(groupId, { media_type, tmdb_id }) {
  return run(
    supabase
      .from('group_films')
      .delete()
      .eq('group_id', groupId)
      .eq('media_type', media_type)
      .eq('tmdb_id', tmdb_id)
  );
}
