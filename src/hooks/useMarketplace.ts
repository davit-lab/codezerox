import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface MarketplaceProject {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  tech_stack: string[];
  price: number | null;
  price_negotiable: boolean;
  preview_url: string;
  zip_path: string | null;
  photos: string[];
  status: string;
  is_multi_sale: boolean;
  views: number;
  created_at: string;
  updated_at: string;
  seller_name?: string | null;
}

export interface MarketplaceSale {
  id: string;
  project_id: string;
  seller_id: string;
  buyer_id: string;
  status: string;
  created_at: string;
  confirmed_at: string | null;
  buyer_profile?: { full_name: string | null; email: string | null };
  project?: { title: string; is_multi_sale: boolean };
}

export interface MarketplaceFilter {
  tech?: string;
  search?: string;
  priceType?: 'free' | 'paid' | 'negotiable' | null;
  sortBy?: 'newest' | 'views';
}

export const useMarketplaceProjects = (filter?: MarketplaceFilter) => {
  return useQuery({
    queryKey: ['marketplace', filter],
    queryFn: async () => {
      let query = supabase
        .from('marketplace_projects')
        .select('*')
        .eq('status', 'active');

      if (filter?.search) {
        query = query.ilike('title', `%${filter.search}%`);
      }
      if (filter?.tech) {
        query = query.contains('tech_stack', [filter.tech]);
      }
      if (filter?.priceType === 'negotiable') {
        query = query.eq('price_negotiable', true);
      } else if (filter?.priceType === 'free') {
        query = query.eq('price', 0);
      } else if (filter?.priceType === 'paid') {
        query = query.gt('price', 0);
      }
      if (filter?.sortBy === 'views') {
        query = query.order('views', { ascending: false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as MarketplaceProject[];
    },
  });
};

export const useMarketplaceProject = (id: string) => {
  return useQuery({
    queryKey: ['marketplace-project', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marketplace_projects')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as MarketplaceProject;
    },
    enabled: !!id,
  });
};

export const useMyMarketplaceProjects = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['marketplace-mine', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('marketplace_projects')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as MarketplaceProject[];
    },
    enabled: !!user,
  });
};

export const useCreateMarketplaceProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (project: Omit<MarketplaceProject, 'id' | 'created_at' | 'updated_at' | 'views' | 'profile'>) => {
      const { data, error } = await supabase
        .from('marketplace_projects')
        .insert(project as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-mine'] });
    },
  });
};

export const useUpdateMarketplaceProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MarketplaceProject> & { id: string }) => {
      const { data, error } = await supabase
        .from('marketplace_projects')
        .update(updates as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_: any, { id }: { id: string }) => {
      queryClient.invalidateQueries({ queryKey: ['marketplace'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-project', id] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-mine'] });
    },
  });
};

export const useDeleteMarketplaceProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('marketplace_projects')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace'] });
      queryClient.invalidateQueries({ queryKey: ['marketplace-mine'] });
    },
  });
};

// --- SALES ---

export const useSalesByProject = (projectId: string) => {
  return useQuery({
    queryKey: ['project-sales', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marketplace_sales')
        .select('*, buyer_profile:profiles!buyer_id(full_name, email)')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as MarketplaceSale[];
    },
    enabled: !!projectId,
  });
};

export const useMyPurchases = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-purchases', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('marketplace_sales')
        .select('*, project:marketplace_projects(title, is_multi_sale)')
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as MarketplaceSale[];
    },
    enabled: !!user,
  });
};

export const useMyAccessForProject = (projectId: string) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-access', projectId, user?.id],
    queryFn: async () => {
      if (!user || !projectId) return null;
      const { data } = await supabase
        .from('marketplace_sales')
        .select('*')
        .eq('project_id', projectId)
        .eq('buyer_id', user.id)
        .maybeSingle();
      return data as MarketplaceSale | null;
    },
    enabled: !!user && !!projectId,
  });
};

export interface MarketplaceAccessCode {
  id: string;
  code: string;
  expires_at: string;
  redeemed_at: string | null;
}

// Seller-only: RLS returns just the codes the signed-in seller created.
export const useAccessCodes = (projectId: string, enabled: boolean) => {
  return useQuery({
    queryKey: ['project-access-codes', projectId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('marketplace_access_codes')
        .select('id, code, expires_at, redeemed_at')
        .eq('project_id', projectId)
        .is('redeemed_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as MarketplaceAccessCode[];
    },
    enabled: enabled && !!projectId,
  });
};

// Access is bound to whoever holds the one-time code, never to an email address.
export const useCreateAccessCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (projectId: string): Promise<string> => {
      const { data, error } = await (supabase as any)
        .rpc('create_marketplace_access_code', { _project_id: projectId });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (_: string, projectId: string) => {
      queryClient.invalidateQueries({ queryKey: ['project-access-codes', projectId] });
    },
  });
};

export const useRedeemAccessCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, code }: { projectId: string; code: string }): Promise<boolean> => {
      const { data, error } = await (supabase as any)
        .rpc('redeem_marketplace_access_code', { _project_id: projectId, _code: code });
      if (error) throw error;
      return data === true;
    },
    onSuccess: (ok: boolean, { projectId }: { projectId: string; code: string }) => {
      if (!ok) return;
      queryClient.invalidateQueries({ queryKey: ['my-access', projectId] });
      queryClient.invalidateQueries({ queryKey: ['my-purchases'] });
      queryClient.invalidateQueries({ queryKey: ['project-sales', projectId] });
    },
  });
};

export const useConfirmSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (saleId: string) => {
      const { error } = await supabase
        .rpc('confirm_marketplace_sale', { sale_id: saleId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace'] });
      queryClient.invalidateQueries({ queryKey: ['my-purchases'] });
      queryClient.invalidateQueries({ queryKey: ['my-access'] });
      queryClient.invalidateQueries({ queryKey: ['project-sales'] });
    },
  });
};

export const useSendWarning = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, message }: { userId: string; message: string }) => {
      const { error } = await supabase
        .from('user_warnings' as any)
        .insert({ user_id: userId, message });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-warnings'] });
    },
  });
};

export const useMyWarnings = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['user-warnings', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_warnings' as any)
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as { id: string; message: string; created_at: string }[];
    },
  });
};
