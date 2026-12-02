"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, uploadToPresignedPost } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const BusinessPortalContext = createContext(null);

export function formatNaira(priceKobo) {
  const naira = Math.round(Number(priceKobo || 0) / 100);
  return `₦${naira.toLocaleString()}`;
}

export function BusinessPortalProvider({ children }) {
  const { session, refreshSession } = useAuth();
  const [business, setBusiness] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isApprovedBusiness =
    session?.role === "business" && (session?.status === "approved" || session?.status === "active");

  const reload = useCallback(async () => {
    if (!isApprovedBusiness) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const [profRes, prodRes] = await Promise.all([
      apiRequest("/business/profile/"),
      apiRequest("/business/products/"),
    ]);

    if (!profRes.ok) {
      setError(profRes.error || "Could not load your business profile.");
    } else {
      setBusiness(profRes.data);
    }

    if (prodRes.ok) {
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : prodRes.data?.results ?? []);
    } else if (profRes.ok) {
      setError(prodRes.error || "Could not load your product catalog.");
    }
    setLoading(false);
  }, [isApprovedBusiness]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, [reload]);

  async function updateBusiness(patch) {
    const res = await apiRequest("/business/profile/", {
      method: "PATCH",
      body: patch,
    });
    if (!res.ok) {
      throw new Error(res.error || "Could not update business profile.");
    }
    setBusiness(res.data);
    if (patch.name && patch.name !== session?.name) {
      await refreshSession();
    }
    return res.data;
  }

  async function uploadBusinessImage(file) {
    const contentType = file?.type || "image/jpeg";
    const urlRes = await apiRequest("/business/upload-url/", {
      method: "POST",
      body: { filename: file.name, content_type: contentType },
    });
    if (!urlRes.ok) {
      throw new Error(urlRes.error || "Could not prepare image upload.");
    }
    await uploadToPresignedPost(urlRes.data.upload, file);
    return {
      key: urlRes.data.key,
      publicUrl: urlRes.data.public_url,
    };
  }

  async function createProduct(payload) {
    const res = await apiRequest("/business/products/", {
      method: "POST",
      body: payload,
    });
    if (!res.ok) {
      throw new Error(res.error || "Could not add product.");
    }
    setProducts((prev) => [res.data, ...prev]);
    return res.data;
  }

  async function updateProduct(id, patch) {
    const res = await apiRequest(`/business/products/${id}/`, {
      method: "PATCH",
      body: patch,
    });
    if (!res.ok) {
      throw new Error(res.error || "Could not update product.");
    }
    setProducts((prev) => prev.map((p) => (p.id === id ? res.data : p)));
    return res.data;
  }

  async function deleteProduct(id) {
    const res = await apiRequest(`/business/products/${id}/`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw new Error(res.error || "Could not delete product.");
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <BusinessPortalContext.Provider
      value={{
        business,
        products,
        loading,
        error,
        reload,
        updateBusiness,
        uploadBusinessImage,
        createProduct,
        updateProduct,
        deleteProduct,
      }}
    >
      {children}
    </BusinessPortalContext.Provider>
  );
}

export function useBusinessPortal() {
  const ctx = useContext(BusinessPortalContext);
  if (!ctx) throw new Error("useBusinessPortal must be used inside BusinessShell");
  return ctx;
}

export function useBusinessPortalOptional() {
  return useContext(BusinessPortalContext);
}
