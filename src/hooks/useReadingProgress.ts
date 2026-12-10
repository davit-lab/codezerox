import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface ReadingProgress {
  id: string;
  user_id: string;
  book_id: string;
  scroll_position: number;
  last_page: number;
  highest_page_read: number;
  completed_at: string | null;
  last_read_at: string;
  created_at: string;
  updated_at: string;
}

export const useReadingProgress = (bookId: string) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['reading-progress', user?.id, bookId],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('reading_progress')
        .select('*')
        .eq('user_id', user.id)
        .eq('book_id', bookId)
        .maybeSingle();
      
      if (error) throw error;
      return data as ReadingProgress | null;
    },
    enabled: !!user && !!bookId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useUpdateReadingProgress = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ bookId, lastPage = 1, verifiedPage, complete = false }: {
      bookId: string; lastPage?: number; verifiedPage?: number; complete?: boolean;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase.rpc('save_book_reading_progress', {
        p_book_id: bookId, p_last_page: lastPage, p_verified_page: verifiedPage, p_complete: complete,
      });
      if (error) throw error;
      return data as ReadingProgress;
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['reading-progress', user?.id, variables.bookId], data);
      queryClient.setQueryData<ReadingProgress[]>(['all-reading-progress', user?.id], previous =>
        previous ? [data, ...previous.filter(item => item.book_id !== data.book_id)] : [data]);
    },
  });
};

export const useAllReadingProgress = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['all-reading-progress', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('reading_progress')
        .select('*')
        .eq('user_id', user.id)
        .order('last_read_at', { ascending: false });
      
      if (error) throw error;
      return data as ReadingProgress[];
    },
    enabled: !!user,
  });
};
