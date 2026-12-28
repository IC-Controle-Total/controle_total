import { isSupabaseConfigured, supabase } from './supabase';
import { DEFAULT_BOARDS } from '../helpers';

const defaultBoardIds = new Set([
  ...Object.keys(DEFAULT_BOARDS.advanced),
  ...Object.keys(DEFAULT_BOARDS.picSeePal)
]);

const requireSupabase = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Set REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
};

export async function loadUserBoardData(userId) {
  requireSupabase();

  const [boardsResult, communicatorsResult] = await Promise.all([
    supabase
      .from('user_boards')
      .select('data')
      .eq('owner_id', userId)
      .order('updated_at', { ascending: true }),
    supabase
      .from('user_communicators')
      .select('communicator_id, data, is_active')
      .eq('owner_id', userId)
      .order('updated_at', { ascending: true })
  ]);

  if (boardsResult.error) throw boardsResult.error;
  if (communicatorsResult.error) throw communicatorsResult.error;

  return {
    boards: (boardsResult.data || []).map(row => row.data),
    communicators: (communicatorsResult.data || []).map(row => row.data),
    activeCommunicatorId:
      communicatorsResult.data?.find(row => row.is_active)?.communicator_id ||
      null
  };
}

async function upsertInBatches(table, rows, onConflict) {
  const batchSize = 100;
  for (let index = 0; index < rows.length; index += batchSize) {
    const { error } = await supabase
      .from(table)
      .upsert(rows.slice(index, index + batchSize), { onConflict });
    if (error) throw error;
  }
}

async function removeMissingRows(table, idColumn, userId, rows) {
  const { data, error } = await supabase
    .from(table)
    .select(idColumn)
    .eq('owner_id', userId);
  if (error) throw error;

  const currentIds = new Set(rows.map(row => row[idColumn]));
  const missingIds = (data || [])
    .map(row => row[idColumn])
    .filter(id => !currentIds.has(id));

  for (let index = 0; index < missingIds.length; index += 100) {
    const { error: deleteError } = await supabase
      .from(table)
      .delete()
      .eq('owner_id', userId)
      .in(idColumn, missingIds.slice(index, index + 100));
    if (deleteError) throw deleteError;
  }
}

export async function saveUserBoardData(
  userId,
  { boards, communicators, activeCommunicatorId }
) {
  requireSupabase();

  const boardRows = (boards || [])
    .filter(board => board.lastEdited || !defaultBoardIds.has(board.id))
    .map(data => ({
      owner_id: userId,
      board_id: data.id,
      data,
      updated_at: new Date().toISOString()
    }));
  const communicatorRows = (communicators || []).map(data => ({
    owner_id: userId,
    communicator_id: data.id,
    data,
    is_active: data.id === activeCommunicatorId,
    updated_at: new Date().toISOString()
  }));

  await upsertInBatches('user_boards', boardRows, 'owner_id,board_id');
  await upsertInBatches(
    'user_communicators',
    communicatorRows,
    'owner_id,communicator_id'
  );
  await removeMissingRows('user_boards', 'board_id', userId, boardRows);
  await removeMissingRows(
    'user_communicators',
    'communicator_id',
    userId,
    communicatorRows
  );
}
