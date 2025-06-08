import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { RecommendationWithItems, InsertRecommendation } from "@shared/schema";

export function useRecommendations() {
  return useQuery<RecommendationWithItems[]>({
    queryKey: ["/api/recommendations"],
  });
}

export function useRecommendation(id: number) {
  return useQuery<RecommendationWithItems>({
    queryKey: [`/api/recommendations/${id}`],
    enabled: !!id,
  });
}

export function useCreateRecommendation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: FormData) => {
      return apiRequest("POST", "/api/recommendations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });
}

export function useApproveRecommendation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, approverId }: { id: number; approverId: string }) => {
      return apiRequest("POST", `/api/recommendations/${id}/approve`, { approverId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });
}

export function useRejectRecommendation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, approverId, rejectionReason }: { id: number; approverId: string; rejectionReason?: string }) => {
      return apiRequest("POST", `/api/recommendations/${id}/reject`, { approverId, rejectionReason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });
}

export function useGeneratePDF() {
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/recommendations/${id}/pdf`);
      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }
      return response.blob();
    },
  });
}
